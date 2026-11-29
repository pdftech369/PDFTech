import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {PDFDocument,degrees} from 'pdf-lib';
import {DOMMatrix,ImageData,Path2D} from '@napi-rs/canvas';
import {unzipSync} from 'fflate';
import {parsePages} from '../src/tools.js';
import {analyzeFlipkart,processFlipkart,orderFlipkart,parseReviewIds,textLines} from '../src/flipkart-processing.js';
import {flipkartDefaults,validateFlipkartOptions,saveFlipkartSettings,restoreFlipkartSettings} from '../src/flipkart-settings.js';
Object.assign(globalThis,{DOMMatrix,ImageData,Path2D});
const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
const deps={parsePages,loadRendered:data=>pdfjs.getDocument({data:data.slice(),isEvalSupported:false,standardFontDataUrl:resolve('node_modules/pdfjs-dist/standard_fonts')+'/'}).promise};
const defaults={...flipkartDefaults(),pages:'all',cropMode:'auto'};
test('text lines use the row baseline and sort each row left to right',()=>{
 const item=(str,x,y)=>({str,transform:[1,0,0,1,x,y]});
 const lines=textLines([item('Next',10,8.5),item('Right',20,10),item(' ',0,12),item('Left',5,9)]);
 assert.deepEqual(lines.map(({y,text})=>[y,text]),[[10,'Left Right'],[8.5,'Next']]);
});
function drawLabel(page,n,{dx=0,dy=0,invoice=true,courier='E-Kart Logistics',seller='Seller A',quantity=1,extra=''}={}){
 const draw=(s,x,y,size=6)=>page.drawText(s,{x:x+dx,y:y+dy,size});
 draw('STD',192.75,800.75,8.25);draw(courier,216,801.5);draw('OD'+String(100000000000000000n+BigInt(n)),216,792.5);
 draw('AWB No. FMPP'+String(1000000000+n),210,770);draw('Shipping/Customer address:',264,653.75);
 draw('Name: Test Customer',264,644.75);draw('Test Address 123',264,636.5);draw('Sold By:'+seller+',',192.75,589.25);
 draw('SKU ID | Description',258,557);draw('QTY',389.25,557);draw('1',192,548);draw('SKU-'+n,195,548);draw('| Test product',225,548);draw(String(quantity),389.25,548);
 draw('FMPP'+String(1000000000+n),198.75,500);draw('Not for resale.',192.75,468.5);if(extra)draw(extra,200,520);
 if(invoice){draw('Tax Invoice',51.75,442.25,8.25);draw('OD'+String(100000000000000000n+BigInt(n)),114,432.5);}
}
async function fixture(count=1,configs=[]){const pdf=await PDFDocument.create();for(let n=0;n<count;n++)drawLabel(pdf.addPage([595,842]),n,configs[n]);return {data:await pdf.save(),file:{name:'fixture.pdf'}};}
async function run(items,options={}){return processFlipkart(items,{...defaults,...options},()=>{},deps);}
async function pdf(result){return PDFDocument.load(await result.blob.arrayBuffer());}
async function outputText(data){const d=await deps.loadRendered(data);try{const lines=[];for(let i=1;i<=d.numPages;i++)lines.push((await (await d.getPage(i)).getTextContent()).items.map(i=>i.str).join(' '));return lines;}finally{await d.destroy();}}
test('extracts actual fields, associates invoices and matches reference crop geometry',async()=>{
 const a=await analyzeFlipkart([await fixture()],defaults,()=>{},deps),r=a.records[0];assert.deepEqual(r.box,{left:180,bottom:458,width:238,height:365});assert.equal(r.products[0].quantity,1);assert.equal(r.products[0].sku,'SKU-0');assert.equal(r.invoiceRefs.length,1);assert.equal(r.seller,'Seller A');assert.equal(r.customer,'Test Customer');assert.equal(r.packaging,'Unknown');
 const out=await run([await fixture()]);assert.deepEqual((await pdf(out)).getPage(0).getSize(),{width:238,height:365});assert.equal(out.summary.labels,1);
});
test('100 labels and picklists every 15 labels preserve every shipment',async()=>{
 const out=await run([await fixture(100)],{picklists:'true'});assert.equal(out.summary.labels,100);assert.equal(out.summary.orders,100);assert.equal(out.summary.picklists,7);assert.ok((await pdf(out)).getPageCount()>=107);assert.equal(new Set(out.summary.records.flatMap(r=>r.orderIds)).size,100);
});
test('Flipkart format cards assemble label-only, four-up, combined and split PDFs',async()=>{
 const item=await fixture(4);
 for(const [labelFormat,pages] of [['label',4],['a4',1],['single',4],['separate',8]]){
  const output=await run([item],{labelFormat});
  assert.equal(output.summary.pages,pages);
  assert.equal(output.summary.labels,4);
  const doc=await pdf(output);
  if(labelFormat==='single'){
   assert.equal(doc.getPage(0).getWidth(),595.28);
   const [page]=await outputText(output.previews[0].data);
   assert.match(page,/SKU-0/);
   assert.match(page,/Tax Invoice/);
  }
 }
});
test('sorting precedence, stable ties and quantity versus distinct orders',async()=>{
 const records=[{position:0,courier:'B',seller:'X',packaging:'Plastic',large:false,multi:false},{position:1,courier:'A',seller:'Y',packaging:'NPP',large:true,multi:false},{position:2,courier:'A',seller:'X',packaging:'Unknown',large:false,multi:true},{position:3,courier:'A',seller:'X',packaging:'NPP',large:false,multi:false}];
 assert.deepEqual(orderFlipkart(records,{courierSort:'true'}).map(r=>r.position),[1,2,3,0]);
 assert.deepEqual(orderFlipkart(records,{sellerSort:'true'}).map(r=>r.position),[0,2,3,1]);
 assert.deepEqual(orderFlipkart(records,{packagingSort:'true'}).map(r=>r.position),[1,3,0,2]);
 assert.deepEqual(orderFlipkart(records,{largeLast:'true',sortScope:'all'}).map(r=>r.position),[0,2,3,1]);
 assert.deepEqual(orderFlipkart(records,{multiLast:'true',sortScope:'all'}).map(r=>r.position),[0,1,3,2]);
 const a=await analyzeFlipkart([await fixture(2,[{quantity:4},{extra:'Multi Order Plastic Large Parcel'}])],defaults,()=>{},deps);assert.equal(a.records[0].multi,false);assert.equal(a.records[1].multi,true);assert.equal(a.records[1].large,true);assert.equal(a.records[1].packaging,'Plastic');
});
test('separate review IDs, duplicate and unmatched list entries',async()=>{
 assert.deepEqual(parseReviewIds('Order ID\nOD123; OD123\nOD456').ids,['OD123','OD456']);
 const out=await run([await fixture(3)],{separateReview:'true',reviewIds:'OD100000000000000001\nOD100000000000000001\nMISSING'});assert.equal(out.blob.type,'application/zip');const files=unzipSync(new Uint8Array(await out.blob.arrayBuffer()));const pdfs=Object.entries(files).filter(([name])=>name.endsWith('.pdf'));assert.equal(pdfs.length,2);assert.equal(out.summary.review.matched,1);assert.equal(out.summary.review.duplicates,1);assert.deepEqual(out.summary.review.unmatched,['MISSING']);assert.equal(out.summary.labels,3);
});
test('invoice retention, numbering, repeated customers and all settings combine',async()=>{
 const out=await run([await fixture(3)],{courierSort:'true',sellerSort:'true',packagingSort:'true',largeLast:'true',multiLast:'true',keepInvoice:'true',pageNumbers:'true',repeatCustomers:'true',summaryCopies:'2',picklists:'true',picklistInterval:'2'});
 assert.equal(out.summary.labels,3);assert.equal(out.summary.picklists,2);assert.equal(out.summary.pages,10);
 const text=await outputText(out.previews[0].data);assert.match(text[0],/1 \/ 10/);assert.match(text[1],/Tax Invoice/);assert.ok(text.some(t=>t.includes('SKU totals')));assert.ok(text.some(t=>t.includes('Repeat customer orders - copy 2')));
 const noInvoice=await run([await fixture()]);assert.equal((await pdf(noInvoice)).getPageCount(),1);
});
test('multi-file merge and individual output preserve all labels',async()=>{
 const a=await fixture(2),b=await fixture(1);b.file.name='second.pdf';
 assert.equal((await pdf(await run([a,b]))).getPageCount(),3);
 const separate=await run([a,b],{mergeFiles:'false'});assert.equal(separate.previews.length,2);assert.equal(separate.summary.labels,3);assert.ok(separate.summary.warnings.some(w=>/Duplicate/.test(w)));
});
test('separate invoice pages match uniquely; orphan and ambiguous invoices fail',async()=>{
 const original=await fixture(),doc=await PDFDocument.load(original.data);doc.getPage(0).setCropBox(180,458,238,365);const invoice=doc.addPage([595,842]);invoice.drawText('Tax Invoice',{x:20,y:700});invoice.drawText('OD100000000000000000',{x:20,y:680});
 const item={data:await doc.save(),file:{name:'separate.pdf'}};assert.equal((await pdf(await run([item],{keepInvoice:'true'}))).getPageCount(),2);
 const mixed=await PDFDocument.load(item.data);mixed.getPage(1).drawText('OD999999999999999999',{x:20,y:660}); // an invoice with multiple shipment IDs is not safe to attach
 const ambiguous={data:await mixed.save(),file:{name:'ambiguous.pdf'}};await assert.rejects(()=>run([ambiguous],{keepInvoice:'true'}),/association/);
 const orphan=await PDFDocument.create();orphan.addPage().drawText('Tax Invoice OD999999999999999999',{x:20,y:700});
 const orphanItem={data:await orphan.save(),file:{name:'orphan.pdf'}};await assert.rejects(()=>run([original,orphanItem],{keepInvoice:'true'}),/association/);
});
test('manual multi-label pages, scans, rotated pages and unsupported layouts',async()=>{
 const doc=await PDFDocument.create(),page=doc.addPage([595,842]);drawLabel(page,0,{dx:-150,invoice:false});drawLabel(page,1,{dx:130,invoice:false});const item={data:await doc.save(),file:{name:'two.pdf'}};assert.equal((await run([item])).summary.labels,2);
 const blank=await PDFDocument.create();blank.addPage([595,842]).drawRectangle({x:100,y:200,width:100,height:100});const scan={data:await blank.save(),file:{name:'scan.pdf'}};await assert.rejects(()=>run([scan]),/unsupported/);
 assert.equal((await run([scan],{manualLabels:'[{"left":0,"top":0,"width":100,"height":50}]'})).summary.labels,1);
 const rotated=await fixture(),rot=await PDFDocument.load(rotated.data);rot.getPage(0).setRotation(degrees(90));assert.equal((await run([{...rotated,data:await rot.save()}],{manualLabels:'[{"left":0,"top":0,"width":100,"height":100}]'})).summary.labels,1);
});
test('output layouts fit without stretching and settings persist without private lists',async()=>{
 for(const paperLayout of ['thermal','custom','a4-1','a4-2','a4-4']){const out=await run([await fixture(4)],{paperLayout});const doc=await pdf(out);assert.equal(doc.getPageCount(),paperLayout==='a4-4'?1:paperLayout==='a4-2'?2:4);}
 let saved='';const storage={setItem:(_,v)=>saved=v,getItem:()=>saved};saveFlipkartSettings(storage,{...defaults,courierSort:'true',reviewIds:'PRIVATE',manualLabels:'PRIVATE'});assert.ok(!saved.includes('PRIVATE'));assert.equal(restoreFlipkartSettings(storage).courierSort,'true');assert.throws(()=>validateFlipkartOptions({picklistInterval:0}),/between/);saved='{"picklistInterval":-1}';assert.equal(restoreFlipkartSettings(storage).picklistInterval,'15');
});
const sample='C:/Users/Nilu Dudhat/Downloads/invoice_labels_1792893903933.pdf';
test('provided original sample: five complete shipments and five associated invoices',{skip:!existsSync(sample)},async()=>{
 const out=await run([{data:new Uint8Array(readFileSync(sample)),file:{name:'provided-original.pdf'}}],{keepInvoice:'true'});assert.equal(out.summary.labels,5);assert.equal(out.summary.orders,5);assert.equal(out.summary.pages,10);assert.ok(out.summary.records.every(r=>r.invoiceCount===1&&r.products.length===1));assert.equal(out.summary.records[4].products[0].sku,'WHITE-FACIAL-PACK#1');
});
const reference='C:/Users/Nilu Dudhat/Downloads/c3a830ad-4636-484f-a006-d29a074aeecb.pdf';
test('provided reference: preserves all 21 pre-cropped label geometries',{skip:!existsSync(reference)},async()=>{
 const out=await run([{data:new Uint8Array(readFileSync(reference)),file:{name:'cropped-reference.pdf'}}]);assert.equal(out.summary.labels,21);assert.equal(out.summary.orders,21);const doc=await pdf(out);assert.ok(doc.getPages().every(p=>p.getWidth()===238&&p.getHeight()===365));
});

const skuSample='C:/Users/Nilu Dudhat/Downloads/Flipkart/Source.pdf';
test('provided SKU sample keeps the original SKU and quantity table in print output',{skip:!existsSync(skuSample)},async()=>{
 const item={data:new Uint8Array(readFileSync(skuSample)),file:{name:'sku-sample.pdf'}};
 for(const options of [{},{paperLayout:'thermal',keepInvoice:true},{paperLayout:'a4-4'}]){
  const result=await run([item],options);
  assert.equal(result.summary.records[0].products[0].sku,'E601-8E');
  assert.equal(result.summary.records[0].products[0].quantity,1);
  const doc=await deps.loadRendered(result.previews[0].data);
  try{
   const page=await doc.getPage(1),items=(await page.getTextContent()).items;
   const sku=items.find(i=>i.str==='E601-8E'),heading=items.find(i=>i.str==='QTY');
   assert.ok(sku&&heading);
   const qty=items.find(i=>i.str==='1'&&Math.abs(i.transform[5]-sku.transform[5])<1&&Math.abs(i.transform[4]-heading.transform[4])<1);
   assert.ok(qty);
  }finally{await doc.destroy();}
 }
});
