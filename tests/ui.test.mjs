import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { createCanvas, loadImage, DOMMatrix, ImageData, Path2D } from '@napi-rs/canvas';
import { PDFDocument, StandardFonts } from 'pdf-lib';
const dom=new JSDOM(readFileSync('src/index.html','utf8'),{url:'http://localhost/'}),registrations=new Map();
Object.assign(globalThis,{document:dom.window.document,window:dom.window,location:dom.window.location,Element:dom.window.Element,HTMLElement:dom.window.HTMLElement,SVGElement:dom.window.SVGElement,DOMMatrix,ImageData,Path2D,requestAnimationFrame:callback=>setTimeout(callback,0)});
window.scrollTo=()=>{};document.modelContext={registerTool:tool=>registrations.set(tool.name,tool)};
const canvases=new WeakMap();dom.window.HTMLCanvasElement.prototype.getContext=function(){if(!canvases.has(this))canvases.set(this,createCanvas(this.width,this.height));return canvases.get(this).getContext('2d');};
dom.window.HTMLCanvasElement.prototype.toDataURL=function(){return canvases.get(this)?.toDataURL()||'';};
const original=document.createElement.bind(document);document.createElement=(tag,...args)=>tag==='canvas'?createCanvas(1,1):original(tag,...args);
globalThis.createImageBitmap=async file=>{const image=await loadImage(Buffer.from(await file.arrayBuffer()));image.close=()=>{};return image;};
const source=await PDFDocument.create(),font=await source.embedFont(StandardFonts.Helvetica);source.addPage([300,400]).drawText('UI test',{x:40,y:200,font,size:20});const pdfBytes=await source.save();
const image=createCanvas(10,10).toBuffer('image/png');
const {tools}=await import('../src/pdf-engine.js');await import('../src/app.js');
for(const tool of tools)test(`workspace: ${tool.id}`,async()=>{
 location.hash=`tool=${tool.id}`;window.dispatchEvent(new dom.window.Event('hashchange'));assert.equal(document.querySelector('h1').textContent,tool.name);
 const input=document.getElementById('file-input');assert.ok(input);const kind=tool.input||'pdf';let file;
 if(tool.image||kind==='images')file=new File([image],'image.png',{type:'image/png'});
 else if(['pdf','encrypted','raw-pdf','attachments'].includes(kind))file=new File([pdfBytes],'sample.pdf',{type:'application/pdf'});
 else{const ext=kind==='word'?'docx':kind==='excel'?'xlsx':kind==='powerpoint'?'pptx':kind;file=new File(['input'],`sample.${ext}`);}
 await input.onchange({target:{files:[file]}});
 assert.ok(document.getElementById('process'),document.getElementById('error-container').textContent);
 for(const [key,label] of tool.fields||[])assert.equal(document.querySelector(`label[for="${key}"]`).textContent,label);
 if(tool.id==='protect-pdf'){const p=document.getElementById('password');p.value='secret-test';p.dispatchEvent(new dom.window.Event('input'));const state=registrations.get('list_pdf_tools').execute();assert.equal(state.workspace.settings.password,'set');assert.ok(!JSON.stringify(state).includes('secret-test'));}
});
