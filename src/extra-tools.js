// Independent implementations. No source from the reviewed repositories is included.
import { PDFDocument, PDFName, PDFString, PDFNumber, StandardFonts, rgb, degrees } from 'pdf-lib';
import { zipSync, unzipSync, strFromU8, strToU8 } from 'fflate';

import { acceptedInput } from './tools.js';
export { extraTools, acceptedInput } from './tools.js';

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
 if(id.endsWith('-label-cropper')){
  if(id==='meesho-label-cropper'){
   const {processMeesho}=await import('./meesho-processing.js');
   return processMeesho(items,o,progress,{parsePages,loadRendered});
  }
  if(id==='flipkart-label-cropper'){
   const {processFlipkart}=await import('./flipkart-processing.js');
   return processFlipkart(items,o,progress,{parsePages,loadRendered});
  }
  if(id==='amazon-label-cropper'){
   const {analyzeAmazon}=await import('./amazon-processing.js');
   const {packageLabelOutputs}=await import('./flipkart-processing.js');
   return packageLabelOutputs(await analyzeAmazon(items,o,progress,{parsePages,loadRendered}),progress,'Amazon');
  }
  const {cropShippingLabels}=await import('./shipping-labels.js');
  return cropShippingLabels(t,first,o,progress,{parsePages,loadRendered});
 }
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
