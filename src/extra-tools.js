// Independent implementations. No source from the reviewed repositories is included.
import { PDFDocument, PDFName, PDFString, PDFNumber, StandardFonts, rgb, degrees } from 'pdf-lib';
import { zipSync, unzipSync, strFromU8, strToU8 } from 'fflate';

const pageField = ['pages','Pages','text',''];
const number = (key,label,value,min,max) => [key,label,'number',String(value),min,max];
const text = (key,label,value='') => [key,label,'text',value];
const choice = (key,label,values) => [key,label,'select',values[0][0],values];
const paper = choice('paper','Paper size',[['a4','A4'],['letter','US Letter'],['a3','A3']]);
const rect = [number('x','Left (%)',10,0,99),number('y','Top (%)',10,0,99),number('width','Width (%)',80,1,100),number('height','Height (%)',80,1,100)];
function tool(id,name,category,desc,fields=[],input='pdf',multiple=false){
 return {id,name,category,desc,intro:desc,action:name,fields,input,multiple,extra:true,icon:category==='Convert'?'file-output':category==='Security'?'shield-check':'file-cog',color:'#4388c2',tint:'#edf6ff'};
}
export const extraTools = [
 tool('delete-pages','Delete pages','Organize','Remove selected pages while keeping the rest.',[pageField]),
 tool('reverse-pages','Reverse pages','Organize','Reverse the order of every page.'),
 tool('duplicate-pages','Duplicate pages','Organize','Append copies of the selected pages.',[pageField]),
 tool('add-blank-page','Add blank pages','Organize','Insert blank pages after a selected page.',[number('after','Insert after page (0 = beginning)',0,0,500),number('amount','Blank pages',1,1,100)]),
 tool('alternate-merge','Alternate merge','Organize','Interleave one page from each PDF in the order shown.',[],'pdf',true),
 tool('duplex-collate','Duplex collate','Organize','Combine front scans with reversed back scans.',[],'pdf',true),
 tool('overlay-pdf','Overlay PDFs','Edit & sign','Overlay the second PDF on the first. Page sizes may differ.',[number('opacity','Overlay opacity (%)',50,1,100)],'pdf',true),
 tool('n-up-pdf','Multiple pages per sheet','Organize','Arrange pages on sheets for printing.',[choice('perSheet','Pages per sheet',[['2','2'],['4','4'],['6','6'],['9','9'],['16','16']]),paper]),
 tool('pdf-booklet','Booklet','Organize','Arrange pages for double-sided booklet printing.',[paper]),
 tool('combine-single-page','Combine to one page','Organize','Stack selected pages into a single long page.',[pageField]),
 tool('divide-pages','Divide pages','Organize','Split each page into vertical or horizontal halves.',[choice('axis','Cut direction',[['vertical','Left and right halves'],['horizontal','Top and bottom halves']])]),
 tool('crop-pdf','Crop PDF','Edit & sign','Set a visible crop rectangle. Cropping does not remove hidden content.',[pageField,...rect]),
 tool('resize-pdf','Resize pages','Organize','Fit pages to a standard paper size.',[paper]),
 tool('rotate-custom','Custom rotation','Organize','Rotate page artwork on an expanded canvas.',[pageField,number('angle','Clockwise degrees',45,-360,360)]),
 tool('split-each-page','Split into separate pages','Organize','Download every page as a separate PDF in a ZIP.'),
 tool('split-by-size','Split by file size','Organize','Group pages into PDFs below your chosen size.',[number('maxMB','Maximum MB per part',5,0.1,50)]),
 tool('split-by-text','Split by text','Organize','Start a new PDF at each page containing your phrase.',[text('phrase','Phrase')]),
 tool('split-by-bookmarks','Split by bookmarks','Organize','Split at top-level document bookmarks.'),
 tool('pdf-to-zip','PDFs to ZIP','Convert','Bundle original PDFs in a ZIP archive.',[],'pdf',true),
 tool('page-dimensions','Page dimensions','Organize','Download page sizes and rotations as JSON.'),
 tool('view-metadata','View metadata','Organize','Download the document information as JSON.'),
 tool('edit-metadata','Edit metadata','Edit & sign','Set the title, author, subject and keywords.',[text('title','Title'),text('author','Author'),text('subject','Subject'),text('keywords','Keywords (comma separated)')]),
 tool('remove-metadata','Remove metadata','Security','Remove document information and the XMP metadata stream.'),
 tool('remove-annotations','Remove annotations','Edit & sign','Remove comments, links and form widgets. Form values will be lost.'),
 tool('flatten-pdf','Flatten forms','Edit & sign','Make filled form fields permanent page content.'),
 tool('form-filler','Fill PDF forms','Edit & sign','Fill named text, checkbox, dropdown and radio fields using JSON.',[['values','Field values (JSON)','textarea','{}']]),
 tool('form-fields','Inspect form fields','Organize','Download field names, types and current values as JSON.'),
 tool('form-creator','Create form fields','Edit & sign','Add text fields or checkboxes using JSON. Coordinates are PDF points from the bottom left.',[['fields','Fields (JSON)','textarea','[{"name":"name","type":"text","page":1,"x":30,"y":50,"width":180,"height":24}]']]),
 tool('header-footer','Header and footer','Edit & sign','Add text headers and footers. Use {page} and {total}.',[text('header','Header text'),text('footer','Footer text','Page {page} of {total}')]),
 tool('bates-numbering','Bates numbering','Edit & sign','Add padded document numbers with a prefix.',[text('prefix','Prefix','DOC-'),number('start','Starting number',1,0,999999999),number('digits','Minimum digits',6,1,12)]),
 tool('add-page-labels','Page labels','Organize','Set page labels for PDF viewers.',[text('prefix','Label prefix',''),number('start','Starting number',1,1,999999)]),
 tool('bookmark','Add bookmarks','Organize','Create top-level bookmarks from a JSON list of title and page.',[['bookmarks','Bookmarks (JSON)','textarea','[{"title":"Introduction","page":1}]']]),
 tool('table-of-contents','Table of contents','Organize','Add a contents page from top-level PDF bookmarks.'),
 tool('extract-attachments','Extract attachments','Convert','Download embedded files as a ZIP. Treat extracted files as untrusted.'),
 tool('add-attachments','Add attachments','Edit & sign','Choose a PDF first, then files to embed. Attachments are stored without execution.',[],'attachments',true),
 tool('remove-attachments','Remove attachments','Security','Remove embedded file entries and attachment annotations.'),
 tool('protect-pdf','Protect PDF','Security','Encrypt with AES-256 on your device.',[['password','Open password','password',''],['confirmPassword','Confirm password','password','']]),
 tool('unlock-pdf','Unlock PDF','Security','Remove encryption using the document password.',[['password','Document password','password','']],'encrypted'),
 tool('change-permissions','PDF permissions','Security','Encrypt and set printing and copying permissions. Viewer enforcement varies.',[['password','Owner password','password',''],choice('printing','Printing',[['full','Allow'],['none','Disallow']]),choice('copying','Copy text',[['y','Allow'],['n','Disallow']])]),
 tool('linearize-pdf','Optimize for web','Optimize','Linearize a PDF for faster progressive loading.'),
 tool('repair-pdf','Repair PDF','Optimize','Attempt to rebuild a damaged PDF structure. Some files cannot be recovered.',[],'raw-pdf'),
 tool('lossless-compress','Lossless compression','Optimize','Optimize PDF streams without rasterizing pages.'),
 tool('fingerprint-pdf','PDF fingerprint','Security','Compute the SHA-256 hash of the original file.'),
 tool('rasterize-pdf','Rasterize PDF','Optimize','Rebuild selected pages as images. Interactive content and text layers are removed.',[pageField]),
 tool('sanitize-pdf','Sanitize PDF','Security','Rebuild all visible pages as images in a new document. Removes text, forms, scripts, metadata and attachments.'),
 tool('redact-pdf','Redact a region','Security','Permanently remove a rectangle by rebuilding all pages as images. Text layers and attachments are discarded.',[pageField,...rect]),
 tool('pdf-to-greyscale','Grayscale PDF','Optimize','Rebuild pages as grayscale images.',[pageField]),
 tool('invert-colors','Invert colors','Edit & sign','Rebuild pages with inverted image colors.',[pageField]),
 tool('adjust-colors','Adjust colors','Edit & sign','Rebuild pages with adjusted brightness and contrast.',[pageField,number('brightness','Brightness (%)',100,20,200),number('contrast','Contrast (%)',100,20,200)]),
 tool('background-color','Page background','Edit & sign','Place a background behind existing artwork. Opaque page artwork may cover it.',[pageField,['color','Background color','color','#fff4db']]),
 tool('remove-blank-pages','Remove blank pages','Organize','Remove visually blank pages using a conservative pixel threshold.'),
 tool('pdf-to-png','PDF to PNG','Convert','Export selected pages as lossless PNG images.',[pageField]),
 tool('pdf-to-webp','PDF to WebP','Convert','Export selected pages as WebP images.',[pageField]),
 tool('pdf-to-bmp','PDF to BMP','Convert','Export selected pages as uncompressed BMP images.',[pageField]),
 tool('pdf-to-tiff','PDF to TIFF','Convert','Export selected pages as individual TIFF files in a ZIP.',[pageField]),
 tool('pdf-to-svg','PDF to SVG','Convert','Export SVG files containing raster page images, not editable vectors.',[pageField]),
 tool('pdf-to-cbz','PDF to comic archive','Convert','Export selected pages as PNG images in a CBZ archive.',[pageField]),
 tool('image-to-pdf','Images to PDF','Convert','Convert JPG, PNG, WebP, BMP or TIFF images to PDF.',[],'images',true),
 tool('scan-to-pdf','Scan to PDF','Convert','Capture document photos with your device camera and combine them into a PDF.',[],'images',true),
 tool('cbz-to-pdf','Comic archive to PDF','Convert','Convert JPG, PNG and WebP pages from a CBZ archive.',[],'cbz'),
 tool('txt-to-pdf','Text to PDF','Convert','Convert UTF-8 text to paginated PDF. Standard Latin text is supported.',[],'txt'),
 tool('markdown-to-pdf','Markdown to PDF','Convert','Convert Markdown source to a readable plain-text PDF. Markdown styling is not rendered.',[],'md'),
 tool('html-to-pdf','HTML to PDF','Convert','Convert local HTML to a text PDF. Scripts, remote resources and CSS are not executed.',[],'html'),
 tool('json-to-pdf','JSON to PDF','Convert','Format valid JSON as a paginated text PDF.',[],'json'),
 tool('xml-to-pdf','XML to PDF','Convert','Convert XML text content to PDF without executing resources.',[],'xml'),
 tool('csv-to-pdf','CSV to PDF','Convert','Convert CSV cells to a paginated text PDF.',[],'csv'),
 tool('epub-to-pdf','EPUB to PDF','Convert','Convert unencrypted EPUB chapter text to PDF. Layout and illustrations are not preserved.',[],'epub'),
 tool('pdf-to-markdown','PDF to Markdown','Convert','Export selectable text as Markdown with page headings.',[pageField]),
 tool('pdf-to-json','PDF to JSON','Convert','Export page text, dimensions and metadata as structured JSON.',[pageField]),
 tool('pdf-to-html','PDF to HTML','Convert','Export selectable text to a self-contained, escaped HTML document.',[pageField]),
 tool('pdf-to-word','PDF to Word','Convert','Export selectable text to an editable DOCX. Original page layout is not retained.',[pageField]),
 tool('pdf-to-csv','PDF to CSV','Convert','Export positioned text rows to CSV. Complex tables may need correction.',[pageField]),
 tool('pdf-to-excel','PDF to Excel','Convert','Export positioned text rows to an XLSX spreadsheet. Complex tables may need correction.',[pageField]),
 tool('pdf-to-epub','PDF to EPUB','Convert','Export selectable text to a reflowable EPUB. Original layout is not retained.',[pageField]),
 tool('pdf-to-pptx','PDF to PowerPoint','Convert','Create slides containing page images. Text within each image is not editable.',[pageField]),
 tool('extract-images','Extract images','Convert','Extract embedded bitmap images from selected pages.',[pageField]),
 tool('extract-tables','Extract text rows','Convert','Export selectable text rows to CSV; verify complex table columns.',[pageField]),
 tool('posterize-pdf','Poster printing','Organize','Tile each page across a grid of sheets.',[number('columns','Columns',2,1,10),number('rows','Rows',2,1,10),paper]),
 tool('scanner-effect','Scanner effect','Edit & sign','Create a high-contrast grayscale raster copy.',[pageField]),
 tool('remove-restrictions','Remove permissions','Security','Remove permissions using the owner password.',[['password','Owner password','password','']],'encrypted'),
 tool('svg-to-pdf','SVG to PDF','Convert','Rasterize a local SVG to PDF. Scripts and external resources are excluded.',[],'svg'),
 tool('fb2-to-pdf','FB2 to PDF','Convert','Convert FictionBook XML text to PDF. Images and layout are not retained.',[],'fb2'),
 tool('odg-to-pdf','OpenDocument drawing to PDF','Convert','Convert locally with the browser Office engine.',[],'odg'),
 tool('ocr-pdf','OCR PDF','Convert','Recognize English scans locally and export text or a searchable PDF.',[pageField,choice('output','Output',[['pdf','Searchable PDF'],['text','Plain text']])]),
 ...[['word','Word'],['excel','Excel'],['powerpoint','PowerPoint'],['odt','OpenDocument text'],['ods','OpenDocument spreadsheet'],['odp','OpenDocument presentation'],['rtf','RTF']].map(([id,name])=>tool(`${id}-to-pdf`,`${name} to PDF`,'Convert','Convert locally using the browser Office engine. First use loads a large module; complex documents may differ.',[],id))
];
export const acceptedInput = {
 images:'image/jpeg,image/png,image/webp,image/bmp,image/tiff,.tif,.tiff',
 attachments:'.pdf,*/*',encrypted:'.pdf', 'raw-pdf':'.pdf',cbz:'.cbz,.zip',txt:'.txt',md:'.md,.markdown',html:'.html,.htm',json:'.json',xml:'.xml',csv:'.csv',epub:'.epub',
 word:'.doc,.docx',excel:'.xls,.xlsx',powerpoint:'.ppt,.pptx',odt:'.odt',ods:'.ods',odp:'.odp',rtf:'.rtf',wps:'.wps',wpd:'.wpd',pub:'.pub',vsd:'.vsd,.vsdx',odg:'.odg',svg:'.svg',fb2:'.fb2'
};
export function checkNumber(value,min,max,label){const n=Number(value);if(!Number.isFinite(n)||n<min||n>max)throw new Error(`${label} must be between ${min} and ${max}.`);return n;}
const utf8=new TextDecoder('utf-8',{fatal:true});
const xmlEsc=s=>String(s).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
export function readXML(value){if(/<!DOCTYPE|<!ENTITY/i.test(value))throw new Error('XML document declarations and entities are not supported.');const doc=new DOMParser().parseFromString(value,'application/xml');if(doc.querySelector('parsererror'))throw new Error('The XML file is invalid.');return doc;}
export function openArchive(data){
 let bytes=0,entries=0;
 const out=unzipSync(data,{filter:file=>{bytes+=file.originalSize;entries++;if(bytes>100*1024*1024||entries>2000)throw new Error('Archive expands beyond the 100 MB / 2000 entry limit.');return true;}});
 return out;
}
export async function inspectExtra(file,t){
 if(!file.size||file.size>50*1024*1024)throw new Error('Choose a nonempty file smaller than 50 MB.');
 const extension=file.name.split('.').pop().toLowerCase();
 if(t.input!=='attachments'&&!acceptedInput[t.input]?.split(',').some(x=>x===`.${extension}`||x===file.type))throw new Error(`Choose a supported file: ${acceptedInput[t.input]}.`);
 const data=new Uint8Array(await file.arrayBuffer());
 if(['encrypted','raw-pdf'].includes(t.input)&&!strFromU8(data.slice(0,1024)).includes('%PDF-'))throw new Error('Choose a valid PDF file.');
 return{file,data,count:1,image:false,generic:true};
}
function pack(files,name,note=''){return {blob:new Blob([zipSync(files,{level:6})],{type:'application/zip'}),name,note};}
function output(data,name,type='application/pdf',note=''){return {blob:new Blob([data],{type}),name,note};}
const latin=s=>String(s).replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g,'?');
export async function textPdf(value){
 if(!value.trim())throw new Error('No readable text was found.');
 if(value.length>1000000)throw new Error('Text is limited to one million characters.');
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);let page,y;
 function newPage(){if(pdf.getPageCount()>=500)throw new Error('Output would exceed 500 pages.');page=pdf.addPage([595.28,841.89]);y=801;}
 newPage();
 for(const line of latin(value).replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n')){
  let part='';for(const char of line){if(font.widthOfTextAtSize(part+char,11)>510){if(y<40)newPage();page.drawText(part,{x:40,y,size:11,font});y-=15;part='';}part+=char;}
  if(y<40)newPage();if(part)page.drawText(part,{x:40,y,size:11,font});y-=15;
 }
 return pdf.save();
}
function json(value,label){try{return JSON.parse(value);}catch{throw new Error(`${label} must contain valid JSON.`);}}
async function bookmarkList(data,loadRendered){
 const doc=await loadRendered(data);try{const bookmarks=await doc.getOutline()||[],out=[];for(const b of bookmarks){let d=b.dest;if(typeof d==='string')d=await doc.getDestination(d);if(!Array.isArray(d)||!d.length)continue;const index=typeof d[0]==='number'?d[0]:await doc.getPageIndex(d[0]);out.push({title:b.title,page:index+1});}return out;}finally{await doc.destroy();}
}
function setBookmarks(pdf,items){
 if(!Array.isArray(items)||!items.length||items.length>500)throw new Error('Provide 1 to 500 bookmarks.');
 const root=pdf.context.obj({Type:'Outlines',Count:items.length}),rootRef=pdf.context.register(root);
 const nodes=items.map(b=>{const page=checkNumber(b.page,1,pdf.getPageCount(),'Bookmark page');if(!Number.isInteger(page)||!String(b.title||'').trim())throw new Error('Each bookmark needs a title and an integer page number.');return pdf.context.obj({Title:PDFString.of(latin(b.title)),Parent:rootRef,Dest:[pdf.getPage(page-1).ref,'Fit']});});
 const refs=nodes.map(n=>pdf.context.register(n));nodes.forEach((n,i)=>{if(i)n.set(PDFName.of('Prev'),refs[i-1]);if(i+1<nodes.length)n.set(PDFName.of('Next'),refs[i+1]);});root.set(PDFName.of('First'),refs[0]);root.set(PDFName.of('Last'),refs.at(-1));pdf.catalog.set(PDFName.of('Outlines'),rootRef);
}
function metadata(pdf){return{title:pdf.getTitle()||'',author:pdf.getAuthor()||'',subject:pdf.getSubject()||'',keywords:pdf.getKeywords()||'',creator:pdf.getCreator()||'',producer:pdf.getProducer()||'',created:pdf.getCreationDate()?.toISOString()||'',modified:pdf.getModificationDate()?.toISOString()||'',pages:pdf.getPageCount()};}
export async function processExtra(t,items,o,progress,{parsePages,loadRendered}){
 const first=items[0],base=first.file.name.replace(/\.[^.]+$/,'').replace(/[^\w .-]/g,'_')||'document',id=t.id;
 for(const [key,label,type,,min,max] of t.fields||[])if(type==='number')checkNumber(o[key],min,max,label);
 for(const [key,label,type,,values] of t.fields||[])if(type==='select'&&!values.some(([value])=>value===o[key]))throw new Error(`Choose a valid ${label.toLowerCase()}.`);
 if(t.fields?.some(f=>f[0]==='pages')&&!String(o.pages||'').trim())throw new Error('Enter the pages to process.');
 for(const key of ['after','amount','start','digits','columns','rows'])if(t.fields?.some(f=>f[0]===key)&&!Number.isInteger(Number(o[key])))throw new Error(`${key} must be a whole number.`);
 for(const key of ['password','confirmPassword'])if(o[key]&&(String(o[key]).includes('\0')||new TextEncoder().encode(o[key]).length>127))throw new Error('Passwords must contain at most 127 UTF-8 bytes and no null characters.');
 progress(0,'Processing on your device…');
 if(['protect-pdf','unlock-pdf','remove-restrictions','change-permissions','repair-pdf','linearize-pdf','lossless-compress'].includes(id)){
  const {runQpdf}=await import('./qpdf-engine.js');
  let flags=[];
  if(id==='protect-pdf'){if(!o.password||o.password!==o.confirmPassword)throw new Error('Enter a password and matching confirmation.');flags=['--encrypt',o.password,crypto.randomUUID(),'256','--'];}
  if(id==='change-permissions'){if(!o.password)throw new Error('Enter an owner password.');flags=['--encrypt','',o.password,'256',`--print=${o.printing}`,`--extract=${o.copying}`,'--'];}
  if(id==='unlock-pdf'||id==='remove-restrictions')flags=[`--password=${o.password||''}`,'--decrypt'];
  if(id==='linearize-pdf')flags=['--linearize'];
  if(id==='lossless-compress')flags=['--object-streams=generate','--stream-data=compress','--recompress-flate','--compression-level=9'];
  return output(await runQpdf(first.data,flags),`${base}-${id}.pdf`);
 }
 if(id==='fingerprint-pdf'){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',first.data)),b=>b.toString(16).padStart(2,'0')).join('');return output(`${hash}  ${first.file.name}\n`,`${base}.sha256`,'text/plain');}
 if(id==='pdf-to-zip'){const entries={};items.forEach((item,i)=>entries[`${i+1}-${item.file.name.replace(/[^\w .-]/g,'_')}`]=item.data);return pack(entries,'pdftech-documents.zip');}
 if(t.input&& !['pdf','encrypted','raw-pdf','attachments'].includes(t.input)){
  const {convertInput}=await import('./document-codecs.js');return convertInput(t,items,o,progress,{loadRendered,textPdf,output,openArchive,readXML});
 }
 if(id.startsWith('pdf-to-')||['rasterize-pdf','sanitize-pdf','redact-pdf','pdf-to-greyscale','invert-colors','adjust-colors','remove-blank-pages','scanner-effect','ocr-pdf','extract-images','extract-tables'].includes(id)){
  const {convertPdf}=await import('./document-codecs.js');return convertPdf(t,items,o,progress,{parsePages,loadRendered,output,pack,xmlEsc,latin});
 }
 const source=await PDFDocument.load(first.data),total=source.getPageCount();
 let selected=o.pages?parsePages(o.pages,total):source.getPageIndices();
 let pdf=source;
 if(['alternate-merge','duplex-collate','overlay-pdf'].includes(id)){
  if(items.length<2||(['duplex-collate','overlay-pdf'].includes(id)&&items.length!==2))throw new Error(id==='alternate-merge'?'Choose at least two PDFs.':'Choose exactly two PDFs.');
  const docs=await Promise.all(items.map(x=>PDFDocument.load(x.data)));
  if(id==='overlay-pdf'){for(let i=0;i<total;i++){const overlay=docs[1].getPage(Math.min(i,docs[1].getPageCount()-1));if(!overlay.node.Contents())continue;const e=await source.embedPage(overlay);source.getPage(i).drawPage(e,{opacity:Number(o.opacity)/100});}}
  else{pdf=await PDFDocument.create();if(id==='duplex-collate'&&docs[0].getPageCount()!==docs[1].getPageCount())throw new Error('Front and back scans must have the same page count.');for(let i=0;i<Math.max(...docs.map(d=>d.getPageCount()));i++)for(let j=0;j<docs.length;j++){const index=id==='duplex-collate'&&j===1?docs[j].getPageCount()-1-i:i;if(index<docs[j].getPageCount()){const [p]=await pdf.copyPages(docs[j],[index]);pdf.addPage(p);}}}
 }else if(['delete-pages','reverse-pages','duplicate-pages'].includes(id)){
  let indices=source.getPageIndices();if(id==='delete-pages')indices=indices.filter(i=>!selected.includes(i));if(id==='reverse-pages')indices.reverse();if(id==='duplicate-pages')indices.push(...selected);
  if(!indices.length||indices.length>500)throw new Error('The result must contain 1 to 500 pages.');pdf=await PDFDocument.create();(await pdf.copyPages(source,indices)).forEach(p=>pdf.addPage(p));
 }else if(id==='add-blank-page'){
  const after=Number(o.after),amount=Number(o.amount);if(!Number.isInteger(after)||!Number.isInteger(amount)||after>total||total+amount>500)throw new Error('Choose a valid insertion page and keep the output below 500 pages.');const dims=source.getPage(Math.max(0,after-1)).getSize();for(let i=0;i<amount;i++)source.insertPage(after,[dims.width,dims.height]);
 }else if(['split-each-page','split-by-size','split-by-text','split-by-bookmarks'].includes(id)){
  const groups=[],files={};let boundaries=[0];
  if(id==='split-each-page')boundaries=source.getPageIndices();
  if(id==='split-by-text'){if(!o.phrase?.trim())throw new Error('Enter a phrase.');const rendered=await loadRendered(first.data);try{for(let i=1;i<total;i++){const p=await rendered.getPage(i+1);if((await p.getTextContent()).items.map(x=>x.str||'').join(' ').toLowerCase().includes(o.phrase.toLowerCase()))boundaries.push(i);}}finally{await rendered.destroy();}}
  if(id==='split-by-bookmarks'){const b=await bookmarkList(first.data,loadRendered);if(!b.length)throw new Error('No top-level page bookmarks were found.');boundaries=[...new Set([0,...b.map(x=>x.page-1)])].sort((a,b)=>a-b);}
  if(id==='split-by-size'){
   const limit=Number(o.maxMB)*1024*1024;let group=[];
   for(let i=0;i<total;i++){const next=[...group,i],d=await PDFDocument.create();(await d.copyPages(source,next)).forEach(p=>d.addPage(p));const bytes=await d.save();if(bytes.length>limit){if(!group.length)throw new Error(`Page ${i+1} alone exceeds the size limit.`);groups.push(group);group=[i];const one=await PDFDocument.create();(await one.copyPages(source,group)).forEach(p=>one.addPage(p));if((await one.save()).length>limit)throw new Error(`Page ${i+1} alone exceeds the size limit.`);}else group=next;progress((i+1)/total,'Grouping pages…');}if(group.length)groups.push(group);
  }else for(let i=0;i<boundaries.length;i++)groups.push(Array.from({length:(boundaries[i+1]??total)-boundaries[i]},(_,j)=>boundaries[i]+j));
  for(let i=0;i<groups.length;i++){const d=await PDFDocument.create();(await d.copyPages(source,groups[i])).forEach(p=>d.addPage(p));files[`${base}-part-${i+1}.pdf`]=await d.save();}return pack(files,`${base}-split.zip`);
 }else if(['n-up-pdf','pdf-booklet','combine-single-page','divide-pages','resize-pdf','rotate-custom','posterize-pdf'].includes(id)){
  pdf=await PDFDocument.create();const sizes={a4:[595.28,841.89],letter:[612,792],a3:[841.89,1190.55]},sheet=sizes[o.paper]||sizes.a4;
  // Embedding normalizes page rotations and respects visible crop boxes.
  const normalized=await PDFDocument.create();for(const p of source.getPages()){const angle=((p.getRotation().angle%360)+360)%360,c=p.getCropBox();const swap=angle===90||angle===270;const out=normalized.addPage(swap?[c.height,c.width]:[c.width,c.height]);if(!p.node.Contents())p.drawRectangle({x:0,y:0,width:0,height:0,opacity:0});const embedded=await normalized.embedPage(p,{left:c.x,bottom:c.y,right:c.x+c.width,top:c.y+c.height});const pos=angle===90?{x:0,y:c.width,rotate:degrees(270)}:angle===180?{x:c.width,y:c.height,rotate:degrees(180)}:angle===270?{x:c.height,y:0,rotate:degrees(90)}:{x:0,y:0};out.drawPage(embedded,pos);}
  const embeds=await pdf.embedPages(normalized.getPages());
  if(id==='posterize-pdf'){const cols=Number(o.columns),rows=Number(o.rows);if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols*rows*total>500)throw new Error('Choose whole row/column counts and keep the output below 500 pages.');for(const e of embeds){const scale=Math.min(sheet[0]*cols/e.width,sheet[1]*rows/e.height);for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)pdf.addPage(sheet).drawPage(e,{x:-col*sheet[0],y:-(rows-row-1)*sheet[1],width:e.width*scale,height:e.height*scale});}}
  if(id==='divide-pages'){for(const e of embeds){const vertical=o.axis==='vertical',w=vertical?e.width/2:e.width,h=vertical?e.height:e.height/2;for(let half=0;half<2;half++){const p=pdf.addPage([w,h]);p.drawPage(e,{x:vertical?-half*w:0,y:vertical?0:-(1-half)*h});}}}
  if(id==='combine-single-page'){const width=Math.max(...selected.map(i=>embeds[i].width)),height=selected.reduce((s,i)=>s+embeds[i].height,0);if(height>14400)throw new Error('Combined height exceeds the PDF page limit. Use fewer pages.');const p=pdf.addPage([width,height]);let y=height;for(const i of selected){y-=embeds[i].height;p.drawPage(embeds[i],{x:0,y});}}
  if(id==='resize-pdf')for(const e of embeds){const p=pdf.addPage(sheet),scale=Math.min(sheet[0]/e.width,sheet[1]/e.height);p.drawPage(e,{x:(sheet[0]-e.width*scale)/2,y:(sheet[1]-e.height*scale)/2,width:e.width*scale,height:e.height*scale});}
  if(id==='rotate-custom')for(let i=0;i<embeds.length;i++){const e=embeds[i],a=selected.includes(i)?-Number(o.angle)*Math.PI/180:0,c=Math.cos(a),s=Math.sin(a),w=Math.abs(e.width*c)+Math.abs(e.height*s),h=Math.abs(e.width*s)+Math.abs(e.height*c),xs=[0,e.width*c,-e.height*s,e.width*c-e.height*s],ys=[0,e.width*s,e.height*c,e.width*s+e.height*c];pdf.addPage([w,h]).drawPage(e,{x:-Math.min(...xs),y:-Math.min(...ys),rotate:degrees(a*180/Math.PI)});}
  if(id==='n-up-pdf'||id==='pdf-booklet'){
   let order=source.getPageIndices(),per=Number(o.perSheet)||2;const [w,h]=[sheet[1],sheet[0]];
   if(id==='pdf-booklet'){per=2;const n=Math.ceil(total/4)*4;order=[];for(let i=0;i<n/4;i++)order.push(n-1-2*i,2*i,2*i+1,n-2-2*i);}
   const cols=per===2?2:Math.ceil(Math.sqrt(per)),rows=Math.ceil(per/cols),cw=w/cols,ch=h/rows;
   for(let n=0;n<order.length;n+=per){const p=pdf.addPage([w,h]);for(let k=0;k<per&&n+k<order.length;k++){const e=embeds[order[n+k]];if(!e)continue;const scale=Math.min((cw-16)/e.width,(ch-16)/e.height);p.drawPage(e,{x:(k%cols)*cw+(cw-e.width*scale)/2,y:h-(Math.floor(k/cols)+1)*ch+(ch-e.height*scale)/2,width:e.width*scale,height:e.height*scale});}}
  }
 }else if(id==='crop-pdf'){
  for(const i of selected){const p=source.getPage(i),c=p.getCropBox(),x=Number(o.x)/100,y=Number(o.y)/100,w=Number(o.width)/100,h=Number(o.height)/100;if(x+w>1||y+h>1)throw new Error('The crop rectangle must stay inside the page.');if(p.getRotation().angle%360!==0)throw new Error('Crop currently requires unrotated pages. Rotate the PDF to 0 degrees first.');p.setCropBox(c.x+c.width*x,c.y+c.height*(1-y-h),c.width*w,c.height*h);}
 }else if(id==='page-dimensions')return output(JSON.stringify(source.getPages().map((p,i)=>({page:i+1,...p.getSize(),rotation:p.getRotation().angle})),null,2),`${base}-pages.json`,'application/json');
 else if(id==='view-metadata')return output(JSON.stringify(metadata(source),null,2),`${base}-metadata.json`,'application/json');
 else if(id==='edit-metadata'){source.setTitle(o.title||'');source.setAuthor(o.author||'');source.setSubject(o.subject||'');source.setKeywords((o.keywords||'').split(',').map(x=>x.trim()).filter(Boolean));}
 else if(id==='remove-metadata'){source.context.trailerInfo.Info=undefined;source.catalog.delete(PDFName.of('Metadata'));const {runQpdf}=await import('./qpdf-engine.js');return output(await runQpdf(await source.save({updateFieldAppearances:false}),['--object-streams=generate']),`${base}-${id}.pdf`);}
 else if(id==='remove-annotations'){for(const p of source.getPages())p.node.delete(PDFName.of('Annots'));source.catalog.delete(PDFName.of('AcroForm'));}
 else if(id==='flatten-pdf')source.getForm().flatten();
 else if(id==='form-creator'){const fields=json(o.fields,'Fields');if(!Array.isArray(fields)||!fields.length||fields.length>100)throw new Error('Provide 1 to 100 fields.');const form=source.getForm();for(const f of fields){if(!f.name||typeof f.name!=='string'||!['text','checkbox'].includes(f.type))throw new Error('Each field needs a name and type text or checkbox.');const page=Number(f.page);if(!Number.isInteger(page)||page<1||page>total)throw new Error('Invalid field page.');const p=source.getPage(page-1),d=p.getSize(),x=checkNumber(f.x,0,d.width,'Field x'),y=checkNumber(f.y,0,d.height,'Field y'),width=checkNumber(f.width,1,d.width,'Field width'),height=checkNumber(f.height,1,d.height,'Field height');if(x+width>d.width||y+height>d.height)throw new Error('Field must fit inside the page.');const field=f.type==='text'?form.createTextField(f.name):form.createCheckBox(f.name);field.addToPage(p,{x,y,width,height});}}
 else if(id==='form-fields'){const values=source.getForm().getFields().map(f=>({name:f.getName(),type:f.constructor.name,value:f.getText?.()??f.isChecked?.()??f.getSelected?.()??null}));return output(JSON.stringify(values,null,2),`${base}-fields.json`,'application/json');}
 else if(id==='form-filler'){
  const values=json(o.values,'Field values');if(!values||Array.isArray(values)||typeof values!=='object')throw new Error('Field values must be a JSON object.');const form=source.getForm();for(const [name,value] of Object.entries(values)){const f=form.getField(name);if(f.setText&&typeof value==='string')f.setText(value);else if(f.check&&typeof value==='boolean')value?f.check():f.uncheck();else if(f.select&&(typeof value==='string'||Array.isArray(value)))f.select(value);else throw new Error(`Unsupported value or field type: ${name}`);}
 }else if(['header-footer','bates-numbering'].includes(id)){
  const font=await source.embedFont(StandardFonts.Helvetica);if(id==='header-footer'&&!o.header&&!o.footer)throw new Error('Enter a header or footer.');for(let i=0;i<total;i++){const p=source.getPage(i),{width,height}=p.getSize();for(const [text,y] of id==='bates-numbering'?[[`${o.prefix||''}${String(Number(o.start)+i).padStart(Number(o.digits),'0')}`,24]]:[[o.header,height-24],[o.footer,24]]){const value=latin(text||'').replaceAll('{page}',String(i+1)).replaceAll('{total}',String(total));if(font.widthOfTextAtSize(value,10)>width-48)throw new Error('The text is too wide for the page.');p.drawText(value,{x:24,y,size:10,font});}}
 }else if(id==='add-page-labels'){source.catalog.set(PDFName.of('PageLabels'),source.context.obj({Nums:[0,{S:'D',P:PDFString.of(latin(o.prefix||'')),St:PDFNumber.of(Number(o.start))}]}));}
 else if(id==='bookmark')setBookmarks(source,json(o.bookmarks,'Bookmarks'));
 else if(id==='table-of-contents'){
  const bookmarks=await bookmarkList(first.data,loadRendered);if(!bookmarks.length)throw new Error('No top-level page bookmarks were found.');pdf=await PDFDocument.create();const index=await PDFDocument.load(await textPdf('Contents\n\n'+bookmarks.map(b=>`${b.title} .... ${b.page}`).join('\n')));(await pdf.copyPages(index,index.getPageIndices())).forEach(p=>pdf.addPage(p));(await pdf.copyPages(source,source.getPageIndices())).forEach(p=>pdf.addPage(p));setBookmarks(pdf,bookmarks.map(b=>({...b,page:b.page+index.getPageCount()})));
 }else if(id==='add-attachments'){
  if(items.length<2)throw new Error('Choose a PDF first, then at least one attachment.');for(let i=1;i<items.length;i++)await source.attach(items[i].data,`${i}-${items[i].file.name.replace(/[^\w .-]/g,'_')}`);
 }else if(id==='extract-attachments'){
  const d=await loadRendered(first.data);try{const a=await d.getAttachments();if(!a||!Object.keys(a).length)throw new Error('No embedded files were found.');const files={};Object.values(a).forEach((x,i)=>files[`${i+1}-${x.filename.replace(/[^\w .-]/g,'_')}`]=x.content);return pack(files,`${base}-attachments.zip`);}finally{await d.destroy();}
 }else if(id==='remove-attachments'){
  const names=source.catalog.lookup(PDFName.of('Names'));names?.delete(PDFName.of('EmbeddedFiles'));source.catalog.delete(PDFName.of('AF'));for(const p of source.getPages()){const annots=p.node.Annots();if(annots)for(let i=annots.size()-1;i>=0;i--){const a=source.context.lookup(annots.get(i));if(a.get?.(PDFName.of('Subtype'))===PDFName.of('FileAttachment'))annots.remove(i);}}
 }else if(id==='background-color'){
  const hex=o.color;if(!/^#[0-9a-f]{6}$/i.test(hex))throw new Error('Choose a valid background color.');const color=rgb(...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));pdf=await PDFDocument.create();for(const i of source.getPageIndices()){const p=source.getPage(i);if(!p.node.Contents())p.drawRectangle({x:0,y:0,width:0,height:0,opacity:0});const e=await pdf.embedPage(p),out=pdf.addPage([e.width,e.height]);if(selected.includes(i))out.drawRectangle({x:0,y:0,width:e.width,height:e.height,color});out.drawPage(e);}
 }else throw new Error('This tool is not implemented.');
 if(pdf.getPageCount()>500)throw new Error('The output exceeds 500 pages.');progress(1,'Saving your result…');let result=await pdf.save();if(['remove-attachments','remove-annotations'].includes(id)){const {runQpdf}=await import('./qpdf-engine.js');result=await runQpdf(result,['--object-streams=generate']);}return output(result,`${base}-${id}.pdf`);
}
