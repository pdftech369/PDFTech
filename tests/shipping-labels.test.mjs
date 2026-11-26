import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, degrees } from 'pdf-lib';
import { shippingBounds, cropShippingLabels } from '../src/shipping-labels.js';
import { analyzeAmazon } from '../src/amazon-processing.js';
import { packageLabelOutputs } from '../src/flipkart-processing.js';
import { validateFlipkartOptions } from '../src/flipkart-settings.js';
import { tools, parsePages } from '../src/tools.js';
const text=(str,y=400)=>({str,transform:[1,0,0,12,20,y],height:12});
async function fixture(count=1){const pdf=await PDFDocument.create();for(let i=0;i<count;i++)pdf.addPage([595.28,841.89]).drawText('Label '+(i+1));return pdf;}
const options={pages:'1',cropMode:'auto',labelOutput:'thermal',x:'0',y:'0',width:'100',height:'50'};
test('marketplace bounds and unsupported layouts',async()=>{
 const pdf=await fixture(),p=pdf.getPage(0);
 assert.deepEqual(shippingBounds('flipkart',p,[text('E-Kart Logistics')],options),{left:180,bottom:458,width:238,height:365});
 assert.equal(shippingBounds('meesho',p,[text('Customer Address',700),text('Original For Recipient',400)],options).bottom,417);
 assert.equal(shippingBounds('amazon',p,[text('Tax Invoice')],options),null);
 assert.equal(shippingBounds('amazon',p,[text('Tax Invoice Shipping Address Ship To')],options),null);
 assert.throws(()=>shippingBounds('amazon',p,[text('Tax Invoice Tracking ID Ship To')],options),/share a page/);
 assert.throws(()=>shippingBounds('amazon',p,[],options),/markers/);
 assert.throws(()=>shippingBounds('meesho',p,[text('Customer Address')],options),/boundary/);
 assert.throws(()=>shippingBounds('flipkart',p,[],{...options,cropMode:'custom',x:90,width:20}),/inside/);
 p.setRotation(degrees(90));assert.throws(()=>shippingBounds('flipkart',p,[],options),/Rotate/);
});
test('Amazon skips invoice pages, preserves order and creates 4x6 output',async()=>{
 const source=await fixture(4);for(const page of source.getPages())page.setSize(288,432);const data=await source.save();let destroyed=false;
 const result=await cropShippingLabels(tools.find(t=>t.id==='amazon-label-cropper'),{data,file:{name:'orders.pdf'}},{...options,pages:'1-4'},()=>{},{parsePages,loadRendered:async()=>({getPage:async n=>({getTextContent:async()=>({items:[text(n%2?'Ship To Tracking ID':'Tax Invoice')]})}),destroy:async()=>{destroyed=true;}})});
 const pdf=await PDFDocument.load(await result.blob.arrayBuffer());
 assert.equal(pdf.getPageCount(),2);assert.deepEqual(pdf.getPage(0).getSize(),{width:288,height:432});assert.match(result.note,/2 invoice-only/);assert.ok(destroyed);
});
test('custom crop handles scans locally with selected pages and fit output',async()=>{
 const source=await fixture(2),data=await source.save();
 const result=await cropShippingLabels(tools.find(t=>t.id==='meesho-label-cropper'),{data,file:{name:'scan.pdf'}},{...options,pages:'2',cropMode:'custom',labelOutput:'crop'},()=>{},{parsePages,loadRendered:()=>{throw new Error('Custom crop must not need text extraction');}});
 const pdf=await PDFDocument.load(await result.blob.arrayBuffer());assert.equal(pdf.getPageCount(),1);assert.equal(pdf.getPage(0).getHeight(),841.89/2);
});
test('unrecognized pages stop output and release the PDF renderer',async()=>{
 const source=await fixture(),data=await source.save();let destroyed=false;
 await assert.rejects(()=>cropShippingLabels(tools.find(t=>t.id==='amazon-label-cropper'),{data,file:{name:'unknown.pdf'}},options,()=>{},{parsePages,loadRendered:async()=>({getPage:async()=>({getTextContent:async()=>({items:[]})}),destroy:async()=>{destroyed=true;}})}),/Page 1/);
 assert.ok(destroyed);
});

test('Amazon matches image-only labels by OCR order ID and extracts staggered invoice rows',async()=>{
 const source=await fixture(2);
 source.getPage(0).setSize(288,432);
 const cell=(str,x,y)=>({str,transform:[1,0,0,12,x,y]});
 const invoice=[
  cell('Tax Invoice',20,750),cell('Order Number: 123-4567890-1234567',20,700),
  cell('Description',58,414),cell('Unit',325,420),cell('Qty',367,414),
  cell('1',48,394),cell('First part of listing',58,396),cell('name | B012345678 ( SAMPLE-SKU )',58,385),cell('2',373,380),
  cell('2',48,365),cell('Another listing | B012345679 ( OTHER-SKU )',58,367),cell('1',373,355),
  cell('TOTAL:',44,340),
 ];
 const item={data:await source.save(),file:{name:'amazon-test.pdf'}};
 let terminated=false;
 const analysis=await analyzeAmazon([item],{keepInvoice:true,listingName:true,picklistInterval:'1'},()=>{},{
  parsePages,
  loadRendered:async()=>({getPage:async n=>({getTextContent:async()=>({items:n===1?[]:invoice})}),destroy:async()=>{}}),
  createOCR:async()=>({terminate:async()=>{terminated=true;}}),
  readImage:async()=> 'AWB 123456789012\nOrder Id: 1234567890 — 1234567\nSold on: www.amazon.in ATSPL',
 });
 assert.ok(terminated);
 assert.deepEqual(analysis.records[0].products,[
  {sku:'SAMPLE-SKU',product:'First part of listing name',quantity:2},
  {sku:'OTHER-SKU',product:'Another listing',quantity:1},
 ]);
 assert.equal(analysis.records[0].invoiceRefs.length,1);
 analysis.records[0].box.skuGap={left:10,width:268,top:130,bottom:90};
 const result=await packageLabelOutputs(analysis,()=>{},'Amazon');
 assert.equal(result.summary.pages,3);
 assert.equal(result.summary.picklists,1);
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const doc=await getDocument({data:result.previews[0].data.slice(),useSystemFonts:true}).promise;
 try{
  const page=await doc.getPage(1);
  const rows=(await page.getTextContent()).items.filter(i=>i.str.includes('(Qty:'));
  assert.deepEqual(rows.map(i=>i.str),['( SAMPLE-SKU ) (Qty: 2)','( OTHER-SKU ) (Qty: 1)']);
  assert.ok(rows.every(i=>i.transform[5]>90&&i.transform[5]<135));
 }finally{await doc.destroy();}
 const withoutSku=validateFlipkartOptions({printSkuQuantity:false,listingName:true,picklists:true},'Amazon');
 const outputWithoutSku=await packageLabelOutputs({...analysis,options:withoutSku},()=>{},'Amazon');
 const withoutSkuDoc=await getDocument({data:outputWithoutSku.previews[0].data.slice(),useSystemFonts:true}).promise;
 try{
  const labelText=(await (await withoutSkuDoc.getPage(1)).getTextContent()).items.map(i=>i.str).join(' ');
  const picklistText=(await (await withoutSkuDoc.getPage(2)).getTextContent()).items.map(i=>i.str).join(' ');
  assert.doesNotMatch(labelText,/SAMPLE-SKU|OTHER-SKU|Qty:/);
  assert.match(labelText,/Another listing/);
  assert.match(picklistText,/SAMPLE-SKU.*Qty: 2/);
 }finally{await withoutSkuDoc.destroy();}
 for(const [labelFormat,pages] of [['label',1],['a4',1],['single',1],['separate',2]]){
  const options=validateFlipkartOptions({labelFormat,picklists:false},'Amazon');
  const output=await packageLabelOutputs({...analysis,options},()=>{},'Amazon');
  const pdf=await PDFDocument.load(output.previews[0].data);
  assert.equal(pdf.getPageCount(),pages);
  if(labelFormat==='single'||labelFormat==='a4')assert.equal(pdf.getPage(0).getWidth(),595.28);
  if(labelFormat==='single'){
   const combined=await getDocument({data:output.previews[0].data.slice(),useSystemFonts:true}).promise;
   try{
    const text=(await (await combined.getPage(1)).getTextContent()).items.map(i=>i.str).join(' ');
    assert.match(text,/Qty: 2/);
    assert.match(text,/Label 2/);
   }finally{await combined.destroy();}
  }
 }
});
