import { test, after } from 'node:test';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { createCanvas, loadImage, Image, ImageData, DOMMatrix, Path2D } from '@napi-rs/canvas';
import { PDFDocument, StandardFonts, rgb, degrees, PDFName } from 'pdf-lib';
import { unzipSync, zipSync, strToU8, strFromU8 } from 'fflate';
import createQpdf from '@neslinesli93/qpdf-wasm';
import { transformPdf } from '../src/qpdf-core.js';
const dom=new JSDOM('<!doctype html>');
const fontServer=createServer((req,res)=>{try{const filename=req.url.split('/').pop();if(!/^[\w.-]+$/.test(filename))throw new Error();res.end(readFileSync(resolve('node_modules/pdfjs-dist/standard_fonts',filename)));}catch{res.writeHead(404).end();}});
await new Promise(r=>fontServer.listen(0,'127.0.0.1',r));after(()=>fontServer.close());
Object.assign(globalThis,{document:dom.window.document,DOMParser:dom.window.DOMParser,XMLSerializer:dom.window.XMLSerializer,Image,ImageData,DOMMatrix,Path2D,location:{href:`http://127.0.0.1:${fontServer.address().port}/`}});
const createElement=document.createElement.bind(document);
document.createElement=(tag,...args)=>tag==='canvas'?createCanvas(1,1):createElement(tag,...args);
globalThis.createImageBitmap=async file=>{const img=await loadImage(Buffer.from(await file.arrayBuffer()));img.close=()=>{};return img;};
// Exercise the same QPDF transformation used by the browser worker without launching a browser.
globalThis.Worker=class{postMessage({data,flags}){transformPdf(createQpdf,data,flags,f=>resolve('node_modules/@neslinesli93/qpdf-wasm/dist',f)).then(bytes=>this.onmessage({data:{bytes}}),e=>this.onmessage({data:{error:e.message}}));}terminate(){}};
const {tools,inspectFile,parsePages,processTool}=await import('../src/pdf-engine.js');
const browserPdfjs=await import('pdfjs-dist');
browserPdfjs.GlobalWorkerOptions.workerSrc=pathToFileURL(resolve('node_modules/pdfjs-dist/build/pdf.worker.min.mjs')).href;
const {openArchive,readXML}=await import('../src/extra-tools.js');
const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
mkdirSync('.test-output',{recursive:true});
const source=await PDFDocument.create();source.setTitle('Regression sample');source.setAuthor('PDFTech tests');const font=await source.embedFont(StandardFonts.Helvetica);
for(let i=0;i<3;i++){const p=source.addPage([300+i*20,400]);p.drawText(`PAGE ${i+1} TEST SECRET`,{x:30,y:320,size:18,font});}
source.addPage([300,400]);
const field=source.getForm().createTextField('customer');field.setText('Before');field.addToPage(source.getPage(0),{x:30,y:200,width:150,height:25});
await source.attach(strToU8('attachment text'),'sample.txt');
const bytes=await source.save();writeFileSync('.test-output/sample.pdf',bytes);
const input=await inspectFile(new File([bytes],'sample.pdf',{type:'application/pdf'}));
const pngCanvas=createCanvas(150,70);pngCanvas.getContext('2d').fillStyle='white';pngCanvas.getContext('2d').fillRect(0,0,150,70);pngCanvas.getContext('2d').fillStyle='black';pngCanvas.getContext('2d').font='24px sans-serif';pngCanvas.getContext('2d').fillText('HELLO',12,40);
const png=pngCanvas.toBuffer('image/png');writeFileSync('.test-output/image.png',png);
const signature='data:image/png;base64,'+png.toString('base64');
function options(t){return{pages:'1-2',pageSize:'a4',orientation:'portrait',margin:'small',quality:'balanced',resolution:'standard',rotation:'90',text:'TEST',position:'bottom-right',fontSize:'16',opacity:'0.2',start:'1',signatureWidth:'100',signature,...Object.fromEntries((t.fields||[]).filter(f=>f[0]!=='pages').map(([key,,,value])=>[key,value]))};}
async function run(id,opts={},items=[input]){const t=tools.find(t=>t.id===id);assert.ok(t,id);return processTool(t,items,{...options(t),...opts},()=>{});}
async function asPdf(result){assert.ok(result.blob.size>0);return PDFDocument.load(new Uint8Array(await result.blob.arrayBuffer()));}
async function textOf(result){const d=await pdfjs.getDocument({data:new Uint8Array(await result.blob.arrayBuffer()),standardFontDataUrl:resolve('node_modules/pdfjs-dist/standard_fonts')+'/',isEvalSupported:false}).promise;try{const all=[];for(let i=1;i<=d.numPages;i++)all.push((await (await d.getPage(i)).getTextContent()).items.map(x=>x.str).join(' '));return all.join('\n');}finally{await d.destroy();}}

test('shipping croppers run through the real PDF.js processing pipeline',async()=>{
 for(const market of ['amazon','flipkart','meesho']){
  const doc=await PDFDocument.create(),p=doc.addPage([595.28,841.89]);
  p.drawText(market==='amazon'?'Ship To Tracking ID':market==='flipkart'?'E-Kart Logistics':'Customer Address',{x:200,y:700,size:12});
  if(market==='amazon')doc.addPage().drawText('Tax Invoice',{x:20,y:600});
  if(market==='meesho')p.drawText('Original For Recipient',{x:20,y:400,size:12});
  const data=await doc.save(),item=await inspectFile(new File([data],market+'.pdf'));
  const result=await run(market+'-label-cropper',{pages:`1-${item.count}`,...(market==='flipkart'?{cropMode:'custom',paperLayout:'thermal'}:{}),...(market==='amazon'?{picklists:'false'}:{})},[item]);
  const output=await asPdf(result);assert.equal(output.getPageCount(),1);assert.deepEqual(output.getPage(0).getSize(),{width:288,height:432});
 }
});

test('Amazon crops A4 whitespace, skips addressed invoices and preserves printable label content',async()=>{
 const doc=await PDFDocument.create(),page=doc.addPage([595.28,841.89]);
 page.drawRectangle({x:45,y:455,width:260,height:330,borderWidth:1,borderColor:rgb(0,0,0)});
 page.drawText('AMAZON TEST LABEL - NOT FOR SHIPPING',{x:55,y:760,size:9});
 page.drawText('Ship To: SAMPLE CUSTOMER',{x:55,y:735,size:11});
 page.drawText('Tracking ID: TEST123456789',{x:55,y:710,size:11});
 for(let i=0;i<60;i++)if(i%3!==0)page.drawRectangle({x:60+i*3,y:500,width:i%2?1:2,height:70,color:rgb(0,0,0)});
 doc.addPage([595.28,841.89]).drawText('Tax Invoice - Shipping Address - Ship To',{x:40,y:700,size:12});
 const thermal=doc.addPage([288,432]);thermal.drawText('Ship To: SAMPLE TWO',{x:25,y:380,size:11});thermal.drawText('Tracking ID: DEMO456',{x:25,y:350,size:11});
 const bytes=await doc.save();writeFileSync('.test-output/amazon-demo.pdf',bytes);
 const item=await inspectFile(new File([bytes],'amazon-demo.pdf'));
 const result=await run('amazon-label-cropper',{pages:'1-3',paperLayout:'crop',picklists:'false'},[item]);
 const output=await asPdf(result);assert.equal(output.getPageCount(),2);
 const first=output.getPage(0).getSize();assert.ok(first.width>260&&first.width<285);assert.ok(first.height>330&&first.height<355);
 assert.deepEqual(output.getPage(1).getSize(),{width:288,height:432});
 const readable=await textOf(result);assert.match(readable,/TEST123456789/);assert.match(readable,/SAMPLE TWO/);assert.doesNotMatch(readable,/Tax Invoice/);
 const print=await run('amazon-label-cropper',{pages:'1-3',picklists:'false'},[item]);
 const printed=await asPdf(print);assert.equal(printed.getPageCount(),2);assert.deepEqual(printed.getPage(0).getSize(),{width:288,height:432});
 writeFileSync('.test-output/amazon-demo-cropped.pdf',new Uint8Array(await print.blob.arrayBuffer()));
});
test('input validation and page selections',async()=>{
 assert.deepEqual(parsePages('3, 1-2',4),[2,0,1]);for(const x of ['', '0','3-1','5','1,,2','NaN'])assert.throws(()=>parsePages(x,4));
 await assert.rejects(()=>inspectFile(new File(['bad'],'x.pdf')));assert.throws(()=>readXML('<!DOCTYPE x><x/>'));assert.throws(()=>readXML('<x>'));
 assert.equal(new Set(tools.map(t=>t.id)).size,tools.length);assert.ok(!tools.some(t=>t.id.includes('workflow')));
});
test('existing tools preserve their core behavior',async()=>{
 assert.equal((await asPdf(await run('merge-pdf',{},[input,input]))).getPageCount(),8);
 assert.equal((await asPdf(await run('split-pdf'))).getPageCount(),2);
 assert.equal((await asPdf(await run('organize-pdf',{pages:'3,1,1'}))).getPageCount(),3);
 assert.equal((await asPdf(await run('rotate-pdf'))).getPage(0).getRotation().angle,90);
 for(const id of ['edit-pdf','watermark-pdf','number-pdf','sign-pdf']){const result=await run(id);assert.equal((await asPdf(result)).getPageCount(),4);if(id!=='sign-pdf')assert.match(await textOf(result),id==='number-pdf'?/1/:/TEST/);}
 const img=await inspectFile(new File([png],'photo.png',{type:'image/png'}),true);assert.equal((await asPdf(await run('jpg-to-pdf',{},[img]))).getPageCount(),1);
 assert.match(await (await run('pdf-to-text')).blob.text(),/PAGE 1/);
 assert.ok((await run('pdf-to-jpg',{pages:'1'})).blob.size>100);
 const compressed=await run('compress-pdf');assert.equal((await asPdf(compressed)).getPageCount(),4);
});
const counts={'delete-pages':2,'reverse-pages':4,'duplicate-pages':6,'add-blank-page':5,'alternate-merge':8,'duplex-collate':8,'overlay-pdf':4,'n-up-pdf':2,'pdf-booklet':2,'combine-single-page':1,'divide-pages':8,'resize-pdf':4,'rotate-custom':4,'crop-pdf':4,'edit-metadata':4,'remove-metadata':4,'remove-annotations':4,'flatten-pdf':4,'form-filler':4,'header-footer':4,'bates-numbering':4,'add-page-labels':4,'bookmark':4,'add-attachments':4,'remove-attachments':4,'background-color':4};
for(const [id,count] of Object.entries(counts))test(id,async()=>{
 let items=[input];if(['alternate-merge','duplex-collate','overlay-pdf'].includes(id))items=[input,input];if(id==='add-attachments')items=[input,{file:new File(['new attachment'],'note.txt'),data:strToU8('new attachment')}];
 const result=await run(id,{values:'{"customer":"After"}',header:'Header {page}',footer:'Page {page} of {total}',pages:'1-2'},items),pdf=await asPdf(result);assert.equal(pdf.getPageCount(),count);
 if(id==='delete-pages')assert.doesNotMatch(await textOf(result),/PAGE 1|PAGE 2/);
 if(id==='reverse-pages')assert.ok((await textOf(result)).indexOf('PAGE 3')<(await textOf(result)).indexOf('PAGE 1'));
 if(id==='crop-pdf')assert.equal(pdf.getPage(0).getCropBox().width,240);
 if(id==='edit-metadata')assert.equal(pdf.getAuthor(),'');
 if(id==='remove-metadata')assert.equal(pdf.getAuthor(),undefined);
 if(id==='flatten-pdf')assert.equal(pdf.getForm().getFields().length,0);
 if(id==='form-filler')assert.equal(pdf.getForm().getTextField('customer').getText(),'After');
 if(id==='remove-attachments'){const doc=await pdfjs.getDocument({data:new Uint8Array(await result.blob.arrayBuffer())}).promise;assert.equal(await doc.getAttachments(),null);await doc.destroy();}
});
for(const id of ['split-each-page','split-by-size','split-by-text','pdf-to-zip','extract-attachments'])test(id,async()=>{const result=await run(id,{phrase:'PAGE 2'}),files=unzipSync(new Uint8Array(await result.blob.arrayBuffer()));assert.ok(Object.keys(files).length);for(const [name,data] of Object.entries(files))if(name.endsWith('.pdf'))assert.ok((await PDFDocument.load(data)).getPageCount()>0);});
test('bookmarks split and contents',async()=>{
 const result=await run('bookmark',{bookmarks:'[{"title":"One","page":1},{"title":"Three","page":3}]'}),data=new Uint8Array(await result.blob.arrayBuffer()),withBookmarks=await inspectFile(new File([data],'bookmarks.pdf'));
 const split=unzipSync(new Uint8Array(await (await run('split-by-bookmarks',{},[withBookmarks])).blob.arrayBuffer()));assert.equal(Object.keys(split).length,2);
 const toc=await run('table-of-contents',{},[withBookmarks]);assert.equal((await asPdf(toc)).getPageCount(),5);assert.match(await textOf(toc),/Contents/);
});
for(const id of ['page-dimensions','view-metadata','form-fields','fingerprint-pdf'])test(id,async()=>{const r=await run(id),value=await r.blob.text();assert.ok(value.length>5);if(id==='fingerprint-pdf')assert.match(value,/^[a-f0-9]{64} /);else assert.ok(JSON.parse(value));});
for(const id of ['linearize-pdf','repair-pdf','lossless-compress','protect-pdf','unlock-pdf','change-permissions'])test(id,async()=>{
 let items=[input];if(id==='unlock-pdf'){const locked=await run('protect-pdf',{password:'correct-password',confirmPassword:'correct-password'});items=[{...input,data:new Uint8Array(await locked.blob.arrayBuffer())}];}
 const result=await run(id,{password:'correct-password',confirmPassword:'correct-password'},items);
 if(id==='protect-pdf'){writeFileSync('.test-output/encrypted.pdf',new Uint8Array(await result.blob.arrayBuffer()));await assert.rejects(()=>asPdf(result),/encrypted/i);const d=await pdfjs.getDocument({data:new Uint8Array(await result.blob.arrayBuffer()),password:'correct-password'}).promise;assert.equal(d.numPages,4);await d.destroy();}
 else if(id==='change-permissions'){const d=await pdfjs.getDocument({data:new Uint8Array(await result.blob.arrayBuffer())}).promise;assert.ok(await d.getPermissions());await d.destroy();}
 else assert.equal((await asPdf(result)).getPageCount(),4);
});
for(const id of ['rasterize-pdf','sanitize-pdf','redact-pdf','pdf-to-greyscale','invert-colors','adjust-colors','remove-blank-pages'])test(id,async()=>{
 const r=await run(id,{pages:'1-4',x:'0',y:'0',width:'100',height:'100'}),pdf=await asPdf(r);assert.equal(pdf.getPageCount(),id==='remove-blank-pages'?3:4);assert.equal(pdf.getForm().getFields().length,0);assert.doesNotMatch(await textOf(r),/SECRET/);if(id==='redact-pdf')writeFileSync('.test-output/redacted.pdf',new Uint8Array(await r.blob.arrayBuffer()));
});
for(const id of ['pdf-to-png','pdf-to-webp','pdf-to-bmp','pdf-to-tiff','pdf-to-svg','pdf-to-cbz','pdf-to-markdown','pdf-to-json','pdf-to-html','pdf-to-word','pdf-to-csv','pdf-to-excel'])test(id,async()=>{
 const r=await run(id,{pages:'1'}),data=new Uint8Array(await r.blob.arrayBuffer());assert.ok(data.length>20);
 if(['pdf-to-word','pdf-to-excel','pdf-to-cbz'].includes(id)){const files=unzipSync(data);assert.ok(Object.keys(files).length);for(const [name,xml] of Object.entries(files))if(name.endsWith('.xml')||name.endsWith('.rels'))readXML(strFromU8(xml));}
 if(id==='pdf-to-json')assert.match(JSON.parse(await r.blob.text()).pages[0].text,/PAGE 1/);
 if(id==='pdf-to-html')assert.match(await r.blob.text(),/PAGE 1/);
 if(id==='pdf-to-png')assert.deepEqual(Array.from(data.slice(0,4)),[137,80,78,71]);
 if(id==='pdf-to-bmp')assert.equal(strFromU8(data.slice(0,2)),'BM');
 if(id==='pdf-to-svg')readXML(await r.blob.text());
 if(id==='pdf-to-word')writeFileSync('.test-output/text.docx',data);
 if(id==='pdf-to-excel')writeFileSync('.test-output/rows.xlsx',data);
});
const inputs={txt:'Hello text',md:'# Heading\n\nMarkdown content',html:'<p>HTML content</p><script>throw 1</script><img src="https://invalid.example/leak">',json:'{"hello":42}',xml:'<root>XML content</root>',csv:'Name,Value\nSample,42'};
for(const [format,content] of Object.entries(inputs))test(`${format} input conversion`,async()=>{const tool=tools.find(t=>t.input===format),item=await inspectFile(new File([content],'input.'+format),false,tool),result=await run(tool.id,{},[item]);assert.ok((await asPdf(result)).getPageCount());if(format==='html'){assert.doesNotMatch(await textOf(result),/throw 1/);assert.match(await textOf(result),/HTML content/);}});
for(const id of ['image-to-pdf','scan-to-pdf','cbz-to-pdf'])test(id,async()=>{const t=tools.find(t=>t.id===id),data=id==='cbz-to-pdf'?zipSync({'01.png':png}):png,file=new File([data],id==='cbz-to-pdf'?'comic.cbz':'image.png',{type:'image/png'}),item=await inspectFile(file,false,t),result=await run(id,{},[item]);assert.equal((await asPdf(result)).getPageCount(),1);});
test('EPUB spine is used instead of archive order',async()=>{const archive=zipSync(Object.fromEntries(Object.entries({'META-INF/container.xml':'<container><rootfiles><rootfile full-path="content.opf"/></rootfiles></container>','content.opf':'<package><manifest><item id="one" href="one.xhtml"/></manifest><spine><itemref idref="one"/></spine></package>','one.xhtml':'<html><body>Chapter ONE</body></html>'}).map(([k,v])=>[k,strToU8(v)]))),t=tools.find(t=>t.id==='epub-to-pdf'),item=await inspectFile(new File([archive],'book.epub'),false,t);assert.match(await textOf(await run(t.id,{},[item])),/Chapter ONE/);});
test('invalid options fail rather than generate misleading files',async()=>{
 await assert.rejects(()=>run('delete-pages',{pages:'1-4'}));await assert.rejects(()=>run('crop-pdf',{x:'90',width:'80'}));await assert.rejects(()=>run('protect-pdf',{password:'one',confirmPassword:'two'}));await assert.rejects(()=>run('form-filler',{values:'{"missing":"value"}'}));await assert.rejects(()=>run('split-by-bookmarks'));await assert.rejects(()=>run('overlay-pdf',{},[input]));await assert.rejects(()=>run('redact-pdf',{x:'NaN'}));
 await assert.rejects(()=>run('merge-pdf',{},[{...input,count:500},input]));await assert.rejects(()=>run('redact-pdf',{pages:''}));await assert.rejects(()=>run('protect-pdf',{password:'bad\0password',confirmPassword:'bad\0password'}));
});
for(const id of ['pdf-to-epub','pdf-to-pptx'])test(id,async()=>{const r=await run(id,{pages:'1'}),files=unzipSync(new Uint8Array(await r.blob.arrayBuffer()));assert.ok(Object.keys(files).length);for(const [name,data]of Object.entries(files))if(/\.(xml|rels|opf|xhtml)$/.test(name))readXML(strFromU8(data));writeFileSync(`.test-output/slides.${id==='pdf-to-pptx'?'pptx':'epub'}`,new Uint8Array(await r.blob.arrayBuffer()));});
test('create form fields',async()=>{const r=await run('form-creator'),pdf=await asPdf(r);assert.ok(pdf.getForm().getTextField('name'));});
test('poster printing',async()=>{assert.equal((await asPdf(await run('posterize-pdf'))).getPageCount(),16);});
test('scanner effect',async()=>{assert.equal((await asPdf(await run('scanner-effect'))).getPageCount(),4);});
test('extract text rows',async()=>{assert.match(await (await run('extract-tables')).blob.text(),/PAGE 1/);});
test('extract bitmap images',async()=>{const img=await inspectFile(new File([png],'photo.png',{type:'image/png'}),true),pdf=await run('jpg-to-pdf',{},[img]),item=await inspectFile(new File([await pdf.blob.arrayBuffer()],'images.pdf'));const result=await run('extract-images',{pages:'1'},[item]);assert.ok(Object.keys(unzipSync(new Uint8Array(await result.blob.arrayBuffer()))).some(x=>x.endsWith('.png')));});
for(const format of ['svg','fb2'])test(format+' input',async()=>{const value=format==='svg'?'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>':'<FictionBook><body>Sample BOOK</body></FictionBook>',t=tools.find(t=>t.input===format),item=await inspectFile(new File([value],'input.'+format),false,t);assert.ok((await asPdf(await run(t.id,{},[item]))).getPageCount());});
test('remove permissions',async()=>{const locked=await run('protect-pdf',{password:'correct',confirmPassword:'correct'}),item={...input,data:new Uint8Array(await locked.blob.arrayBuffer())};assert.equal((await asPdf(await run('remove-restrictions',{password:'correct'},[item]))).getPageCount(),4);});

