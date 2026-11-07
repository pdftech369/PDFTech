import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist';
import { zipSync } from 'fflate';
import { extraTools, inspectExtra, processExtra } from './extra-tools.js';
import { applySignatures } from './signature-placement.js';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.min.mjs', location.href.split('#')[0]).href;

export const tools = [
 {id:'compress-pdf',name:'Compress PDF',icon:'minimize-2',color:'#e94944',tint:'#fff0ef',category:'Optimize',popular:true,desc:'Make your PDFs smaller and easier to share.',intro:'Reduce file size with adjustable image quality.',action:'Compress PDF'},
 {id:'merge-pdf',name:'Merge PDF',icon:'files',color:'#8a58d6',tint:'#f3edff',category:'Organize',popular:true,desc:'Bring multiple PDFs together in one file.',intro:'Combine your PDFs in the order you choose.',action:'Merge PDFs',multiple:true},
 {id:'jpg-to-pdf',name:'JPG to PDF',icon:'image-plus',color:'#dca31e',tint:'#fff7df',category:'Convert',popular:true,desc:'Turn your JPG and PNG images into a PDF.',intro:'Turn images into a PDF. Adjust the order and page size.',action:'Convert to PDF',multiple:true,image:true},
 {id:'edit-pdf',name:'Add text to PDF',icon:'square-pen',color:'#3f7be3',tint:'#ecf3ff',category:'Edit & sign',desc:'Add a note, a name, or a little extra context.',intro:'Place new text on your PDF without changing the original content.',action:'Save PDF'},
 {id:'sign-pdf',name:'Sign PDF',icon:'signature',color:'#da65a0',tint:'#ffedf6',category:'Edit & sign',popular:true,desc:'Draw, type, or upload a signature and place it anywhere.',intro:'Create a signature, then place and resize it on any PDF page.',action:'Sign PDF'},
 {id:'pdf-to-jpg',name:'PDF to JPG',icon:'image',color:'#db9d1b',tint:'#fff6de',category:'Convert',desc:'Save PDF pages as high-quality JPG images.',intro:'Convert each selected page into an image. Multiple pages download as a ZIP.',action:'Convert to JPG'},
 {id:'split-pdf',name:'Split PDF',icon:'scissors',color:'#9971d4',tint:'#f3edff',category:'Organize',desc:'Keep just the pages you need in a new PDF.',intro:'Select pages to extract into a new PDF.',action:'Extract pages'},
 {id:'organize-pdf',name:'Organize PDF',icon:'layout-grid',color:'#8a58d6',tint:'#f3edff',category:'Organize',desc:'Reorder pages or remove the ones you don’t need.',intro:'Set the page order and leave out unwanted pages.',action:'Save PDF'},
 {id:'rotate-pdf',name:'Rotate PDF',icon:'rotate-cw',color:'#8a58d6',tint:'#f3edff',category:'Organize',desc:'Get your PDF pages facing the right way.',intro:'Rotate all pages or just the ones you select.',action:'Rotate PDF'},
 {id:'watermark-pdf',name:'Watermark PDF',icon:'stamp',color:'#4388c2',tint:'#edf6ff',category:'Edit & sign',desc:'Add your mark to every page of a document.',intro:'Add a subtle text watermark to your PDF pages.',action:'Add watermark'},
 {id:'number-pdf',name:'Page numbers',icon:'list-ordered',color:'#4b9c7b',tint:'#eaf7f0',category:'Edit & sign',desc:'Keep longer documents in perfect order.',intro:'Add page numbers to the bottom of your PDF pages.',action:'Add page numbers'},
 {id:'pdf-to-text',name:'PDF to Text',icon:'file-text',color:'#4b9c7b',tint:'#eaf7f0',category:'Convert',desc:'Pull selectable text out of a PDF document.',intro:'Extract selectable text into a plain text file.',action:'Extract text'},
 ...extraTools
];
export const size = bytes => bytes<1024?`${bytes} B`:bytes<1048576?`${(bytes/1024).toFixed(1)} KB`:`${(bytes/1048576).toFixed(1)} MB`;
export function parsePages(value,count,duplicates=false){
 const text=String(value??'').trim();if(!text)throw new Error('Enter at least one page number.');
 const selected=[];
 for(const piece of text.split(',')){
  const match=piece.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!match)throw new Error('Use page numbers or ranges, like 1, 3-5.');
  const start=Number(match[1]),end=Number(match[2]||match[1]);if(start<1||end>count||start>end)throw new Error(`Page numbers must be between 1 and ${count}, with ranges in ascending order.`);
  for(let n=start;n<=end;n++)selected.push(n-1);
  if(selected.length>500)throw new Error('Choose up to 500 pages at a time.');
 }
 return duplicates?selected:[...new Set(selected)];
}
export async function inspectFile(file,image,tool){
 if(tool?.extra&&tool.input!=='pdf'&&!(tool.input==='attachments'&&/\.pdf$/i.test(file.name)))return inspectExtra(file,tool);
 if(!file.size)throw new Error(`${file.name} is empty.`);
 if(file.size>50*1024*1024)throw new Error('Each file must be smaller than 50 MB.');
 const data=new Uint8Array(await file.arrayBuffer());
 if(image){
  const png=data[0]===137&&data[1]===80&&data[2]===78&&data[3]===71,jpg=data[0]===255&&data[1]===216;
  if(!png&&!jpg)throw new Error('Choose JPG or PNG images for this tool.');
  const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});if(bitmap.width*bitmap.height>40000000){bitmap.close();throw new Error('Images must be smaller than 40 megapixels.');}
  const dimensions={width:bitmap.width,height:bitmap.height};bitmap.close();return{file,data,...dimensions,count:1,image:true};
 }
 if(!new TextDecoder().decode(data.slice(0,1024)).includes('%PDF-'))throw new Error('Choose a valid PDF file for this tool.');
 let doc;
 try{doc=await PDFDocument.load(data);}catch(e){if(/encrypt|password/i.test(e.message))throw new Error('Password-protected PDFs are not supported. Save an unprotected copy and try again.');throw new Error(`${file.name} could not be opened. It may be damaged.`);}
 if(doc.getPageCount()>500)throw new Error('PDFs with up to 500 pages are supported.');
 return{file,data,count:doc.getPageCount(),image:false};
}
export async function loadRendered(data,{signal,timeoutMs=30000}={}){
 if(signal?.aborted)throw new Error('PDF preview canceled.');
 const task=pdfjs.getDocument({data:data.slice(),isEvalSupported:false,useSystemFonts:false,useWorkerFetch:true,standardFontDataUrl:new URL('./vendor/standard_fonts/',location.href.split('#')[0]).href});
 let timer,abort;
 try{return await new Promise((resolve,reject)=>{
  const stop=message=>{reject(new Error(message));try{task.destroy().catch(()=>{});}catch{}};
  timer=setTimeout(()=>stop('The PDF preview timed out. Make sure the local server is running, then retry.'),timeoutMs);
  abort=()=>stop('PDF preview canceled.');signal?.addEventListener('abort',abort,{once:true});
  task.promise.then(resolve,reject);
 });}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
export async function thumbnail(item,pageNumber=1){
 if(item.image){const bitmap=await createImageBitmap(item.file,{imageOrientation:'from-image'});const canvas=document.createElement('canvas');const scale=Math.min(160/bitmap.width,180/bitmap.height);canvas.width=Math.ceil(bitmap.width*scale);canvas.height=Math.ceil(bitmap.height*scale);const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();return canvas.toDataURL('image/jpeg',.7);}
 const doc=await loadRendered(item.data);try{const page=await doc.getPage(pageNumber);const original=page.getViewport({scale:1});const view=page.getViewport({scale:Math.min(160/original.width,180/original.height)});const canvas=document.createElement('canvas');canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);await page.render({canvasContext:canvas.getContext('2d'),viewport:view,background:'white'}).promise;return canvas.toDataURL('image/jpeg',.7);}finally{await doc.destroy();}
}
function safeText(text){if(!String(text).trim())throw new Error('Enter the text you want to add.');if(text.length>200)throw new Error('Use 200 characters or fewer.');if(/[^\x20-\x7E\u00A0-\u00FF]/.test(text))throw new Error('This tool currently supports Latin text. Please use standard Latin characters.');return text;}
function visualPlacement(page,x,y){
 const crop=page.getCropBox(),w=crop.width,h=crop.height;let rotation=((page.getRotation().angle%360)+360)%360;
 if(rotation===90)return{x:crop.x+w-y,y:crop.y+x,rotate:degrees(90)};
 if(rotation===180)return{x:crop.x+w-x,y:crop.y+h-y,rotate:degrees(180)};
 if(rotation===270)return{x:crop.x+y,y:crop.y+h-x,rotate:degrees(270)};
 return{x:crop.x+x,y:crop.y+y,rotate:degrees(0)};
}
function visualSize(page){const c=page.getCropBox();return page.getRotation().angle%180?{width:c.height,height:c.width}:{width:c.width,height:c.height};}
function position(page,objectWidth,objectHeight,where){const{width,height}=visualSize(page);const margin=32;return visualPlacement(page,where.includes('left')?margin:where.includes('right')?width-objectWidth-margin:(width-objectWidth)/2,where.includes('top')?height-objectHeight-margin:where==='center'?(height-objectHeight)/2:margin);}
export async function processTool(tool,items,options,progress){
 if(!items.length)throw new Error('Choose a file first.');
 if(tool.extra)return processExtra(tool,items,options,progress,{parsePages,loadRendered});
 const first=items[0],base=first.file.name.replace(/\.[^.]+$/,'').replace(/[^\w .-]/g,'_');
 const pdf=await PDFDocument.create();let data,type='application/pdf',name=`${base}-${tool.id.replace('-pdf','')}.pdf`,note='';
 if(tool.id==='merge-pdf'){
  if(items.length<2)throw new Error('Add at least two PDFs to merge.');
  if(items.reduce((sum,item)=>sum+item.count,0)>500)throw new Error('The merged PDF must contain no more than 500 pages.');
  for(let i=0;i<items.length;i++){const source=await PDFDocument.load(items[i].data);const pages=await pdf.copyPages(source,source.getPageIndices());pages.forEach(p=>pdf.addPage(p));progress((i+1)/items.length,'Combining your PDFs…');}data=await pdf.save();name='pdftech-merged.pdf';
 }else if(tool.image){
  for(let i=0;i<items.length;i++){
   const bmp=await createImageBitmap(items[i].file,{imageOrientation:'from-image'});const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bmp,0,0);bmp.close();const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.94));const img=await pdf.embedJpg(await blob.arrayBuffer());let width=595.28,height=841.89;
   if(options.pageSize==='letter'){width=612;height=792;}if(options.orientation==='landscape')[width,height]=[height,width];if(options.pageSize==='fit'){width=img.width*.75;height=img.height*.75;}
   const page=pdf.addPage([width,height]);const margin=options.margin==='none'?0:options.margin==='large'?40:20;const scale=Math.min((width-2*margin)/img.width,(height-2*margin)/img.height);page.drawImage(img,{x:(width-img.width*scale)/2,y:(height-img.height*scale)/2,width:img.width*scale,height:img.height*scale});progress((i+1)/items.length,'Building your PDF…');c.width=0;c.height=0;
  }data=await pdf.save();name='pdftech-images.pdf';
 }else if(['compress-pdf','pdf-to-jpg','pdf-to-text'].includes(tool.id)){
  const source=await loadRendered(first.data);try{
   let pages=options.pages?parsePages(options.pages,source.numPages):Array.from({length:source.numPages},(_,i)=>i);
   if(tool.id!=='pdf-to-text'&&pages.length>100)throw new Error('Process up to 100 pages at a time with this tool.');
   const files={},texts=[];
   for(let i=0;i<pages.length;i++){
    const page=await source.getPage(pages[i]+1);
    if(tool.id==='pdf-to-text'){const content=await page.getTextContent();let text='';for(const item of content.items){if(item.str!==undefined)text+=item.str+(item.hasEOL?'\n':' ');}texts.push(`--- Page ${pages[i]+1} ---\n\n${text.trim()}`);}
    else{
     const scale=tool.id==='pdf-to-jpg'?(options.resolution==='high'?2:1.25):(options.quality==='small'?.9:options.quality==='balanced'?1.2:1.6);
     const original=page.getViewport({scale:1});let view=page.getViewport({scale});if(view.width*view.height>16000000)view=page.getViewport({scale:Math.sqrt(16000000/(original.width*original.height))});
     const canvas=document.createElement('canvas');canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);await page.render({canvasContext:canvas.getContext('2d'),viewport:view,background:'white'}).promise;
     const quality=tool.id==='pdf-to-jpg'?.92:options.quality==='small'?.45:options.quality==='balanced'?.65:.85;const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',quality));const bytes=new Uint8Array(await blob.arrayBuffer());
     if(tool.id==='compress-pdf'){const img=await pdf.embedJpg(bytes);const out=pdf.addPage([original.width,original.height]);out.drawImage(img,{x:0,y:0,width:original.width,height:original.height});}
     else files[`${base}-page-${String(pages[i]+1).padStart(3,'0')}.jpg`]=bytes;
     canvas.width=0;canvas.height=0;
    }progress((i+1)/pages.length,tool.id==='compress-pdf'?'Optimizing your pages…':tool.id==='pdf-to-text'?'Extracting text…':'Converting your pages…');page.cleanup();
   }
   if(tool.id==='compress-pdf'){data=await pdf.save();if(data.length>=first.file.size){data=first.data;note='This file is already smaller than the image-based version. Your original PDF is ready to download.';}else note=`${Math.round((1-data.length/first.file.size)*100)}% smaller · ${size(first.file.size)} → ${size(data.length)}. Pages are now images.`;}
   else if(tool.id==='pdf-to-text'){if(!texts.some(x=>x.replace(/--- Page \d+ ---/,'').trim()))throw new Error('No selectable text was found. This PDF may contain scanned images; OCR is not included.');data=new TextEncoder().encode(texts.join('\n\n'));name=`${base}.txt`;type='text/plain;charset=utf-8';note='Text order and layout may differ from the original PDF.';}
   else if(pages.length===1){name=Object.keys(files)[0];data=files[name];type='image/jpeg';}else{data=zipSync(files,{level:0});name=`${base}-images.zip`;type='application/zip';note=`${pages.length} JPG images in one ZIP file.`;}
  }finally{await source.destroy();}
 }else if(tool.id==='sign-pdf'&&Array.isArray(options.signaturePlacements)){
  const source=await PDFDocument.load(first.data);await applySignatures(source,options.signaturePlacements);data=await source.save();note='Your visual signatures have been added. This is not a certificate-based digital signature.';
 }else{
  const source=await PDFDocument.load(first.data);const total=source.getPageCount();let pages=parsePages(options.pages||`1-${total}`,total);
  if(tool.id==='split-pdf'||tool.id==='organize-pdf'){pages=parsePages(options.pages,total,tool.id==='organize-pdf');const copied=await pdf.copyPages(source,pages);copied.forEach(p=>pdf.addPage(p));data=await pdf.save();note=`${pages.length} pages in your new PDF.`;}
  else{
   const font=await source.embedFont(StandardFonts.Helvetica);let signature;
   if(tool.id==='sign-pdf'){if(!options.signature)throw new Error('Draw your signature before continuing.');signature=await source.embedPng(options.signature);}
   if(tool.id==='edit-pdf'||tool.id==='watermark-pdf')safeText(options.text);
   for(let i=0;i<pages.length;i++){
    const page=source.getPage(pages[i]);const dims=visualSize(page);
    if(tool.id==='rotate-pdf')page.setRotation(degrees((page.getRotation().angle+Number(options.rotation))%360));
    if(tool.id==='edit-pdf'){const fontSize=Number(options.fontSize)||16;const textWidth=font.widthOfTextAtSize(options.text,fontSize);if(textWidth>dims.width-64)throw new Error('The text is too wide for this page. Try shorter text or a smaller font size.');page.drawText(options.text,{...position(page,textWidth,fontSize,options.position),size:fontSize,font,color:rgb(.12,.16,.23)});}
    if(tool.id==='watermark-pdf'){const fontSize=Math.min(48,(dims.width-64)/(font.widthOfTextAtSize(options.text,1)));page.drawText(options.text,{...position(page,font.widthOfTextAtSize(options.text,fontSize),fontSize,'center'),size:fontSize,font,color:rgb(.35,.4,.5),opacity:Number(options.opacity)||.2});}
    if(tool.id==='number-pdf'){const text=String(i+Number(options.start||1));page.drawText(text,{...position(page,font.widthOfTextAtSize(text,11),11,options.position||'bottom-center'),size:11,font,color:rgb(.35,.4,.46)});}
    if(tool.id==='sign-pdf'){const width=Math.min(Number(options.signatureWidth)||150,dims.width-64);const height=width*signature.height/signature.width;page.drawImage(signature,{...position(page,width,height,options.position),width,height});}
    progress((i+1)/pages.length,'Saving your changes…');
   }data=await source.save();if(tool.id==='sign-pdf')note='Your drawn signature has been added. This is not a certificate-based digital signature.';
  }
 }
 return{blob:new Blob([data],{type}),name,note};
}
