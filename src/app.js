import { createIcons, icons } from 'lucide';
import { tools, size, inspectFile, thumbnail, parsePages, processTool } from './pdf-engine.js';
import { acceptedInput } from './extra-tools.js';
import { signatureEditor } from './signature-editor.js';

const main=document.getElementById('main');
const state={tool:null,files:[],phase:'choose',error:'',options:{},progress:0,message:'',result:null};
let generation=0,toastTimer,disposeSignatureEditor;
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
 <section class="container tool-section" id="all-tools"><div class="section-heading"><div><h2>Your everyday PDF toolkit</h2><p>Pick a tool. Get it done. Get on with your day.</p></div><label class="search">${icon('search')}<input id="tool-search" type="search" placeholder="Find a PDF tool…" aria-label="Search PDF tools"></label></div><div class="filters" role="group" aria-label="Tool categories">${['All tools','Organize','Convert','Edit & sign','Optimize','Security'].map((name,i)=>`<button class="filter ${i===0?'active':''}" data-category="${name}" aria-pressed="${i===0}">${name}</button>`).join('')}</div><div class="tool-grid" id="tool-grid"></div><p class="tool-footnote">${icon('shield-check')} Your documents are processed locally. No uploads, no waiting in line.</p></section>
 <section class="how" id="how-it-works"><div class="container"><div class="center-heading"><h2>From to-do to done. In three steps.</h2><p>A smoother way to work with your documents.</p></div><div class="steps"><div class="step"><h3><span class="step-number">01</span> Choose your tool</h3><p>Find the right tool for the task,<br>from a quick conversion to a final signature.</p></div><div class="step"><h3><span class="step-number">02</span> Make it yours</h3><p>Drop in your files, preview your pages,<br>and adjust a few simple settings.</p></div><div class="step"><h3><span class="step-number">03</span> Download. And done.</h3><p>Save your finished file to your device.<br>Ready for whatever comes next.</p></div></div></div></section>
 <section class="container privacy-section" id="privacy"><div class="privacy-panel"><div class="privacy-copy"><div class="eyebrow">Your documents, your control</div><h2>Your files are your business.</h2><p>Contracts, invoices, or that very important first draft. Your documents stay in your browser, so you can get to work without handing them over.</p></div><div class="privacy-facts"><span>${icon('hard-drive')} Processed on your device</span><span>${icon('user-round-check')} No account required</span><span>${icon('lock-keyhole')} No document storage</span></div></div></section>
 <section class="faq-section"><h2>A few things you might be wondering</h2><details><summary>Is PDFTech free to use?</summary><p>Yes. All ${tools.length} tools are free, with no account or subscription required. You can process files up to 50 MB each, with a maximum of 100 MB per task. PDFs can contain up to 500 pages; image conversion and compression support up to 100 pages per task.</p></details><details><summary>Where do my files go?</summary><p>They stay on your device. PDFTech processes document files in your browser and never sends them to a server. Your current files and results are cleared when you leave the tool or refresh the page.</p></details><details><summary>Can I use PDFTech on my phone?</summary><p>Yes. Open PDFTech in a modern browser on your phone, tablet, or computer. Larger documents can take longer on devices with less memory.</p></details><details><summary>Which files and PDF features are supported?</summary><p>Use standard, unprotected PDFs or JPG and PNG images. Text editing adds new text without changing existing content. Drawn signatures are visual signatures. PDF to Text extracts selectable text; OCR is available as a separate tool for English scans. Compression converts pages to images, so searchable text, links, forms, and original digital signatures may be lost. Office conversion uses a local browser engine and requires an HTTPS host with cross-origin isolation headers. It needs more memory than basic tools.</p></details></section>`;
 let category='All tools';const search=document.getElementById('tool-search');
 const update=()=>{const q=search.value.trim().toLowerCase();const found=tools.filter(t=>(category==='All tools'||t.category===category)&&`${t.name} ${t.desc}`.toLowerCase().includes(q));document.getElementById('tool-grid').innerHTML=found.length?found.map(t=>`<a class="tool-card" href="#tool=${t.id}" style="${style(t)}"><div class="tool-icon">${icon(t.icon)}</div><div><h3>${t.name}${t.popular?'<span class="popular">Popular</span>':''}</h3><p>${t.desc}</p></div></a>`).join(''):`<div class="empty-search"><strong>No tools found</strong><p>Try “merge,” “convert,” or choose another category.</p><button class="button secondary" id="reset-search">Show all tools</button></div>`;refreshIcons();document.getElementById('reset-search')?.addEventListener('click',()=>{search.value='';category='All tools';setCategory();update();});};
 const setCategory=()=>document.querySelectorAll('.filter').forEach(b=>{b.classList.toggle('active',b.dataset.category===category);b.setAttribute('aria-pressed',String(b.dataset.category===category));});
 document.querySelectorAll('.filter').forEach(b=>b.onclick=()=>{category=b.dataset.category;setCategory();update();});search.oninput=update;update();
}
function defaults(t,count){return{pages:t.id==='sign-pdf'?String(count):`1-${count}`,pageSize:'a4',orientation:'portrait',margin:'small',quality:'balanced',resolution:'standard',rotation:'90',text:t.id==='watermark-pdf'?'CONFIDENTIAL':'',position:t.id==='sign-pdf'?'bottom-right':t.id==='edit-pdf'?'top-left':'bottom-center',fontSize:'16',opacity:'0.2',start:'1',signatureWidth:'150',...Object.fromEntries((t.fields||[]).filter(f=>f[0]!=='pages').map(([key,,,value])=>[key,value]))};}
function field(label,key,type='text',extra='',help=''){
 const value=state.options[key]??'';
 return `<div class="field"><label for="${key}">${label}</label><input id="${key}" name="${key}" type="${type}" value="${esc(value)}" ${extra}>${help?`<small>${help}</small>`:''}</div>`;
}
function select(label,key,values){return `<div class="field"><label for="${key}">${label}</label><select id="${key}" name="${key}">${values.map(([value,label])=>`<option value="${value}" ${state.options[key]===value?'selected':''}>${label}</option>`).join('')}</select></div>`;}
function settings(){
 const t=state.tool;let html='';const count=state.files[0]?.count||1;
 if(t.id==='sign-pdf')return '<div class="field full" id="signature-editor"></div>';
 if(t.extra)return (t.fields||[]).map(([key,label,type,value,min,max])=>type==='select'?select(label,key,min):type==='textarea'?`<div class="field full"><label for="${key}">${label}</label><textarea id="${key}" name="${key}" rows="6" maxlength="100000" spellcheck="false">${esc(state.options[key])}</textarea></div>`:field(label,key,type,type==='number'?`min="${min}" max="${max}" step="any"`:type==='password'?'autocomplete="new-password"':'',key==='pages'?`This PDF has ${count} pages. Use ranges such as 1, 3-5.`:'')).join('');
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
 }
 return html;
}
function workspace(){
 disposeSignatureEditor?.();disposeSignatureEditor=null;
 const t=state.tool;const busy=state.phase==='processing'||state.phase==='loading';
 main.innerHTML=`<section class="workspace" style="${style(t)}"><div class="breadcrumbs"><a href="#all-tools">All tools</a>${icon('chevron-right')}<span>${t.name}</span></div><div class="tool-title"><div class="tool-icon">${icon(t.icon)}</div><h1>${t.name}</h1><p>${t.intro}</p></div><div class="workflow-steps"><span class="${state.phase==='choose'||state.phase==='loading'?'active':''}"><b>1</b> Choose files</span><span class="${state.phase==='configure'||state.phase==='processing'?'active':''}"><b>2</b> ${t.id==='merge-pdf'?'Arrange & merge':'Make it yours'}</span><span class="${state.phase==='done'?'active':''}"><b>3</b> Download</span></div><div id="error-container">${state.error?`<div class="error" role="alert">${esc(state.error)}</div>`:''}</div><div id="tool-content"></div><input type="file" id="file-input" ${t.id==='scan-to-pdf'?'capture="environment"':''} ${t.multiple?'multiple':''} accept="${acceptedInput[t.input]||(t.image?'image/jpeg,image/png,.jpg,.jpeg,.png':'application/pdf,.pdf')}" hidden><p class="local-note">${icon('lock-keyhole')} Your files stay on your device. Nothing is uploaded.</p><div class="tool-help"><div><h3>Choose your files</h3><p>${t.input&&t.input!=='pdf'?'Supported files shown in the file picker':t.image?'JPG and PNG images':'Unprotected PDF files'}, up to 50 MB each. Maximum 100 MB per task.</p></div><div><h3>You’re in control</h3><p>Preview your pages and adjust the settings before saving your result.</p></div><div><h3>Ready when you are</h3><p>Download directly to your device. No account, subscription, or upload required.</p></div></div></section>`;
 const content=document.getElementById('tool-content');
 if(state.phase==='choose'){
  content.innerHTML=`<div class="dropzone" id="dropzone"><div class="dropzone-inner">${icon('cloud-upload').replace('<i ','<i class="drop-icon" ')}<button class="button" id="choose-files">${icon('plus')} Choose files</button><p>or drag and drop ${t.input&&t.input!=='pdf'?'supported files':t.image?'images':'PDF files'} here</p><p class="file-note">${t.input&&t.input!=='pdf'?'Supported formats':t.image?'JPG and PNG':'PDF'} · up to 50 MB per file</p></div></div>`;
  document.getElementById('choose-files').onclick=()=>document.getElementById('file-input').click();
  const drop=document.getElementById('dropzone');drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('dragging');});drop.addEventListener('dragleave',()=>drop.classList.remove('dragging'));drop.addEventListener('drop',e=>{e.preventDefault();addFiles(e.dataTransfer.files);});
 }else if(busy){
  content.innerHTML=`<div class="progress-panel" role="status" aria-live="polite"><span class="spinner"></span><strong id="progress-title">${state.phase==='loading'?'Opening your files…':esc(state.message||'Working on your PDF…')}</strong><div class="progress-track"><span id="progress-value" style="width:${Math.round(state.progress*100)}%"></span></div><p>You can keep this tab open. Your files are being processed on your device.</p></div>`;
 }else if(state.phase==='configure'){
  content.innerHTML=`<div class="workspace-area"><div class="workspace-toolbar"><strong>${state.files.length} file${state.files.length===1?'':'s'} selected</strong><button class="button secondary" id="add-files">${icon(t.multiple?'plus':'replace')} ${t.multiple?'Add files':'Replace file'}</button></div><div class="file-list">${state.files.map((f,i)=>`<div class="file-row"><i class="file-icon" data-lucide="${t.image?'file-image':'file-text'}"></i><div class="file-info"><strong>${esc(f.file.name)}</strong><span>${size(f.file.size)} · ${f.image?`${f.width} × ${f.height} px`:`${f.count} page${f.count===1?'':'s'}`}</span></div><div class="file-actions">${t.multiple?`<button class="icon-button" data-move="${i}" data-direction="-1" aria-label="Move ${esc(f.file.name)} up" ${i===0?'disabled':''}>${icon('chevron-up')}</button><button class="icon-button" data-move="${i}" data-direction="1" aria-label="Move ${esc(f.file.name)} down" ${i===state.files.length-1?'disabled':''}>${icon('chevron-down')}</button>`:''}<button class="icon-button" data-remove="${i}" aria-label="Remove ${esc(f.file.name)}">${icon('x')}</button></div></div>`).join('')}</div><div class="thumbnail-grid" id="thumbnail-grid" aria-label="Page previews"></div><p class="thumb-note" id="thumb-note">Loading page previews…</p><form class="settings" id="settings">${settings()}</form><div class="process-bar"><p>${t.multiple?'Files are processed in the order shown.':'Your original file stays unchanged.'}</p><button class="button primary" id="process">${t.action}</button></div></div>`;
  document.getElementById('add-files').onclick=()=>document.getElementById('file-input').click();
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{state.files.splice(Number(b.dataset.remove),1);if(!state.files.length){state.phase='choose';state.options={};}else if(!t.multiple)state.options=defaults(t,state.files[0].count);state.error='';workspace();});
  document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.move),j=i+Number(b.dataset.direction);[state.files[i],state.files[j]]=[state.files[j],state.files[i]];workspace();});
  document.getElementById('settings').addEventListener('submit',e=>e.preventDefault());
  document.querySelectorAll('.settings input[name],.settings select[name],.settings textarea[name]').forEach(el=>el.addEventListener('input',()=>{state.options[el.name]=el.value;if(el.name==='pages')refreshSelectedThumbs();}));
  document.getElementById('process').onclick=()=>run();
  if(t.id==='sign-pdf')disposeSignatureEditor=signatureEditor(document.getElementById('signature-editor'),state.files[0],state.options);
  renderThumbnails(generation);
 }else if(state.phase==='done'){
  content.innerHTML=`<div class="result">${icon('check').replace('<i ','<i class="success-icon" ')}<h2>Your file is ready.</h2><p>${esc(state.result.note||'One less thing on your to-do list.')}</p><div class="result-info"><span>${esc(state.result.name)}</span><span>·</span><span>${size(state.result.blob.size)}</span></div><a class="button primary" id="download" href="${state.result.url}" download="${esc(state.result.name)}">${icon('download')} Download ${esc(state.result.name.split('.').pop().toUpperCase())}</a><button class="button secondary" id="start-again">${icon('refresh-cw')} Start again</button></div>`;
  document.getElementById('download').onclick=()=>toast('Your download is ready. Check your downloads folder.');
  document.getElementById('start-again').onclick=()=>{URL.revokeObjectURL(state.result.url);state.result=null;state.files=[];state.options={};state.phase='choose';state.error='';workspace();};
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
  const loaded=[];for(const f of incoming)loaded.push(await inspectFile(f,t.image,t));if(current!==generation)return;
  state.files=t.multiple?[...prior,...loaded]:loaded;state.options=defaults(t,state.files[0].count);state.phase='configure';workspace();
 }catch(e){if(current!==generation)return;state.files=prior;state.phase=prior.length?'configure':'choose';state.error=e.message||'The file could not be opened.';workspace();}
}
async function renderThumbnails(token){
 const container=document.getElementById('thumbnail-grid'),note=document.getElementById('thumb-note');if(!container)return;
 if(state.files.some(f=>f.generic)){note.textContent='Files are ready. Previews are available for standard PDFs.';return;}
 const t=state.tool;if(t.id==='sign-pdf'){container.hidden=true;note.hidden=true;return;}const previewItems=t.multiple?state.files.slice(0,12).map(item=>({item,page:1})):Array.from({length:Math.min(12,state.files[0].count)},(_,i)=>({item:state.files[0],page:i+1}));
 const clickable=!t.multiple&&t.id!=='compress-pdf'&&(!t.extra||t.fields.some(f=>f[0]==='pages'));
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
async function run(){
 if(state.phase!=='configure')throw new Error('Choose files and adjust your settings first.');
 const token=generation,t=state.tool;
 try{
  if(t.id==='sign-pdf'&&!state.options.signaturePlacements?.length)throw new Error('Create a signature and place it on the PDF before continuing.');
  if(t.id==='number-pdf'&&(!Number.isInteger(Number(state.options.start))||Number(state.options.start)<1||Number(state.options.start)>9999))throw new Error('Starting number must be an integer from 1 to 9999.');
  if(!t.multiple&&t.id!=='compress-pdf'&&t.id!=='sign-pdf'&&!t.extra)parsePages(state.options.pages,state.files[0].count);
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
 const keywords=tool?`PDFTech, PDF Tech, ${toolKeywords[tool.id]||tool.name}`:homeSeo.keywords;
 document.title=title;
 for(const [attribute,key,content] of [['name','description',description],['name','keywords',keywords],['property','og:title',title],['property','og:description',description],['name','twitter:title',title],['name','twitter:description',description]]){
  document.head.querySelector(`meta[${attribute}="${key}"]`).setAttribute('content',content);
 }
}

function route(){
 const hash=location.hash,match=hash.match(/^#tool=([a-z0-9-]+)$/),tool=match&&tools.find(t=>t.id===match[1]);
 if(state.tool?.id!==tool?.id){disposeSignatureEditor?.();disposeSignatureEditor=null;}
 if(tool){if(state.tool?.id===tool.id)return;generation++;if(state.result)URL.revokeObjectURL(state.result.url);Object.assign(state,{tool,files:[],phase:'choose',error:'',options:{},result:null,progress:0});closeMenu();workspace();updateSeo(tool);window.scrollTo({top:0});}
 else{if(state.tool||!main.querySelector('.hero')){generation++;if(state.result)URL.revokeObjectURL(state.result.url);Object.assign(state,{tool:null,files:[],phase:'choose',error:'',options:{},result:null});homepage();}updateSeo(null);closeMenu();if(hash&&document.getElementById(hash.slice(1)))requestAnimationFrame(()=>document.getElementById(hash.slice(1)).scrollIntoView());else window.scrollTo({top:0});}
}
window.addEventListener('hashchange',route);route();refreshIcons();

const context=document.modelContext;
if(context?.registerTool){
 const lifecycle=new AbortController();window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});
 const registrations=[
  {name:'list_pdf_tools',description:'List the available PDF tools and read the current visible workspace. File names are user-provided content.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,untrustedContentHint:true},execute:()=>({tools:tools.map(t=>({id:t.id,name:t.name})),workspace:{tool:state.tool?.id||null,status:state.phase,files:state.files.map(f=>({name:f.file.name,pages:f.count,bytes:f.file.size})),settings:Object.fromEntries(Object.entries(state.options).map(([key,value])=>[key,/password/i.test(key)?(value?'set':''):key==='signature'?(value?'created':null):key==='signaturePlacements'?value.map(({signature,...rectangle})=>rectangle):value])),error:state.error}})},
  {name:'open_pdf_tool',description:'Open a PDF tool. This clears the current workspace; the visitor then chooses local files.',inputSchema:{type:'object',properties:{toolId:{type:'string',enum:tools.map(t=>t.id)}},required:['toolId'],additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{if(!input||!tools.some(t=>t.id===input.toolId))throw new Error('Unknown PDF tool.');if(state.phase==='processing'||state.phase==='loading')throw new Error('Wait until file processing finishes.');location.hash=`tool=${input.toolId}`;route();return{status:'opened',toolId:input.toolId};}},
  {name:'process_selected_pdf_files',description:'Process the files the visitor has selected, using the visible settings, and create a downloadable result. Requires a configured workspace.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:true},execute:input=>{if(input&&Object.keys(input).length)throw new Error('This tool takes no settings. Configure the visible workspace first.');return run();}}
 ];
 for(const tool of registrations)try{Promise.resolve(context.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}
}
