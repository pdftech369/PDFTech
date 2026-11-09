import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, degrees } from 'pdf-lib';
import { shippingBounds, cropShippingLabels } from '../src/shipping-labels.js';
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
