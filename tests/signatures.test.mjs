import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createCanvas,DOMMatrix,ImageData,Path2D} from '@napi-rs/canvas';
import {PDFDocument,degrees} from 'pdf-lib';
import {applySignatures,signatureRectangle} from '../src/signature-placement.js';
Object.assign(globalThis,{DOMMatrix,ImageData,Path2D});
const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
const image=createCanvas(120,40);image.getContext('2d').fillStyle='red';image.getContext('2d').fillRect(0,0,120,40);const signature=image.toDataURL('image/png');
async function fixture(){const pdf=await PDFDocument.create();for(const rotation of [0,90,180,270]){const page=pdf.addPage([300,400]);page.setCropBox(25,40,220,280);page.setRotation(degrees(rotation));}return pdf;}
test('signature coordinates match previews on cropped pages at every right-angle rotation',async()=>{
 const pdf=await fixture(),placements=[1,2,3,4].map(page=>({page,x:.2,y:.3,width:.3,height:.1,signature}));await applySignatures(pdf,placements);
 const bytes=await pdf.save();mkdirSync('.test-output',{recursive:true});writeFileSync('.test-output/signing-rotations.pdf',bytes);
 const rendered=await getDocument({data:bytes.slice(),isEvalSupported:false}).promise;
 try{for(let n=1;n<=4;n++){
  const page=await rendered.getPage(n),view=page.getViewport({scale:2}),canvas=createCanvas(Math.ceil(view.width),Math.ceil(view.height));await page.render({canvasContext:canvas.getContext('2d'),viewport:view,background:'white'}).promise;
  const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let left=canvas.width,top=canvas.height,right=-1,bottom=-1;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){const i=(y*canvas.width+x)*4;if(data[i]>200&&data[i+1]<70&&data[i+2]<70){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}}
  assert.ok(right>left,`Missing signature on page ${n}`);assert.ok(Math.abs(left-view.width*.2)<=2,`Incorrect left position on page ${n}`);assert.ok(Math.abs(top-view.height*.3)<=2,`Incorrect top position on page ${n}`);assert.ok(Math.abs(right-left+1-view.width*.3)<=3,`Incorrect width on page ${n}`);assert.ok(Math.abs(bottom-top+1-view.height*.1)<=3,`Incorrect height on page ${n}`);
 }}finally{await rendered.destroy();}
});
test('multiple signatures can share a page and other pages remain unsigned',async()=>{
 const pdf=await fixture();await applySignatures(pdf,[{page:2,x:0,y:0,width:.2,height:.1,signature},{page:2,x:.8,y:.9,width:.2,height:.1,signature}]);const restored=await PDFDocument.load(await pdf.save());assert.equal(restored.getPageCount(),4);assert.ok(!restored.getPage(0).node.Contents());assert.ok(restored.getPage(1).node.Contents());assert.ok(!restored.getPage(2).node.Contents());
});
test('invalid, empty, out-of-bounds and nonlocal placements fail clearly',async()=>{
 const pdf=await fixture(),p={page:1,x:0,y:0,width:.2,height:.1,signature};
 for(const placements of [[],[{...p,page:0}],[{...p,page:5}],[{...p,page:1.5}],[{...p,x:-.01}],[{...p,x:.9}],[{...p,width:NaN}],[{...p,height:0}],[{...p,signature:'https://example.com/sign.png'}],Array(101).fill(p)])await assert.rejects(()=>applySignatures(pdf,placements));
 assert.throws(()=>signatureRectangle(pdf.getPage(0),{x:0,y:Infinity,width:.2,height:.2}));
});
