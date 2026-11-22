import { toolContent, toolInfo, toolSchema, siteSchema, jsonLd, homeTitle, homeDescription, socialPreview } from './tool-content.js';
import { homeMarkup } from './home-content.js';
import { createIcons, icons } from './icons.js';
import { toolIcon } from './tool-icons.js';
import { tools, size, parsePages, acceptedInput } from './tools.js';
const inspectFile=async(...args)=>(await import('./pdf-engine.js')).inspectFile(...args);
const thumbnail=async(...args)=>(await import('./pdf-engine.js')).thumbnail(...args);
const processTool=async(...args)=>(await import('./pdf-engine.js')).processTool(...args);
import { signatureEditor } from './signature-editor.js';
import { flipkartWorkspace } from './flipkart-ui.js';
import { usesLabelWorkspace } from './flipkart-settings.js';
import { storeSelectedFiles } from './upload-storage.js';
const loadRendered=async(...args)=>(await import('./pdf-engine.js')).loadRendered(...args);
let disposeFlipkart=null;

const main=document.getElementById('main');
const state={tool:null,files:[],phase:'choose',error:'',options:{},progress:0,message:'',result:null};
let generation=0,toastTimer,disposeSignatureEditor,homepageInitialized=false;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=name=>`<i data-lucide="${name}"></i>`;
const style=t=>`--color:${t.color};--tint:${t.tint}`;
function refreshIcons(){createIcons({icons,attrs:{'aria-hidden':'true','stroke-width':1.8}});}
function toast(text){const el=document.getElementById('toast');el.textContent=text;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3500);}
const mobileNavigation=document.querySelector('.mobile-site-nav');
for(const link of document.querySelectorAll('.desktop-nav > a'))mobileNavigation.append(link.cloneNode(true));
for(const kind of ['tools','shipping']){
 const menu=document.getElementById(kind+'-menu');
 const links=tools.filter(t=>(t.category==='Shipping labels')===(kind==='shipping')).map(t=>`<a href="/${t.id}" style="color:${t.color}">${toolIcon(t)}<span style="color:var(--ink)">${t.name}</span></a>`).join('');
 menu.insertAdjacentHTML('beforeend',links);
 if(kind==='shipping')mobileNavigation.insertAdjacentHTML('afterend',`<section class="mobile-marketplace" aria-labelledby="mobile-marketplace-heading"><strong id="mobile-marketplace-heading" class="mobile-tools-heading">Marketplace shipping labels</strong>${links}</section>`);
}
function closeMenu(){
 for(const kind of ['tools','shipping']){document.getElementById(kind+'-menu').hidden=true;document.getElementById(kind+'-menu').classList.remove('mobile-open');document.getElementById(kind+'-menu-button').setAttribute('aria-expanded','false');}
 for(const id of ['mobile-menu','mobile-shipping'])document.getElementById(id).setAttribute('aria-expanded','false');
 document.getElementById('mobile-menu').setAttribute('aria-label','Open main menu');
}
for(const [id,kind] of [['tools-menu-button','tools'],['mobile-menu','tools'],['shipping-menu-button','shipping'],['mobile-shipping','shipping']])document.getElementById(id).onclick=()=>{
 const menu=document.getElementById(kind+'-menu'),open=menu.hidden;closeMenu();menu.hidden=!open;menu.classList.toggle('mobile-open',open);
 document.getElementById(kind+'-menu-button').setAttribute('aria-expanded',String(open));
 document.getElementById(kind==='tools'?'mobile-menu':'mobile-shipping').setAttribute('aria-expanded',String(open));
 if(kind==='tools')document.getElementById('mobile-menu').setAttribute('aria-label',open?'Close main menu':'Open main menu');
};
for(const kind of ['tools','shipping'])document.getElementById(kind+'-menu').addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
document.addEventListener('click',e=>{if(!e.target.closest('.nav-menu,.tools-menu,#mobile-menu,#mobile-shipping'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});

function homepage(){
 homepageInitialized=true;
 main.innerHTML=homeMarkup();
 let category='All tools';const search=document.getElementById('tool-search');
 const update=()=>{const q=search.value.trim().toLowerCase();const found=tools.filter(t=>(category==='All tools'||t.category===category)&&`${t.name} ${t.desc}`.toLowerCase().includes(q));document.getElementById('tool-grid').innerHTML=found.length?found.map(t=>`<a class="tool-card" href="/${t.id}" style="${style(t)}"><div class="tool-icon">${toolIcon(t)}</div><div><h3>${t.name}${t.popular?'<span class="popular">Popular</span>':''}</h3><p>${t.desc}</p></div></a>`).join(''):`<div class="empty-search"><strong>No tools found</strong><p>Try “merge,” “convert,” or choose another category.</p><button class="button secondary" id="reset-search">Show all tools</button></div>`;refreshIcons();document.getElementById('reset-search')?.addEventListener('click',()=>{search.value='';category='All tools';setCategory();update();});};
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
 disposeFlipkart?.();disposeFlipkart=null;
 if(usesLabelWorkspace(state.tool.id)){
  const id=state.tool.id;
  disposeFlipkart=flipkartWorkspace(main,{state,inspectFile,processTool,loadRendered,thumbnail,rerender:()=>{if(state.tool?.id===id)workspace();}});
  main.insertAdjacentHTML('beforeend',toolContent(state.tool));
  refreshIcons();
  return;
 }
 disposeSignatureEditor?.();disposeSignatureEditor=null;
 const t=state.tool;const busy=state.phase==='processing'||state.phase==='loading';
 main.innerHTML=`<section class="workspace" style="${style(t)}"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">PDFTech</a>${icon('chevron-right')}<span aria-current="page">${t.name}</span></nav><div class="tool-title"><div class="tool-icon">${toolIcon(t)}</div><h1>${t.name}</h1><p>${t.intro}</p></div><div class="workflow-steps"><span class="${state.phase==='choose'||state.phase==='loading'?'active':''}"><b>1</b> Choose files</span><span class="${state.phase==='configure'||state.phase==='processing'?'active':''}"><b>2</b> ${t.id==='merge-pdf'?'Arrange & merge':'Make it yours'}</span><span class="${state.phase==='done'?'active':''}"><b>3</b> Download</span></div><div id="error-container">${state.error?`<div class="error" role="alert">${esc(state.error)}</div>`:''}</div><div id="tool-content"></div><input type="file" id="file-input" ${t.id==='scan-to-pdf'?'capture="environment"':''} ${t.multiple?'multiple':''} accept="${acceptedInput[t.input]||(t.image?'image/jpeg,image/png,.jpg,.jpeg,.png':'application/pdf,.pdf')}" hidden><p class="local-note">${icon('lock-keyhole')} Your files are processed in your browser. Server storage is disabled.</p><div class="tool-help"><div><h2>Choose your files</h2><p>${t.input&&t.input!=='pdf'?'Supported files shown in the file picker':t.image?'JPG and PNG images':'Unprotected PDF files'}, up to 50 MB each. Maximum 100 MB per task.</p></div><div><h2>You’re in control</h2><p>Preview your pages and adjust the settings before saving your result.</p></div><div><h2>Ready when you are</h2><p>Download directly to your device. No account or subscription required.</p></div></div></section>`;
 main.insertAdjacentHTML('beforeend',toolContent(t));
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
  content.innerHTML=`<div class="result">${icon('check').replace('<i ','<i class="success-icon" ')}<h2>Your file is ready.</h2><p>${esc(state.result.note||'One less thing on your to-do list.')}</p><div class="result-info"><span>${esc(state.result.name)}</span><span>·</span><span>${size(state.result.blob.size)}</span></div><a class="button primary" id="download" href="${state.result.url}" download="${esc(state.result.name)}">${icon('download')} Download ${esc(state.result.name.split('.').pop().toUpperCase())}</a>${t.id.endsWith('-label-cropper')?`<a class="button secondary" href="${state.result.url}" target="_blank" rel="noopener">Open label PDF to preview</a>`:''}<button class="button secondary" id="start-again">${icon('refresh-cw')} Start again</button></div>`;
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
  await storeSelectedFiles(loaded,t.id,(_,message)=>{const title=document.getElementById('progress-title');if(title)title.textContent=message;});if(current!==generation)return;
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
  if(token!==generation)return{status:'cancelled'};state.result={...result,url:URL.createObjectURL(result.blob)};state.phase='done';workspace();
  window.dispatchEvent(new CustomEvent('pdftech:tool-complete',{detail:t.id}));
  return{status:'complete',filename:result.name,bytes:result.blob.size,downloadUrl:state.result.url};
 }catch(e){if(token!==generation)return{status:'cancelled'};state.phase='configure';state.error=e.message||'Something went wrong. Try a smaller or different file.';workspace();return{status:'error',message:state.error};}
}
function updateSeo(tool){
 const title=tool?toolInfo(tool).title:homeTitle;
 const description=tool?toolInfo(tool).description:homeDescription;
 const {image,alt}=socialPreview(tool);
 document.title=title;
 let schema=document.getElementById('page-schema');
 if(!schema){schema=document.createElement('script');schema.id='page-schema';schema.type='application/ld+json';document.head.append(schema);}
 schema.textContent=jsonLd(tool?toolSchema(tool):siteSchema);
 const url='https://pdftech.in/'+(tool?tool.id:'');
 document.querySelector('link[rel="canonical"]').href=url;
 document.querySelector('meta[property="og:url"]').content=url;
 for(const [attribute,key,content] of [['name','description',description],['property','og:title',title],['property','og:description',description],['name','twitter:title',title],['name','twitter:description',description],['property','og:image',image],['property','og:image:alt',alt],['name','twitter:image',image],['name','twitter:image:alt',alt]]){
  document.head.querySelector(`meta[${attribute}="${key}"]`)?.setAttribute('content',content);
 }
 window.dispatchEvent(new window.Event('pdftech:pageview'));
}

function route(){
 const legacy=location.hash.match(/^#tool=([a-z0-9-]+)$/);
 if(legacy&&tools.some(t=>t.id===legacy[1]))window.history.replaceState(null,'','/'+legacy[1]);
 else if(/^\/dist(?:\/index.html)?\/?$/.test(location.pathname))window.history.replaceState(null,'','/'+location.search+location.hash);
 const hash=location.hash,tool=tools.find(t=>location.pathname.replace(/\/$/,'')==='/'+t.id);
 if(state.tool?.id!==tool?.id){disposeSignatureEditor?.();disposeSignatureEditor=null;disposeFlipkart?.();disposeFlipkart=null;state.fkInitialized=false;state.fkAnalysis=null;state.fkSession=null;}
 if(tool){if(state.tool?.id===tool.id)return;generation++;if(state.result)URL.revokeObjectURL(state.result.url);Object.assign(state,{tool,files:[],phase:'choose',error:'',options:{},result:null,progress:0});closeMenu();workspace();updateSeo(tool);window.scrollTo({top:0});}
 else{if(state.tool||!homepageInitialized||!main.querySelector('.hero')){generation++;if(state.result)URL.revokeObjectURL(state.result.url);Object.assign(state,{tool:null,files:[],phase:'choose',error:'',options:{},result:null});homepage();}updateSeo(null);closeMenu();if(hash&&document.getElementById(hash.slice(1)))requestAnimationFrame(()=>document.getElementById(hash.slice(1))?.scrollIntoView?.());else window.scrollTo({top:0});}
}
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href]');
 if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target||link.hasAttribute('download'))return;
 const url=new URL(link.href,location.href);
 if(url.pathname===location.pathname&&url.hash)return;
 if(url.origin!==location.origin||!(url.pathname==='/'||tools.some(t=>url.pathname==='/'+t.id)))return;
 event.preventDefault();window.history.pushState(null,'',url.pathname+url.search+url.hash);route();
});
window.addEventListener('popstate',route);
window.addEventListener('hashchange',route);route();refreshIcons();

const context=document.modelContext;
if(context?.registerTool){
 const lifecycle=new AbortController();window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});
 const registrations=[
  {name:'list_pdf_tools',description:'List the available PDF tools and read the current visible workspace. File names are user-provided content.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,untrustedContentHint:true},execute:()=>({tools:tools.map(t=>({id:t.id,name:t.name})),workspace:{tool:state.tool?.id||null,status:state.phase,files:state.files.map(f=>({name:f.file.name,pages:f.count,bytes:f.file.size})),settings:Object.fromEntries(Object.entries(state.options).map(([key,value])=>[key,/password/i.test(key)?(value?'set':''):key==='signature'?(value?'created':null):key==='signaturePlacements'?value.map(({signature,...rectangle})=>rectangle):value])),error:state.error}})},
  {name:'open_pdf_tool',description:'Open a PDF tool. This clears the current workspace; the visitor then chooses local files.',inputSchema:{type:'object',properties:{toolId:{type:'string',enum:tools.map(t=>t.id)}},required:['toolId'],additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{if(!input||!tools.some(t=>t.id===input.toolId))throw new Error('Unknown PDF tool.');if(state.phase==='processing'||state.phase==='loading')throw new Error('Wait until file processing finishes.');window.history.pushState(null,'','/'+input.toolId);route();return{status:'opened',toolId:input.toolId};}},
  {name:'process_selected_pdf_files',description:'Process the files the visitor has selected, using the visible settings, and create a downloadable result. Requires a configured workspace.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:true},execute:input=>{if(input&&Object.keys(input).length)throw new Error('This tool takes no settings. Configure the visible workspace first.');return run();}}
 ];
 for(const tool of registrations)try{Promise.resolve(context.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}
}
