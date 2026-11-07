const { PDFDocument, StandardFonts, rgb, degrees } = window.PDFLib;
import * as pdfjs from './vendor/pdf.mjs';
// ZIP store mode keeps already-compressed JPG bytes unchanged.
function zipSync(files){
 const encoder=new TextEncoder(),chunks=[],directory=[];let offset=0;
 const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
 for(const [filename,data] of Object.entries(files)){
  const name=encoder.encode(filename);let crc=0xffffffff;for(const byte of data)crc=crcTable[(crc^byte)&255]^(crc>>>8);crc=(crc^0xffffffff)>>>0;
  const header=new Uint8Array(30+name.length),h=new DataView(header.buffer);h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);header.set(name,30);
  const central=new Uint8Array(46+name.length),c=new DataView(central.buffer);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);central.set(name,46);
  chunks.push(header,data);directory.push(central);offset+=header.length+data.length;
 }
 const centralSize=directory.reduce((sum,c)=>sum+c.length,0),end=new Uint8Array(22),view=new DataView(end.buffer);view.setUint32(0,0x06054b50,true);view.setUint16(8,directory.length,true);view.setUint16(10,directory.length,true);view.setUint32(12,centralSize,true);view.setUint32(16,offset,true);
 const result=new Uint8Array(offset+centralSize+22);let position=0;for(const chunk of [...chunks,...directory,end]){result.set(chunk,position);position+=chunk.length;}return result;
}

pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.min.mjs', location.href.split('#')[0]).href;

const tools = [
 {id:'compress-pdf',name:'Compress PDF',icon:'minimize-2',color:'#e94944',tint:'#fff0ef',category:'Optimize',popular:true,desc:'Make your PDFs smaller and easier to share.',intro:'Reduce file size with adjustable image quality.',action:'Compress PDF'},
 {id:'merge-pdf',name:'Merge PDF',icon:'files',color:'#8a58d6',tint:'#f3edff',category:'Organize',popular:true,desc:'Bring multiple PDFs together in one file.',intro:'Combine your PDFs in the order you choose.',action:'Merge PDFs',multiple:true},
 {id:'jpg-to-pdf',name:'JPG to PDF',icon:'image-plus',color:'#dca31e',tint:'#fff7df',category:'Convert',popular:true,desc:'Turn your JPG and PNG images into a PDF.',intro:'Turn images into a PDF. Adjust the order and page size.',action:'Convert to PDF',multiple:true,image:true},
 {id:'edit-pdf',name:'Add text to PDF',icon:'square-pen',color:'#3f7be3',tint:'#ecf3ff',category:'Edit & sign',desc:'Add a note, a name, or a little extra context.',intro:'Place new text on your PDF without changing the original content.',action:'Save PDF'},
 {id:'sign-pdf',name:'Sign PDF',icon:'signature',color:'#da65a0',tint:'#ffedf6',category:'Edit & sign',popular:true,desc:'Draw your signature and add it to a PDF.',intro:'Draw a signature and choose where to place it.',action:'Sign PDF'},
 {id:'pdf-to-jpg',name:'PDF to JPG',icon:'image',color:'#db9d1b',tint:'#fff6de',category:'Convert',desc:'Save PDF pages as high-quality JPG images.',intro:'Convert each selected page into an image. Multiple pages download as a ZIP.',action:'Convert to JPG'},
 {id:'split-pdf',name:'Split PDF',icon:'scissors',color:'#9971d4',tint:'#f3edff',category:'Organize',desc:'Keep just the pages you need in a new PDF.',intro:'Select pages to extract into a new PDF.',action:'Extract pages'},
 {id:'organize-pdf',name:'Organize PDF',icon:'layout-grid',color:'#8a58d6',tint:'#f3edff',category:'Organize',desc:'Reorder pages or remove the ones you don’t need.',intro:'Set the page order and leave out unwanted pages.',action:'Save PDF'},
 {id:'rotate-pdf',name:'Rotate PDF',icon:'rotate-cw',color:'#8a58d6',tint:'#f3edff',category:'Organize',desc:'Get your PDF pages facing the right way.',intro:'Rotate all pages or just the ones you select.',action:'Rotate PDF'},
 {id:'watermark-pdf',name:'Watermark PDF',icon:'stamp',color:'#4388c2',tint:'#edf6ff',category:'Edit & sign',desc:'Add your mark to every page of a document.',intro:'Add a subtle text watermark to your PDF pages.',action:'Add watermark'},
 {id:'number-pdf',name:'Page numbers',icon:'list-ordered',color:'#4b9c7b',tint:'#eaf7f0',category:'Edit & sign',desc:'Keep longer documents in perfect order.',intro:'Add page numbers to the bottom of your PDF pages.',action:'Add page numbers'},
 {id:'pdf-to-text',name:'PDF to Text',icon:'file-text',color:'#4b9c7b',tint:'#eaf7f0',category:'Convert',desc:'Pull selectable text out of a PDF document.',intro:'Extract selectable text into a plain text file.',action:'Extract text'}
];
const size = bytes => bytes<1024?`${bytes} B`:bytes<1048576?`${(bytes/1024).toFixed(1)} KB`:`${(bytes/1048576).toFixed(1)} MB`;
function parsePages(value,count,duplicates=false){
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
async function inspectFile(file,image){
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
async function loadRendered(data){return pdfjs.getDocument({data:data.slice(),isEvalSupported:false}).promise;}
async function thumbnail(item,pageNumber=1){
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
async function processTool(tool,items,options,progress){
 if(!items.length)throw new Error('Choose a file first.');
 const first=items[0],base=first.file.name.replace(/\.[^.]+$/,'').replace(/[^\w .-]/g,'_');
 const pdf=await PDFDocument.create();let data,type='application/pdf',name=`${base}-${tool.id.replace('-pdf','')}.pdf`,note='';
 if(tool.id==='merge-pdf'){
  if(items.length<2)throw new Error('Add at least two PDFs to merge.');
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

const { createIcons, icons } = window.lucide;


const main=document.getElementById('main');
const state={tool:null,files:[],phase:'choose',error:'',options:{},progress:0,message:'',result:null};
let generation=0,hasSignature=false,toastTimer;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=name=>`<i data-lucide="${name}"></i>`;
const style=t=>`--color:${t.color};--tint:${t.tint}`;
function refreshIcons(){createIcons({icons,attrs:{'aria-hidden':'true','stroke-width':1.8}});}
function toast(text){const el=document.getElementById('toast');el.textContent=text;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3500);}
document.getElementById('tools-menu').innerHTML=tools.map(t=>`<a href="#tool=${t.id}" style="color:${t.color}">${icon(t.icon)}<span style="color:var(--ink)">${t.name}</span></a>`).join('');
function setMenuOpen(open){
 const menu=document.getElementById('tools-menu');
 menu.hidden=!open;
 menu.classList.toggle('mobile-open',open);
 document.getElementById('tools-menu-button').setAttribute('aria-expanded',String(open));
 const mobile=document.getElementById('mobile-menu');
 mobile.setAttribute('aria-expanded',String(open));
 mobile.setAttribute('aria-label',open?'Close tool menu':'Open tool menu');
}
function closeMenu(){setMenuOpen(false);}
for(const id of ['tools-menu-button','mobile-menu'])document.getElementById(id).onclick=()=>setMenuOpen(document.getElementById('tools-menu').hidden);
document.getElementById('tools-menu').addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
document.addEventListener('click',e=>{if(!e.target.closest('.nav-menu')&&!e.target.closest('#mobile-menu')&&!e.target.closest('#tools-menu'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});

function homepage(){
 main.innerHTML=`<section class="hero"><div class="eyebrow"><span></span>Less paperwork. More possibility.</div><h1>Big ideas. <span>Small PDFs.</span></h1><p>All the PDF tools you need to make work flow.<br>Convert, organize, edit, and sign. Simple as that.</p><div class="hero-checks"><span>${icon('check')} Free to use</span><span>${icon('check')} No sign-up needed</span><span>${icon('check')} Files stay on your device</span></div></section>
 <section class="container tool-section" id="all-tools"><div class="section-heading"><div><h2>Your everyday PDF toolkit</h2><p>Pick a tool. Get it done. Get on with your day.</p></div><label class="search">${icon('search')}<input id="tool-search" type="search" placeholder="Find a PDF tool…" aria-label="Search PDF tools"></label></div><div class="filters" role="group" aria-label="Tool categories">${['All tools','Organize','Convert','Edit & sign','Optimize'].map((name,i)=>`<button class="filter ${i===0?'active':''}" data-category="${name}" aria-pressed="${i===0}">${name}</button>`).join('')}</div><div class="tool-grid" id="tool-grid"></div><p class="tool-footnote">${icon('shield-check')} Your documents are processed locally. No uploads, no waiting in line.</p></section>
 <section class="how" id="how-it-works"><div class="container"><div class="center-heading"><h2>From to-do to done. In three steps.</h2><p>A smoother way to work with your documents.</p></div><div class="steps"><div class="step"><h3><span class="step-number">01</span> Choose your tool</h3><p>Find the right tool for the task,<br>from a quick conversion to a final signature.</p></div><div class="step"><h3><span class="step-number">02</span> Make it yours</h3><p>Drop in your files, preview your pages,<br>and adjust a few simple settings.</p></div><div class="step"><h3><span class="step-number">03</span> Download. And done.</h3><p>Save your finished file to your device.<br>Ready for whatever comes next.</p></div></div></div></section>
 <section class="container privacy-section" id="privacy"><div class="privacy-panel"><div class="privacy-copy"><div class="eyebrow">Your documents, your control</div><h2>Your files are your business.</h2><p>Contracts, invoices, or that very important first draft. Your documents stay in your browser, so you can get to work without handing them over.</p></div><div class="privacy-facts"><span>${icon('hard-drive')} Processed on your device</span><span>${icon('user-round-check')} No account required</span><span>${icon('lock-keyhole')} No document storage</span></div></div></section>
 <section class="faq-section"><h2>A few things you might be wondering</h2><details><summary>Is PDFTech free to use?</summary><p>Yes. All 12 tools are free, with no account or subscription required. You can process files up to 50 MB each, with a maximum of 100 MB per task. PDFs can contain up to 500 pages; image conversion and compression support up to 100 pages per task.</p></details><details><summary>Where do my files go?</summary><p>They stay on your device. PDFTech processes document files in your browser and never sends them to a server. Your current files and results are cleared when you leave the tool or refresh the page.</p></details><details><summary>Can I use PDFTech on my phone?</summary><p>Yes. Open PDFTech in a modern browser on your phone, tablet, or computer. Larger documents can take longer on devices with less memory.</p></details><details><summary>Which files and PDF features are supported?</summary><p>Use standard, unprotected PDFs or JPG and PNG images. Text editing adds new text without changing existing content. Drawn signatures are visual signatures. PDF to Text extracts selectable text and does not include OCR. Compression converts pages to images, so searchable text, links, forms, and original digital signatures may be lost. Office document conversion is not included.</p></details></section>`;
 let category='All tools';const search=document.getElementById('tool-search');
 const update=()=>{const q=search.value.trim().toLowerCase();const found=tools.filter(t=>(category==='All tools'||t.category===category)&&`${t.name} ${t.desc}`.toLowerCase().includes(q));document.getElementById('tool-grid').innerHTML=found.length?found.map(t=>`<a class="tool-card" href="#tool=${t.id}" style="${style(t)}"><div class="tool-icon">${icon(t.icon)}</div><div><h3>${t.name}${t.popular?'<span class="popular">Popular</span>':''}</h3><p>${t.desc}</p></div></a>`).join(''):`<div class="empty-search"><strong>No tools found</strong><p>Try “merge,” “convert,” or choose another category.</p><button class="button secondary" id="reset-search">Show all tools</button></div>`;refreshIcons();document.getElementById('reset-search')?.addEventListener('click',()=>{search.value='';category='All tools';setCategory();update();});};
 const setCategory=()=>document.querySelectorAll('.filter').forEach(b=>{b.classList.toggle('active',b.dataset.category===category);b.setAttribute('aria-pressed',String(b.dataset.category===category));});
 document.querySelectorAll('.filter').forEach(b=>b.onclick=()=>{category=b.dataset.category;setCategory();update();});search.oninput=update;update();
}
function defaults(t,count){return{pages:t.id==='sign-pdf'?String(count):`1-${count}`,pageSize:'a4',orientation:'portrait',margin:'small',quality:'balanced',resolution:'standard',rotation:'90',text:t.id==='watermark-pdf'?'CONFIDENTIAL':'',position:t.id==='sign-pdf'?'bottom-right':t.id==='edit-pdf'?'top-left':'bottom-center',fontSize:'16',opacity:'0.2',start:'1',signatureWidth:'150'};}
function field(label,key,type='text',extra='',help=''){
 const value=state.options[key]??'';
 return `<div class="field"><label for="${key}">${label}</label><input id="${key}" name="${key}" type="${type}" value="${esc(value)}" ${extra}>${help?`<small>${help}</small>`:''}</div>`;
}
function select(label,key,values){return `<div class="field"><label for="${key}">${label}</label><select id="${key}" name="${key}">${values.map(([value,label])=>`<option value="${value}" ${state.options[key]===value?'selected':''}>${label}</option>`).join('')}</select></div>`;}
function settings(){
 const t=state.tool;let html='';const count=state.files[0]?.count||1;
 if(t.id==='jpg-to-pdf'){html=select('Page size','pageSize',[['a4','A4'],['letter','US Letter'],['fit','Fit to image']])+select('Orientation','orientation',[['portrait','Portrait'],['landscape','Landscape']])+select('Margins','margin',[['none','No margin'],['small','Small margin'],['large','Large margin']]);}
 else if(t.id==='merge-pdf')html='<p class="settings-note">Use the controls beside each file to change the order. Files merge from top to bottom.</p>';
 else if(t.id==='compress-pdf')html=select('Compression level','quality',[['small','Smallest file · lower quality'],['balanced','Balanced · recommended'],['clear','Clearer pages · larger file']])+'<p class="settings-note">This method turns pages into images. Selectable text, links, forms, annotations, and digital signatures may be lost. Keep your original file.</p>';
 else{
  html=field(t.id==='organize-pdf'?'Page order':'Pages','pages','text','autocomplete="off"',t.id==='organize-pdf'?`Enter a new order, like ${count>2?'3, 1-2':'2, 1'}. Leave out pages to remove them.`:`Use page numbers or ranges, like 1, 3-5. This file has ${count} page${count===1?'':'s'}.`);
  if(t.id==='rotate-pdf')html+=select('Rotate clockwise','rotation',[['90','90° · quarter turn'],['180','180° · upside down'],['270','270° · three-quarter turn']]);
  if(t.id==='pdf-to-jpg')html+=select('Image quality','resolution',[['standard','Standard · 90 dpi'],['high','High · 144 dpi']]);
  if(t.id==='edit-pdf'||t.id==='watermark-pdf')html+=field(t.id==='watermark-pdf'?'Watermark text':'Text to add','text','text','maxlength="200"','Standard Latin characters supported.');
  const positions=[['top-left','Top left'],['top-center','Top center'],['top-right','Top right'],['center','Center'],['bottom-left','Bottom left'],['bottom-center','Bottom center'],['bottom-right','Bottom right']];
  if(t.id==='edit-pdf'||t.id==='sign-pdf')html+=select('Placement','position',positions);
  if(t.id==='edit-pdf')html+=select('Text size','fontSize',[['12','12 pt'],['16','16 pt'],['20','20 pt'],['28','28 pt']])+'<p class="settings-note">Adds new text as an overlay. Existing text cannot be replaced or removed.</p>';
  if(t.id==='watermark-pdf')html+=select('Opacity','opacity',[['0.1','Light · 10%'],['0.2','Subtle · 20%'],['0.4','Strong · 40%']]);
  if(t.id==='number-pdf')html+=field('Starting number','start','number','min="1" max="9999"')+select('Placement','position',[['bottom-left','Bottom left'],['bottom-center','Bottom center'],['bottom-right','Bottom right']]);
  if(t.id==='pdf-to-text')html+='<p class="settings-note">Extracts selectable text only. Scanned documents need OCR, which is not included. Text order and layout may differ from the original.</p>';
  if(t.id==='sign-pdf')html+=select('Signature width','signatureWidth',[['100','Small · 100 pt'],['150','Medium · 150 pt'],['200','Large · 200 pt']])+`<div class="field full"><div class="signature-top"><label for="signature">Draw your signature</label><button type="button" id="clear-signature">Clear</button></div><canvas id="signature" class="signature-canvas" width="800" height="200" aria-label="Draw your signature using a mouse, finger, or stylus"></canvas><small>This adds a drawn signature. It does not provide certificate-based digital verification.</small></div>`;
 }
 return html;
}
function workspace(){
 const t=state.tool;const busy=state.phase==='processing'||state.phase==='loading';
 main.innerHTML=`<section class="workspace" style="${style(t)}"><div class="breadcrumbs"><a href="#all-tools">All tools</a>${icon('chevron-right')}<span>${t.name}</span></div><div class="tool-title"><div class="tool-icon">${icon(t.icon)}</div><h1>${t.name}</h1><p>${t.intro}</p></div><div class="workflow-steps"><span class="${state.phase==='choose'||state.phase==='loading'?'active':''}"><b>1</b> Choose files</span><span class="${state.phase==='configure'||state.phase==='processing'?'active':''}"><b>2</b> ${t.id==='merge-pdf'?'Arrange & merge':'Make it yours'}</span><span class="${state.phase==='done'?'active':''}"><b>3</b> Download</span></div><div id="error-container">${state.error?`<div class="error" role="alert">${esc(state.error)}</div>`:''}</div><div id="tool-content"></div><input type="file" id="file-input" ${t.multiple?'multiple':''} accept="${t.image?'image/jpeg,image/png,.jpg,.jpeg,.png':'application/pdf,.pdf'}" hidden><p class="local-note">${icon('lock-keyhole')} Your files stay on your device. Nothing is uploaded.</p><div class="tool-help"><div><h3>Choose your files</h3><p>${t.image?'JPG and PNG images':'Unprotected PDF files'}, up to 50 MB each. Maximum 100 MB per task.</p></div><div><h3>You’re in control</h3><p>Preview your pages and adjust the settings before saving your result.</p></div><div><h3>Ready when you are</h3><p>Download directly to your device. No account, subscription, or upload required.</p></div></div></section>`;
 const content=document.getElementById('tool-content');
 if(state.phase==='choose'){
  content.innerHTML=`<div class="dropzone" id="dropzone"><div class="dropzone-inner">${icon('cloud-upload').replace('<i ','<i class="drop-icon" ')}<button class="button" id="choose-files">${icon('plus')} Choose files</button><p>or drag and drop ${t.image?'images':'PDF files'} here</p><p class="file-note">${t.image?'JPG and PNG':'PDF'} · up to 50 MB per file</p></div></div>`;
  document.getElementById('choose-files').onclick=()=>document.getElementById('file-input').click();
  const drop=document.getElementById('dropzone');drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('dragging');});drop.addEventListener('dragleave',()=>drop.classList.remove('dragging'));drop.addEventListener('drop',e=>{e.preventDefault();addFiles(e.dataTransfer.files);});
 }else if(busy){
  content.innerHTML=`<div class="progress-panel" role="status" aria-live="polite"><span class="spinner"></span><strong id="progress-title">${state.phase==='loading'?'Opening your files…':esc(state.message||'Working on your PDF…')}</strong><div class="progress-track"><span id="progress-value" style="width:${Math.round(state.progress*100)}%"></span></div><p>You can keep this tab open. Your files are being processed on your device.</p></div>`;
 }else if(state.phase==='configure'){
  content.innerHTML=`<div class="workspace-area"><div class="workspace-toolbar"><strong>${state.files.length} file${state.files.length===1?'':'s'} selected</strong><button class="button secondary" id="add-files">${icon(t.multiple?'plus':'replace')} ${t.multiple?'Add files':'Replace file'}</button></div><div class="file-list">${state.files.map((f,i)=>`<div class="file-row"><i class="file-icon" data-lucide="${t.image?'file-image':'file-text'}"></i><div class="file-info"><strong>${esc(f.file.name)}</strong><span>${size(f.file.size)} · ${f.image?`${f.width} × ${f.height} px`:`${f.count} page${f.count===1?'':'s'}`}</span></div><div class="file-actions">${t.multiple?`<button class="icon-button" data-move="${i}" data-direction="-1" aria-label="Move ${esc(f.file.name)} up" ${i===0?'disabled':''}>${icon('chevron-up')}</button><button class="icon-button" data-move="${i}" data-direction="1" aria-label="Move ${esc(f.file.name)} down" ${i===state.files.length-1?'disabled':''}>${icon('chevron-down')}</button>`:''}<button class="icon-button" data-remove="${i}" aria-label="Remove ${esc(f.file.name)}">${icon('x')}</button></div></div>`).join('')}</div><div class="thumbnail-grid" id="thumbnail-grid" aria-label="Page previews"></div><p class="thumb-note" id="thumb-note">Loading page previews…</p><form class="settings" id="settings">${settings()}</form><div class="process-bar"><p>${t.multiple?'Files are processed in the order shown.':'Your original file stays unchanged.'}</p><button class="button primary" id="process">${t.action}</button></div></div>`;
  document.getElementById('add-files').onclick=()=>document.getElementById('file-input').click();
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{state.files.splice(Number(b.dataset.remove),1);if(!state.files.length){state.phase='choose';state.options={};hasSignature=false;}else if(!t.multiple)state.options=defaults(t,state.files[0].count);state.error='';workspace();});
  document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.move),j=i+Number(b.dataset.direction);[state.files[i],state.files[j]]=[state.files[j],state.files[i]];workspace();});
  document.getElementById('settings').addEventListener('submit',e=>e.preventDefault());
  document.querySelectorAll('.settings input,.settings select').forEach(el=>el.addEventListener('input',()=>{state.options[el.name]=el.value;if(el.name==='pages')refreshSelectedThumbs();}));
  document.getElementById('process').onclick=()=>run();
  if(t.id==='sign-pdf')setupSignature();
  renderThumbnails(generation);
 }else if(state.phase==='done'){
  content.innerHTML=`<div class="result">${icon('check').replace('<i ','<i class="success-icon" ')}<h2>Your file is ready.</h2><p>${esc(state.result.note||'One less thing on your to-do list.')}</p><div class="result-info"><span>${esc(state.result.name)}</span><span>·</span><span>${size(state.result.blob.size)}</span></div><a class="button primary" id="download" href="${state.result.url}" download="${esc(state.result.name)}">${icon('download')} Download ${state.result.name.endsWith('.zip')?'ZIP':state.result.name.endsWith('.jpg')?'JPG':state.result.name.endsWith('.txt')?'text file':'PDF'}</a><button class="button secondary" id="start-again">${icon('refresh-cw')} Start again</button></div>`;
  document.getElementById('download').onclick=()=>toast('Your download is ready. Check your downloads folder.');
  document.getElementById('start-again').onclick=()=>{URL.revokeObjectURL(state.result.url);state.result=null;state.files=[];state.options={};state.phase='choose';state.error='';hasSignature=false;workspace();};
 }
 document.getElementById('file-input').onchange=e=>addFiles(e.target.files);refreshIcons();
}
async function addFiles(list){
 const current=generation,t=state.tool;const incoming=[...list];if(!incoming.length)return;
 if(!t.multiple&&incoming.length>1){state.error='This tool accepts one PDF at a time.';workspace();return;}
 if(incoming.length+state.files.length>30){state.error='Choose up to 30 files per task.';workspace();return;}
 if(incoming.reduce((sum,f)=>sum+f.size,0)+(t.multiple?state.files.reduce((sum,f)=>sum+f.file.size,0):0)>100*1024*1024){state.error='The total file size must be below 100 MB.';workspace();return;}
 const prior=state.files.slice();state.phase='loading';state.error='';workspace();
 try{
  const loaded=[];for(const f of incoming)loaded.push(await inspectFile(f,t.image));if(current!==generation)return;
  state.files=t.multiple?[...prior,...loaded]:loaded;state.options=defaults(t,state.files[0].count);hasSignature=false;state.phase='configure';workspace();
 }catch(e){if(current!==generation)return;state.files=prior;state.phase=prior.length?'configure':'choose';state.error=e.message||'The file could not be opened.';workspace();}
}
async function renderThumbnails(token){
 const container=document.getElementById('thumbnail-grid'),note=document.getElementById('thumb-note');if(!container)return;
 const t=state.tool;const previewItems=t.multiple?state.files.slice(0,12).map(item=>({item,page:1})):Array.from({length:Math.min(12,state.files[0].count)},(_,i)=>({item:state.files[0],page:i+1}));
 const clickable=!t.multiple&&t.id!=='compress-pdf';
 for(let i=0;i<previewItems.length;i++){
  if(token!==generation||!container.isConnected)return;
  const {item,page}=previewItems[i];
  try{
   const src=await thumbnail(item,page);if(token!==generation||!container.isConnected)return;
   const element=document.createElement(clickable?'button':'div');element.className='page-thumb';if(clickable){element.type='button';element.dataset.page=String(page);element.setAttribute('aria-label',`Select page ${page}`);}element.innerHTML=`<img src="${src}" alt="${t.multiple?esc(item.file.name):`Preview of page ${page}`}" loading="lazy"><span>${t.multiple?`File ${i+1}`:`Page ${page}`}</span>`;
   if(clickable)element.onclick=()=>{let pages;try{pages=parsePages(state.options.pages,state.files[0].count).map(p=>p+1);}catch{pages=[];}if(pages.includes(page))pages=pages.filter(p=>p!==page);else pages.push(page);state.options.pages=pages.join(', ');document.getElementById('pages').value=state.options.pages;refreshSelectedThumbs();};
   container.append(element);refreshSelectedThumbs();
  }catch{note.textContent='Some page previews could not be displayed. You can still try processing the file.';return;}
 }
 if(!container.isConnected)return;note.textContent=clickable?`Click a preview to select or deselect a page. ${state.files[0].count>12?'Showing the first 12 pages; use the Pages field to include others.':''}`:t.multiple?'Previewing the first page of each file.':`Showing ${previewItems.length} page preview${previewItems.length===1?'':'s'}. ${state.files[0].count>12?'All pages will be processed.':''}`;
}
function refreshSelectedThumbs(){let pages=[];try{pages=parsePages(state.options.pages,state.files[0]?.count||1).map(p=>p+1);}catch{}document.querySelectorAll('[data-page]').forEach(b=>{const selected=pages.includes(Number(b.dataset.page));b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});}
function setupSignature(){
 const canvas=document.getElementById('signature'),ctx=canvas.getContext('2d');let drawing=false,moved=false;ctx.strokeStyle='#172844';ctx.lineWidth=3.5;ctx.lineCap='round';ctx.lineJoin='round';
 if(state.options.signature){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0,canvas.width,canvas.height);img.src=state.options.signature;}
 const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};};
 canvas.onpointerdown=e=>{e.preventDefault();drawing=true;moved=false;canvas.setPointerCapture(e.pointerId);const p=point(e);ctx.beginPath();ctx.moveTo(p.x,p.y);};
 canvas.onpointermove=e=>{if(!drawing)return;const p=point(e);ctx.lineTo(p.x,p.y);ctx.stroke();moved=true;};
 const end=()=>{if(drawing&&moved){hasSignature=true;state.options.signature=canvas.toDataURL('image/png');}drawing=false;};canvas.onpointerup=end;canvas.onpointercancel=end;
 document.getElementById('clear-signature').onclick=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);state.options.signature=null;hasSignature=false;};
}
async function run(){
 if(state.phase!=='configure')throw new Error('Choose files and adjust your settings first.');
 const token=generation,t=state.tool;
 try{
  if(t.id==='sign-pdf'&&!hasSignature)throw new Error('Draw your signature before continuing.');
  if(t.id==='number-pdf'&&(!Number.isInteger(Number(state.options.start))||Number(state.options.start)<1||Number(state.options.start)>9999))throw new Error('Starting number must be an integer from 1 to 9999.');
  if(!t.multiple&&t.id!=='compress-pdf')parsePages(state.options.pages,state.files[0].count);
  state.error='';state.phase='processing';state.progress=0;workspace();await new Promise(r=>requestAnimationFrame(r));
  const result=await processTool(t,state.files,state.options,(value,message)=>{if(token!==generation)return;state.progress=value;state.message=message;const title=document.getElementById('progress-title'),bar=document.getElementById('progress-value');if(title)title.textContent=message;if(bar)bar.style.width=`${Math.round(value*100)}%`;});
  if(token!==generation)return{status:'cancelled'};state.result={...result,url:URL.createObjectURL(result.blob)};state.phase='done';workspace();return{status:'complete',filename:result.name,bytes:result.blob.size,downloadUrl:state.result.url};
 }catch(e){if(token!==generation)return{status:'cancelled'};state.phase='configure';state.error=e.message||'Something went wrong. Try a smaller or different file.';workspace();return{status:'error',message:state.error};}
}
const homeSeo={"title":"PDFTech — Free PDF Tools: Merge, Compress, Convert & Sign","description":"Free PDF tools to merge, split, compress, convert, rotate, watermark and sign PDFs. Process documents privately in your browser with PDFTech. No sign-up required.","keywords":"PDFTech, PDF Tech, free PDF tools, merge PDF, split PDF, compress PDF, JPG to PDF, PDF to JPG, add text to PDF, sign PDF, organize PDF, rotate PDF, watermark PDF, PDF page numbers, PDF to text"};
const toolKeywords={
 'compress-pdf':'compress PDF, reduce PDF size, PDF compressor',
 'merge-pdf':'merge PDF, combine PDF files, PDF merger',
 'jpg-to-pdf':'JPG to PDF, PNG to PDF, image to PDF converter',
 'edit-pdf':'add text to PDF, write on PDF, PDF text overlay',
 'sign-pdf':'sign PDF, draw PDF signature, add signature to PDF',
 'pdf-to-jpg':'PDF to JPG, PDF to image, convert PDF pages to JPG',
 'split-pdf':'split PDF, extract PDF pages, save selected PDF pages',
 'organize-pdf':'organize PDF, reorder PDF pages, remove PDF pages',
 'rotate-pdf':'rotate PDF, rotate PDF pages, change PDF orientation',
 'watermark-pdf':'watermark PDF, add text watermark to PDF',
 'number-pdf':'PDF page numbers, add page numbers to PDF, number PDF pages',
 'pdf-to-text':'PDF to text, extract selectable PDF text, PDF to TXT'
};
function updateSeo(tool){
 const title=tool?`${tool.name} Online Free — PDFTech`:homeSeo.title;
 const description=tool?`${tool.intro} Free with PDFTech, right in your browser. Your files stay on your device. No sign-up required.`:homeSeo.description;
 const keywords=tool?`PDFTech, PDF Tech, ${toolKeywords[tool.id]}`:homeSeo.keywords;
 document.title=title;
 for(const [attribute,key,content] of [['name','description',description],['name','keywords',keywords],['property','og:title',title],['property','og:description',description],['name','twitter:title',title],['name','twitter:description',description]]){
  document.head.querySelector(`meta[${attribute}="${key}"]`).setAttribute('content',content);
 }
}

function route(){
 const hash=location.hash,match=hash.match(/^#tool=([a-z-]+)$/),tool=match&&tools.find(t=>t.id===match[1]);
 if(tool){if(state.tool?.id===tool.id)return;generation++;if(state.result)URL.revokeObjectURL(state.result.url);Object.assign(state,{tool,files:[],phase:'choose',error:'',options:{},result:null,progress:0});hasSignature=false;closeMenu();workspace();updateSeo(tool);window.scrollTo({top:0});}
 else{if(state.tool||!main.querySelector('.hero')){generation++;if(state.result)URL.revokeObjectURL(state.result.url);Object.assign(state,{tool:null,files:[],phase:'choose',error:'',options:{},result:null});homepage();}updateSeo(null);closeMenu();if(hash&&document.getElementById(hash.slice(1)))requestAnimationFrame(()=>document.getElementById(hash.slice(1)).scrollIntoView());else window.scrollTo({top:0});}
}
window.addEventListener('hashchange',route);route();refreshIcons();

const context=document.modelContext;
if(context?.registerTool){
 const lifecycle=new AbortController();window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});
 const registrations=[
  {name:'list_pdf_tools',description:'List the available PDF tools and read the current visible workspace. File names are user-provided content.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,untrustedContentHint:true},execute:()=>({tools:tools.map(t=>({id:t.id,name:t.name})),workspace:{tool:state.tool?.id||null,status:state.phase,files:state.files.map(f=>({name:f.file.name,pages:f.count,bytes:f.file.size})),settings:{...state.options,signature:state.options.signature?'drawn':null},error:state.error}})},
  {name:'open_pdf_tool',description:'Open a PDF tool. This clears the current workspace; the visitor then chooses local files.',inputSchema:{type:'object',properties:{toolId:{type:'string',enum:tools.map(t=>t.id)}},required:['toolId'],additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{if(!input||!tools.some(t=>t.id===input.toolId))throw new Error('Unknown PDF tool.');if(state.phase==='processing'||state.phase==='loading')throw new Error('Wait until file processing finishes.');location.hash=`tool=${input.toolId}`;route();return{status:'opened',toolId:input.toolId};}},
  {name:'process_selected_pdf_files',description:'Process the files the visitor has selected, using the visible settings, and create a downloadable result. Requires a configured workspace.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:true},execute:input=>{if(input&&Object.keys(input).length)throw new Error('This tool takes no settings. Configure the visible workspace first.');return run();}}
 ];
 for(const tool of registrations)try{Promise.resolve(context.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}
}
