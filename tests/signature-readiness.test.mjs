import{test}from'node:test';
import assert from'node:assert/strict';
import{JSDOM}from'jsdom';
import{createCanvas,DOMMatrix,ImageData,Path2D}from'@napi-rs/canvas';
const dom=new JSDOM('<main></main>',{url:'http://localhost/'});
Object.assign(globalThis,{document:dom.window.document,location:dom.window.location,DOMMatrix,ImageData,Path2D});
const backing=new WeakMap(),original=document.createElement.bind(document);
dom.window.HTMLCanvasElement.prototype.getContext=function(){if(!backing.has(this))backing.set(this,createCanvas(this.width,this.height));return backing.get(this).getContext('2d');};
document.createElement=(tag,...args)=>tag==='canvas'?createCanvas(1,1):original(tag,...args);
const{signatureEditor}=await import('../src/signature-editor.js');
const flush=()=>new Promise(r=>setImmediate(r));
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return{promise,resolve,reject};}
function setup(loader){const root=original('div');document.querySelector('main').append(root);const options={};const dispose=signatureEditor(root,{data:new Uint8Array(),count:2},options,loader);const find=id=>root.querySelector('#'+id);const type=()=>{find('sign-name').value='Test User';find('sign-use-name').click();};return{root,options,find,type,dispose};}
function fakePdf(render=()=>Promise.resolve()){
 return{getPage:async()=>({getViewport:()=>({width:300,height:400}),render:()=>({promise:render(),cancel(){}})}),destroy:async()=>{}};
}
test('creating a signature before the PDF is ready waits for the rendered page',async()=>{
 const pending=deferred(),render=deferred(),ui=setup(()=>pending.promise);
 try{ui.type();assert.ok(ui.options.signature);assert.equal(ui.find('sign-place').disabled,true);assert.match(ui.find('sign-status').textContent,/Waiting for the PDF preview/);
  pending.resolve(fakePdf(()=>render.promise));await flush();assert.equal(ui.find('sign-place').disabled,true);
  render.resolve();await flush();assert.equal(ui.find('sign-place').disabled,false);assert.match(ui.find('sign-status').textContent,/Signature ready/);
 }finally{ui.dispose();ui.root.remove();}
});
test('loading failure remains visible after creating a signature and retry preserves it',async()=>{
 let attempts=0;const ui=setup(async()=>{if(!attempts++)throw new Error('Server unavailable.');return fakePdf();});
 try{await flush();ui.type();const signature=ui.options.signature;assert.equal(ui.find('sign-place').disabled,true);assert.equal(ui.find('sign-retry').hidden,false);assert.match(ui.find('sign-status').textContent,/Server unavailable/);
  ui.find('sign-retry').click();await flush();assert.equal(ui.find('sign-place').disabled,false);assert.equal(ui.find('sign-retry').hidden,true);assert.equal(ui.options.signature,signature);
 }finally{ui.dispose();ui.root.remove();}
});
test('page changes disable placement until the next render finishes',async()=>{
 const next=deferred();let renders=0;const ui=setup(async()=>fakePdf(()=>++renders===1?Promise.resolve():next.promise));
 try{await flush();ui.type();assert.equal(ui.find('sign-place').disabled,false);ui.find('sign-next').click();await flush();assert.equal(ui.find('sign-place').disabled,true);next.resolve();await flush();assert.equal(ui.find('sign-place').disabled,false);
 }finally{ui.dispose();ui.root.remove();}
});
test('render errors expose retry instead of leaving a blank loading preview',async()=>{
 const ui=setup(async()=>fakePdf(()=>Promise.reject(new Error('Render failed.'))));
 try{await flush();ui.type();assert.equal(ui.find('sign-place').disabled,true);assert.equal(ui.find('sign-retry').hidden,false);assert.equal(ui.find('sign-stage').classList.contains('loading'),false);assert.match(ui.find('sign-status').textContent,/Render failed/);
 }finally{ui.dispose();ui.root.remove();}
});
