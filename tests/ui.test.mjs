import { toolSlug } from '../src/urls.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createCanvas, loadImage, DOMMatrix, ImageData, Path2D } from '@napi-rs/canvas';
import { PDFDocument, StandardFonts } from 'pdf-lib';
const dom=new JSDOM(readFileSync('src/index.html','utf8'),{url:'http://localhost/compress-pdf'}),registrations=new Map();
const originalFetch=globalThis.fetch;
globalThis.fetch=(url,init)=>String(url).startsWith('/api/uploads/')?Promise.resolve(Response.json({stored:true,key:'documents/'+String(url).split('/').pop()+'/test/file.bin'},{status:201})):originalFetch(url,init);
Object.assign(globalThis,{document:dom.window.document,window:dom.window,location:dom.window.location,Element:dom.window.Element,HTMLElement:dom.window.HTMLElement,SVGElement:dom.window.SVGElement,DOMMatrix,ImageData,Path2D,requestAnimationFrame:callback=>setTimeout(callback,0)});
window.scrollTo=()=>{};document.modelContext={registerTool:tool=>registrations.set(tool.name,tool)};
const canvases=new WeakMap();dom.window.HTMLCanvasElement.prototype.getContext=function(){if(!canvases.has(this))canvases.set(this,createCanvas(this.width,this.height));return canvases.get(this).getContext('2d');};
dom.window.HTMLCanvasElement.prototype.toDataURL=function(){return canvases.get(this)?.toDataURL()||'';};
const original=document.createElement.bind(document);document.createElement=(tag,...args)=>tag==='canvas'?createCanvas(1,1):original(tag,...args);
globalThis.createImageBitmap=async file=>{const image=await loadImage(Buffer.from(await file.arrayBuffer()));image.close=()=>{};return image;};
const source=await PDFDocument.create(),font=await source.embedFont(StandardFonts.Helvetica);source.addPage([300,400]).drawText('UI test',{x:40,y:200,font,size:20});const pdfBytes=await source.save();
const image=createCanvas(10,10).toBuffer('image/png');
const {tools}=await import('../src/pdf-engine.js');await import('../src/app.js');
test('clean paths, legacy URLs, navigation and canonical metadata',()=>{
 assert.equal(document.querySelector('h1').textContent,'Compress PDF');
 assert.equal(document.querySelector('link[rel="canonical"]').href,'https://pdftech.in/compress-pdf');
 document.querySelector('a[href="/merge-pdf"]').click();
 assert.equal(location.pathname,'/merge-pdf');
 assert.equal(document.querySelector('h1').textContent,'Merge PDF');
 window.history.replaceState(null,'','/compress-pdf');
 window.dispatchEvent(new dom.window.Event('popstate'));
 assert.equal(document.querySelector('h1').textContent,'Compress PDF');
 window.history.replaceState(null,'','/dist/#tool=split-pdf');
 window.dispatchEvent(new dom.window.Event('hashchange'));
 assert.equal(location.pathname,'/split-pdf');assert.equal(location.hash,'');
 document.querySelector('a[href="/#all-tools"]').click();
 assert.equal(location.pathname,'/');assert.ok(document.querySelector('.hero'));
 assert.equal(document.querySelector('link[rel="canonical"]').href,'https://pdftech.in/');
 assert.equal(document.querySelectorAll('a[href^="#tool="]').length,0);
});
test('unavailable upload storage does not show a frontend error or block the workspace',async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=(url,init)=>String(url).startsWith('/api/uploads/')?Promise.resolve(Response.json({error:'R2 unavailable'},{status:503})):previous(url,init);
 try{location.hash='tool=merge-pdf';window.dispatchEvent(new dom.window.Event('hashchange'));await document.getElementById('file-input').onchange({target:{files:[new File([pdfBytes],'storage-fallback.pdf',{type:'application/pdf'})]}});assert.ok(document.getElementById('process'));assert.equal(document.getElementById('error-container').textContent,'');}
 finally{globalThis.fetch=previous;}
});
for(const tool of tools)test(`workspace: ${tool.id}`,async()=>{
 location.hash=`tool=${tool.id}`;window.dispatchEvent(new dom.window.Event('hashchange'));assert.equal(document.querySelector('h1').textContent,tool.name);assert.equal(location.pathname,'/'+toolSlug(tool.id));
 const input=document.getElementById('file-input');assert.ok(input);const kind=tool.input||'pdf';let file;
 if(tool.image||kind==='images')file=new File([image],'image.png',{type:'image/png'});
 else if(['pdf','encrypted','raw-pdf','attachments'].includes(kind))file=new File([pdfBytes],'sample.pdf',{type:'application/pdf'});
 else{const ext=kind==='word'?'docx':kind==='excel'?'xlsx':kind==='powerpoint'?'pptx':kind;file=new File(['input'],`sample.${ext}`);}
 await input.onchange({target:{files:[file]}});
 assert.ok(document.getElementById('process'),document.getElementById('error-container').textContent);
 for(const [key,label] of tool.fields||[])assert.equal(document.querySelector(`label[for="${key}"]`).textContent,label);
 if(tool.id.endsWith('-label-cropper')){
  const cards=[...document.querySelectorAll('#fk-formats input')];
  assert.deepEqual(cards.map(card=>card.value),['label','a4','single','separate']);
  const selected=()=>registrations.get('list_pdf_tools').execute().workspace.settings;
  const meesho=tool.id.startsWith('meesho');
  for(const card of [cards[1],cards[0],cards[2],cards[3]]){
   card.click();
   assert.equal(selected().labelFormat,card.value);
   assert.equal(selected()[meesho?'invoiceMode':'keepInvoice'],['single','separate'].includes(card.value)?(meesho?'trim':'true'):(meesho?'omit':'false'));
   if(card.value==='a4')assert.equal(selected()[meesho?'printA4':'paperLayout'],meesho?'true':'a4-4');
  }
  const invoice=document.getElementById(meesho?'invoiceMode':'keepInvoice');
  if(meesho){invoice.value='omit';invoice.dispatchEvent(new dom.window.Event('input'));}
  else invoice.click();
  assert.equal(selected().labelFormat,undefined);
  assert.equal(document.querySelector('#fk-formats input:checked').value,'label');
 }
 if(tool.id==='protect-pdf'){const p=document.getElementById('password');p.value='secret-test';p.dispatchEvent(new dom.window.Event('input'));const state=registrations.get('list_pdf_tools').execute();assert.equal(state.workspace.settings.password,'set');assert.ok(!JSON.stringify(state).includes('secret-test'));}
});
