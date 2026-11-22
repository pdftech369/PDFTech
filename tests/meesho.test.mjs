import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { createCanvas } from '@napi-rs/canvas';
import { PDFDocument, PDFDict, PDFName, PDFRawStream, degrees } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { analyzeMeesho, orderMeesho, processMeesho } from '../src/meesho-processing.js';
import { parsePages } from '../src/tools.js';

globalThis.document={createElement:()=>createCanvas(1,1)};
const loadRendered=data=>pdfjs.getDocument({
 data:data.slice(),isEvalSupported:false,standardFontDataUrl:resolve('node_modules/pdfjs-dist/standard_fonts')+'/',
}).promise;
const dependencies={parsePages,loadRendered};
const analyze=(items,options={})=>analyzeMeesho(items,options,()=>{},dependencies);
const generate=(items,options={})=>processMeesho(items,options,()=>{},dependencies);
const sample=process.env.MEESHO_SAMPLE_PDF||join(homedir(),'Downloads','Misho','Source.pdf');
const fixture=()=>({file:{name:'meesho.pdf'},data:new Uint8Array(readFileSync(sample))});
const firstPDF=result=>PDFDocument.load(result.previews[0].data);
async function outputText(preview){
 const doc=await loadRendered(preview.data),items=[];
 try{for(let n=1;n<=doc.numPages;n++)items.push((await (await doc.getPage(n)).getTextContent()).items.map(i=>i.str).join(' '));}
 finally{await doc.destroy();}
 return items;
}
async function printedProductRows(preview){
 const doc=await loadRendered(preview.data);
 let count=0;
 try{
  for(let n=1;n<=doc.numPages;n++){
   const page=await doc.getPage(n),items=(await page.getTextContent()).items;
   for(const sku of items.filter(i=>i.str==='706-15 - JCB')){
    const [a,b,,,x,y]=sku.transform;
    const along=i=>a*(i.transform[4]-x)+b*(i.transform[5]-y);
    const across=i=>a*(i.transform[5]-y)-b*(i.transform[4]-x);
    assert.ok(items.some(i=>i.str==='1'&&along(i)>0&&Math.abs(across(i))<1
     &&items.some(header=>header.str==='Qty'&&Math.abs(along(header)-along(i))<1&&Math.sign(across(header))===1)));
    count++;
   }
  }
 }finally{await doc.destroy();}
 return count;
}

test('Meesho sample preserves label, product and invoice associations and prints four-up or two-up',{skip:!existsSync(sample)},async()=>{
 const item=fixture(),a=await analyze([item]);
 assert.deepEqual(a.records.map(r=>[r.courier,r.shipmentIds[0],r.orderIds[0]]),[
  ['Shadowfax','SF3924284990FPL','325468932918075072_1'],
  ['Valmo','VL0085266948789','325286592820403968_1'],
  ['ValmoPlus','VL0085262175748','325263294472511104_1'],
  ['ValmoPlus','VL0085262175751','325262408127995392_1'],
 ]);
 assert.equal(a.warnings.length,0);
 assert.ok(a.records.every(r=>r.invoiceRefs.length===1&&r.products[0].sku==='706-15 - JCB'&&r.products[0].quantity===1));
 assert.ok(a.records[2].address===a.records[3].address);
 assert.notEqual(a.records[0].box.bottom,a.records[3].box.bottom);
 const cropped=await generate([item],{printA4:true,pageNumbers:true,storeQR:true,storeURL:'https://example.com/shop',qrPlacement:'top-left'});
 const croppedPdf=await firstPDF(cropped);
 assert.equal(croppedPdf.getPageCount(),1);
 const [labels]=await outputText(cropped.previews[0]);
 for(const r of a.records)assert.ok(labels.includes(r.shipmentIds[0]));
 assert.ok(labels.includes('Label 4 / 4'));
 assert.equal((labels.match(/706-15 - JCB/g)||[]).length,4);
 assert.equal(await printedProductRows(cropped.previews[0]),4);
 const thermal=await generate([item]);
 assert.equal((await firstPDF(thermal)).getPageCount(),4);
 assert.equal(await printedProductRows(thermal.previews[0]),4);
 const objects=croppedPdf.getPage(0).node.Resources().lookup(PDFName.of('XObject'),PDFDict);
 assert.deepEqual(objects.keys().map(key=>Number(objects.lookup(key,PDFRawStream).dict.get(PDFName.of('BBox')).asArray()[1])),a.records.map(r=>r.box.bottom));
 const kept=await generate([item],{printA4:true,invoiceMode:'trim',storeQR:true,storeURL:'https://example.com/shop',labelDate:true,labelTimezone:'Asia/Kolkata'});
 assert.equal((await firstPDF(kept)).getPageCount(),2);
 assert.equal(await printedProductRows(kept.previews[0]),4);
 const invoiceText=await outputText(kept.previews[0]);
 assert.ok(/TAX INVOICE/i.test(invoiceText[0]));
 assert.ok(invoiceText[0].includes('Asia/Kolkata'));
 assert.ok(invoiceText[1].includes(a.records[3].orderIds[0]));
 const original=await firstPDF(await generate([item],{invoiceMode:'original'}));
 assert.deepEqual(original.getPage(0).getSize(),{width:595,height:842});
 await assert.rejects(generate([item],{invoiceMode:'compact'}),/too small.*A4/);
 const reports=await generate([item],{picklists:true,picklistInterval:3,repeatCustomers:true,summaryCopies:2,summaryPlacement:'separate',separateReview:true,reviewIds:'325468932918075072_1,unknown'});
 assert.equal(reports.summary.labels,4);assert.equal(reports.summary.picklists,2);
 assert.deepEqual(reports.summary.review.unmatched,['UNKNOWN']);
 assert.equal(reports.previews.length,3);
 const [repeat]=await outputText(reports.previews[2]);
 assert.ok(repeat.includes('325263294472511104_1'));assert.ok(repeat.includes('325262408127995392_1'));
 const source=await PDFDocument.load(item.data);
 const split=await Promise.all([[0,1],[2,3]].map(async (indices,index)=>{
  const pdf=await PDFDocument.create();for(const page of await pdf.copyPages(source,indices))pdf.addPage(page);
  return {file:{name:`part-${index}.pdf`},data:await pdf.save()};
 }));
 const merged=await generate(split,{mergeFiles:true,courierSort:true,printA4:true});
 assert.equal(merged.previews.length,1);assert.equal(merged.summary.labels,4);assert.equal(merged.summary.pages,1);
});

test('Meesho stable grouping combines ValmoExpress only and does not treat quantities as multi-orders',()=>{
 const records=['ValmoPlus','ValmoExpress','Shadowfax','Valmo','Valmo'].map((courier,position)=>({
  position,courier,seller:position===3?'Other':'Seller',multi:position===4,products:[{quantity:5}],
 }));
 assert.deepEqual(orderMeesho(records,{courierSort:true,combineValmo:true,multiLast:true}).map(r=>r.position),[2,1,3,0,4]);
 assert.deepEqual(orderMeesho(records,{sellerSort:true}).map(r=>r.position),[3,0,1,2,4]);
});

test('Meesho processes a compact combined template, rotated input and custom scan regions',async()=>{
 const source=await PDFDocument.create(),page=source.addPage([216,276]);
 page.drawText('Customer Address\nSample Customer',{x:10,y:254,size:11});
 page.drawText('ValmoExpress\nVL1234567890123',{x:110,y:251,size:9});
 page.drawText('Product Details',{x:10,y:193,size:9});
 page.drawText('SKU ID',{x:10,y:182,size:9});
 page.drawText('Qty.',{x:110,y:182,size:9});
 page.drawText('COMPACT-SKU',{x:10,y:170,size:9});
 page.drawText('3',{x:110,y:170,size:9});
 page.drawText('TAX INVOICE',{x:65,y:147,size:10});
 page.drawText('Sold by : Test seller',{x:10,y:124,size:9});
 page.drawText('Total Rs.100',{x:10,y:50,size:9});
 const item={file:{name:'compact.pdf'},data:await source.save()};
 const result=await generate([item],{invoiceMode:'compact'});
 assert.equal(result.summary.records[0].products[0].sku,'COMPACT-SKU');
 assert.equal(result.summary.records[0].products[0].quantity,3);
 const compact=await firstPDF(result);
 assert.deepEqual(compact.getPage(0).getSize(),{width:288,height:288});
 for(const [labelFormat,pages] of [['label',1],['a4',1],['single',1],['separate',2]]){
  const output=await generate([item],{labelFormat});
  assert.equal(output.summary.pages,pages);
  const doc=await firstPDF(output);
  if(labelFormat==='single'||labelFormat==='a4')assert.equal(doc.getPage(0).getWidth(),595.28);
 }
 page.setRotation(degrees(180));
 await assert.rejects(analyze([{...item,data:await source.save()}]),/Rotate the page upright/);
 const rotated=await PDFDocument.create(),upright=await PDFDocument.load(item.data);
 const embedded=await rotated.embedPage(upright.getPage(0)),rotatedPage=rotated.addPage([216,276]);
 rotatedPage.drawPage(embedded,{x:216,y:276,rotate:degrees(180)});
 rotatedPage.setRotation(degrees(180));
 const normalized=await analyze([{...item,data:await rotated.save()}]);
 assert.equal(normalized.records[0].shipmentIds[0],'VL1234567890123');
 const scan=await PDFDocument.create(),scanPage=scan.addPage([200,300]),canvas=createCanvas(100,150);
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,100,150);ctx.fillStyle='black';ctx.fillRect(10,10,80,40);
 const image=await scan.embedPng(canvas.toBuffer('image/png'));scanPage.drawImage(image,{x:0,y:0,width:200,height:300});
 const scanItem={file:{name:'scan.pdf'},data:await scan.save()};
 const manual=await analyze([scanItem],{cropMode:'custom',x:0,y:0,width:100,height:50});
 assert.equal(manual.records[0].box.height,150);assert.match(manual.warnings[0],/tracking ID/);
 await assert.rejects(generate([scanItem],{cropMode:'custom',x:0,y:0,width:100,height:50,storeQR:true,storeURL:'javascript:alert(1)'}),/HTTP/);
 await assert.rejects(analyze([{...item,data:new Uint8Array([1,2,3])}]),/PDF|header/i);
});

test('Meesho attaches a standalone invoice to its matching label across source files',async()=>{
 const make=async(name,draw)=>{
  const pdf=await PDFDocument.create();draw(pdf.addPage([260,370]));
  return {file:{name},data:await pdf.save()};
 };
 const label=await make('label.pdf',page=>{
  const text=(value,x,y)=>page.drawText(value,{x,y,size:9});
  text('Customer Address',12,350);text('Valmo',135,345);text('VL1234567890123',135,325);
  text('Product Details',12,295);text('SKU',12,280);text('Qty',90,280);text('Order No.',140,280);
  text('TEST-SKU',12,265);text('2',90,265);text('123456789012345678_1',140,265);
 });
 const invoice=await make('invoice.pdf',page=>{
  page.drawText('TAX INVOICE',{x:84,y:350,size:10});
  page.drawText('Sold by : Example Seller',{x:12,y:320,size:9});
  page.drawText('Purchase Order No.\n123456789012345678',{x:12,y:290,size:9,lineHeight:12});
  page.drawText('Total Rs.100',{x:12,y:80,size:9});
 });
 const analysis=await analyze([invoice,label],{invoiceMode:'trim'});
 assert.equal(analysis.records.length,1);
 assert.equal(analysis.records[0].seller,'Example Seller');
 assert.equal(analysis.records[0].invoiceRefs[0].sourceName,'invoice.pdf');
 const result=await generate([invoice,label],{invoiceMode:'trim',printA4:true});
 assert.equal(result.summary.labels,1);
 assert.equal(result.summary.pages,1);
});
