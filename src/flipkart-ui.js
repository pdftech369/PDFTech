import { marketplaceIcon } from './tool-icons.js';
import { enabled, labelDefaults, labelFormats, labelFormatSettings, selectedLabelFormat, restoreFlipkartSettings, saveFlipkartSettings } from './flipkart-settings.js';
import { parsePages } from './tools.js';
import { storeSelectedFiles } from './upload-storage.js';

const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeStorage=()=>{try{return window.localStorage;}catch{return null;}};
function control(field,options){
 const [id,label,type,value,min,max]=field,v=options[id]??value;
 if(type==='checkbox')return `<div class="fk-check"><input id="${id}" name="${id}" type="checkbox" ${enabled(v)?'checked':''}><label for="${id}">${label}</label></div>`;
 if(type==='select')return `<div class="field"><label for="${id}">${label}</label><select id="${id}" name="${id}">${min.map(([value,text])=>`<option value="${value}" ${v===value?'selected':''}>${escape(text)}</option>`).join('')}</select></div>`;
 if(type==='textarea')return `<div class="field"><label for="${id}">${label}</label><textarea id="${id}" name="${id}" rows="3" maxlength="200000">${escape(v)}</textarea></div>`;
 return `<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" value="${escape(v)}" ${type==='number'?`min="${min}" max="${max}" step="any"`:''}></div>`;
}
function panel(tool,options,market){
 const amazon=market==='Amazon',meesho=market==='Meesho';
 const byId=new Map(tool.fields.map(f=>[f[0],f]));
 const group=(title,ids)=>`<fieldset><legend>${title}</legend>${ids.map(id=>control(byId.get(id),options)).join('')}</fieldset>`;
 return `<aside class="fk-settings" aria-label="Label settings"><div class="fk-panel-title"><h2>Label settings</h2><button type="button" id="fk-settings-toggle" aria-expanded="false" aria-controls="settings">Show settings</button><button type="button" id="fk-reset">Reset</button></div><p>${amazon?'Saved for your next visit':'Make every label work for your workflow.'}</p><form id="settings">
 ${group('SORT LABELS',meesho?['courierSort','combineValmo','sellerSort','multiLast','separateReview']:amazon?['multiLast','separateReview']:['courierSort','sellerSort','packagingSort','largeLast','multiLast','separateReview'])}
 <div class="fk-review-input" ${enabled(options.separateReview)?'':'hidden'}>${control(byId.get('reviewIds'),options)}<label class="fk-file-import" for="fk-review-file">Import CSV / TXT list</label><input id="fk-review-file" type="file" accept=".csv,.txt" aria-label="Import review identifiers"></div>
 ${group('INVOICE',meesho?['invoiceMode']:['keepInvoice'])}
 ${meesho?'<p class="fk-note">Keep Invoice prints cropped units at original scale or two per A4 sheet. No Crop and 4×4 use their own paper sizes.</p>':''}
 ${group('ON THE LABEL',meesho?['labelDate','datePlacement','labelTimezone','pageNumbers','storeQR','storeURL','qrPlacement']:amazon?['printSkuQuantity','listingName','labelDate','pageNumbers']:['pageNumbers'])}
 ${amazon?`<fieldset><legend>OUTPUT & PRINTING</legend>${control(byId.get('mergeFiles'),options)}${control(byId.get('repeatCustomers'),options)}<div class="amazon-picklist">${control(byId.get('picklists'),options)}<input type="number" id="picklistInterval" name="picklistInterval"  value="${escape(options.picklistInterval)}" min="1" max="500" step="1"><label for="picklistInterval"><span class="amazon-picklist-label">Orders per picklist</span><span aria-hidden="true" data-unit="orders"></span></label></div></fieldset>`:group('OUTPUT & PRINTING',meesho?['mergeFiles','printA4','repeatCustomers','summaryPlacement','summaryCopies','picklists','picklistInterval']:['mergeFiles','repeatCustomers','summaryCopies','picklists','picklistInterval'])}
 <p class="fk-note">${amazon?'Picklists count distinct order IDs (one per label when the ID is unavailable).':'Picklist intervals count shipment labels. Quantity does not imply multiple orders.'}</p>
 <details><summary>Paper & label size</summary>${(meesho?['paperLayout','printMargin']:amazon?['paperLayout']:['paperLayout','labelWidth','labelHeight','orientation','printMargin']).map(id=>control(byId.get(id),options)).join('')}</details>
 <details><summary>Crop & classification rules</summary>${(market!=='Flipkart'?['pages','cropMode','x','y','width','height']:['pages','cropMode','x','y','width','height','sortScope','largeKeywords','manualLabels','manualInvoices']).map(id=>control(byId.get(id),options)).join('')}<p class="fk-note">Pages applies to each file. Use “all” for every page. ${market!=='Flipkart'?'Custom bounds use top-left percentages. Select the label pages for unrecognized exports.':'Manual rectangles use top-left percentages and apply to each selected page. Sorting: courier → seller → packaging → large parcels → multi-order labels; choose global scope to move flagged parcels to the end of the entire output.'}</p></details>
 </form></aside>`;
}
function summaryMarkup(summary){
 if(!summary)return '';
 return `<div class="fk-stats"><span><b>${summary.labels}</b> labels</span><span><b>${summary.orders}</b> orders</span>${summary.pages!==undefined?`<span><b>${summary.pages}</b> output pages</span><span><b>${summary.picklists}</b> picklists</span>`:''}</div>
 <p class="fk-note">${Object.entries(summary.couriers||{}).map(([name,count])=>`${escape(name)}: ${count}`).join(' · ')}</p>
 ${summary.review?`<p>Review list: ${summary.review.matched} matched identifiers · ${summary.review.unmatched.length} unmatched · ${summary.review.duplicates} duplicate entries.</p>${summary.review.unmatched.length?`<details><summary>Unmatched identifiers</summary><p>${summary.review.unmatched.map(escape).join(', ')}</p></details>`:''}`:''}
 ${summary.warnings?.length?`<details open class="fk-warnings"><summary>${summary.warnings.length} processing warnings</summary><ul>${summary.warnings.map(w=>`<li>${escape(w)}</li>`).join('')}</ul></details>`:''}`;
}
export function flipkartWorkspace(root,{state,inspectFile,processTool,loadRendered,thumbnail,rerender}){
 let disposed=false,viewers=[];
 const tool=state.tool,market=tool.name.split(' ')[0],flipkart=market==='Flipkart',meesho=market==='Meesho',amazon=market==='Amazon';
 const defaults=()=>({...labelDefaults(market),pages:'all',cropMode:'auto',x:'0',y:'0',width:'100',height:'50'});
 if(!state.fkInitialized){state.options={...defaults(),...restoreFlipkartSettings(safeStorage(),market)};state.fkInitialized=true;state.fkSession={};}
 const session=state.fkSession,active=()=>state.fkSession===session&&state.tool?.id===tool.id;
 const options=state.options,busy=['processing','loading'].includes(state.phase),done=state.phase==='done',result=state.result;
 const previewUrls=done&&!flipkart?result.previews.map(preview=>URL.createObjectURL(new Blob([preview.data],{type:'application/pdf'}))):[];
 const render=()=>{if(!disposed)rerender();};
 const progress=(value,message)=>{if(!active())return;state.progress=value;state.message=message;const el=root.querySelector('#fk-progress');if(el)el.textContent=message;};
 const analysisSummary=state.fkAnalysis?{labels:state.fkAnalysis.records.length,orders:new Set(state.fkAnalysis.records.flatMap(r=>r.orderIds)).size,couriers:Object.fromEntries([...new Set(state.fkAnalysis.records.map(r=>r.courier))].map(c=>[c,state.fkAnalysis.records.filter(r=>r.courier===c).length])),warnings:state.fkAnalysis.warnings}:null;
 root.innerHTML=`<section class="fk-workspace"><nav class="breadcrumbs"><a href="/">PDFTech</a> / <span>Shipping labels</span> / <span>${market}</span></nav><div class="fk-heading"><div><h1>${marketplaceIcon(tool.id)}${market} <em>Shipping Label</em> Cropper</h1><p>${escape(state.tool.intro)}</p></div></div><div class="fk-steps" aria-label="Processing steps"><span class="${!state.files.length?'is-current':''}"><b>01</b> Upload PDFs</span><i></i><span class="${state.files.length&&!done?'is-current':''}"><b>02</b> Customize labels</span><i></i><span class="${done?'is-current':''}"><b>03</b> Preview & download</span></div><div class="fk-layout"><div class="fk-workspace-bar"><span>${done?'Preview & download':state.files.length?'Customize labels':'Upload PDFs'}</span><span class="fk-local"><span class="fk-status-dot"></span> Processing on this device</span></div><div class="fk-main"><div id="error-container">${state.error?`<div class="error" role="alert">${escape(state.error)}</div>`:''}</div>
 <section class="fk-upload ${state.files.length?'has-files':''}"><div class="fk-section-title"><h2>${done?'Your processed labels':'Upload label PDFs'}</h2>${state.files.length&&!busy&&!done?'<button id="fk-clear" class="button secondary">Clear files</button>':''}</div>
 ${busy?`<div role="status" class="fk-loading"><span class="spinner"></span><p id="fk-progress">${escape(state.message||'Opening your PDFs…')}</p></div>`:done?`<div class="fk-result-actions"><a id="download" class="button primary" download="${escape(result.name)}" href="${result.url}">Download ${result.blob.type==='application/zip'?'ZIP':'PDF'}</a><button class="button secondary" id="fk-back">Back to settings</button></div>${summaryMarkup(result.summary)}<p>${escape(result.note)}</p>`:`<div class="dropzone" id="dropzone"><div class="dropzone-inner"><div class="fk-upload-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 16V4m-4 4 4-4 4 4M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg></div><strong>Drop your ${market} PDFs here</strong><p>Labels with invoices, or existing cropped labels</p><button class="button primary" id="choose-files">${state.files.length?'Add files':'Browse files'}</button><p class="file-note">PDF · 50 MB each · 100 MB and 500 pages per task</p></div></div><div class="fk-files">${state.files.map((f,i)=>`<div class="file-row">${meesho&&f.labelThumb?`<img class="fk-file-thumb" src="${escape(f.labelThumb)}" alt="" width="36" height="48">`:''}<div class="file-info"><strong>${escape(f.file.name)}</strong><span>${f.count} pages · ${(f.file.size/1024).toFixed(1)} KB</span></div><button class="icon-button" data-remove="${i}" aria-label="Remove ${escape(f.file.name)}">×</button></div>`).join('')}</div>`}
 <input type="file" id="file-input" accept="application/pdf,.pdf" multiple hidden></section>
 ${!done?`<fieldset class="fk-formats" id="fk-formats" ${busy?'disabled':''}><legend>Select format</legend><div class="fk-format-grid">${labelFormats.map(([value,title,description,icon])=>`<label class="fk-format-card"><input type="radio" name="labelFormat" value="${value}" ${selectedLabelFormat(market,options)===value?'checked':''}><span class="fk-format-icon"><i data-lucide="${icon}"></i></span><strong>${title}</strong><small>${description}</small></label>`).join('')}</div></fieldset>`:''}
 ${!busy&&state.files.length?`<section class="fk-preview-section"><div class="fk-section-title"><div><span class="fk-eyebrow">${done?'READY TO PRINT':'YOUR DOCUMENT'}</span><h2>${done?(amazon?'Preview generated labels':'Compare & preview'):(amazon?'Generate your labels':'Preview your labels')}</h2></div>${!done?'<div class="fk-top-actions"><button class="button secondary" id="fk-analyze">Analyze again</button><button class="button primary" id="process">Generate labels <span aria-hidden="true">→</span></button></div>':''}</div>${done?`<div class="field"><label for="fk-output">Processed PDF</label><select id="fk-output">${result.previews.map((p,i)=>`<option value="${i}">${escape(p.name)}</option>`).join('')}</select></div>${!flipkart?`<div class="fk-result-actions"><a id="amazon-download-pdf" class="button secondary">Download selected PDF</a><a id="amazon-print" class="button secondary" target="_blank" rel="noopener">Open PDF to print</a></div>`:''}`:''}${(!amazon||done)?`<div class="fk-previews">${!amazon?'<div id="fk-original"></div>':''}${done?'<div id="fk-processed"></div>':''}</div>`:''}${!done?`${flipkart?`<div class="fk-crop-actions"><label for="fk-draw-mode">Draw on preview</label><select id="fk-draw-mode"><option value="">Preview only</option><option value="manualLabels">Add label rectangle</option><option value="manualInvoices">Add invoice rectangle</option></select><button type="button" id="fk-clear-regions">Clear manual rectangles</button></div><p class="fk-note">Draw one or more label boxes, then click Analyze labels to check the template. Rectangles apply to every selected page. For mixed layouts, process matching pages together.</p>`:''}${summaryMarkup(analysisSummary)}<div id="fk-analysis-table">${state.fkAnalysis?`<details><summary>Extracted shipment details (${state.fkAnalysis.records.length})</summary><div class="fk-table-wrap"><table><thead><tr><th>Source</th><th>Order</th><th>Courier / seller</th><th>SKU / qty</th></tr></thead><tbody>${state.fkAnalysis.records.slice(0,100).map(r=>`<tr><td>${escape(r.sourceName)} · ${r.sourcePage}</td><td>${escape(r.orderIds.join(', ')||'Unavailable')}${meesho?`<br>${escape(r.shipmentIds.join(', ')||'Tracking unavailable')}`:''}</td><td>${escape(r.courier)}<br>${escape(r.seller)}</td><td>${r.products.map(p=>`${escape(p.sku)} × ${p.quantity??'?'}`).join('<br>')||'Unavailable'}</td></tr>`).join('')}</tbody></table></div></details>`:''}</div>`:''}</section>`:''}
 <p class="fk-note"><a class="fk-help-link" href="/blog/${meesho?'crop-meesho-label-without-invoice':flipkart?'flipkart-label-crop-guide':'print-amazon-shipping-labels-4x6'}">New to label cropping? Read the ${market} guide →</a></p><p class="fk-note">Original files stay unchanged. Check all label previews and scan a test barcode before batch printing at Actual Size (100%).</p></div>${panel(tool,options,market)}</div></section>`;
 const settings=root.querySelector('#settings');
 if(busy||done)settings.querySelectorAll('input,select,textarea').forEach(el=>el.disabled=true);
 const store=()=>saveFlipkartSettings(safeStorage(),options,market);
 const formats=root.querySelector('#fk-formats');
 const syncFormats=()=>formats?.querySelectorAll('input').forEach(radio=>{radio.checked=radio.value===selectedLabelFormat(market,options);});
 formats?.addEventListener('change',event=>{
  const format=event.target.value;
  if(!labelFormats.some(([value])=>value===format))return;
  const preset=labelFormatSettings(market,format);
  Object.assign(options,preset,{labelFormat:format});
  for(const [name,value] of Object.entries(preset)){
   const input=settings.elements.namedItem(name);
   if(input.type==='checkbox')input.checked=enabled(value);
   else input.value=value;
  }
  state.fkAnalysis=null;
  store();
 });
 settings.onsubmit=e=>e.preventDefault();
 settings.querySelectorAll('[name]').forEach(el=>el.addEventListener('input',()=>{options[el.name]=el.type==='checkbox'?String(el.checked):el.value;if(['keepInvoice','invoiceMode','paperLayout','printA4'].includes(el.name)){delete options.labelFormat;syncFormats();}state.fkAnalysis=null;root.querySelector('.fk-review-input').hidden=!enabled(options.separateReview);store();}));
 root.querySelector('#fk-settings-toggle').onclick=e=>{const panel=root.querySelector('.fk-settings'),open=panel.classList.toggle('fk-expanded');e.currentTarget.setAttribute('aria-expanded',String(open));e.currentTarget.textContent=open?'Hide settings':'Show settings';};
 root.querySelector('#fk-reset').disabled=busy;
 root.querySelector('#fk-review-file').disabled=busy||done;
 root.querySelector('#fk-reset').onclick=()=>{Object.assign(options,defaults());delete options.labelFormat;store();state.fkAnalysis=null;state.phase=state.files.length?'configure':'choose';render();};
 root.querySelector('#fk-review-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>200000){state.error='Review lists must be smaller than 200 KB.';render();return;}try{await storeSelectedFiles([{file:f}],tool.id);if(!active())return;options.reviewIds=await f.text();state.fkAnalysis=null;}catch(error){state.error=error.message;}render();};
 async function analyze(){
  state.error='';state.phase='processing';state.message='Analyzing shipping labels…';render();
  try{
   const analyzer=meesho?(await import('./meesho-processing.js')).analyzeMeesho:flipkart?(await import('./flipkart-processing.js')).analyzeFlipkart:(await import('./amazon-processing.js')).analyzeAmazon;
   if(!active())return;
   const analysis=await analyzer(state.files,options,progress,{parsePages,loadRendered});if(!active())return;state.fkAnalysis=analysis;
  }
  catch(e){if(!active())return;state.error=e.message;state.fkAnalysis=null;}
  state.phase='configure';rerender();
 }
 async function addFiles(list){
  if(busy)return;const incoming=[...list];if(!incoming.length)return;
  if(state.files.length+incoming.length>30||incoming.reduce((sum,f)=>sum+f.size,0)+state.files.reduce((sum,f)=>sum+f.file.size,0)>100*1024*1024){state.error='Choose up to 30 files and 100 MB per task.';render();return;}
  state.phase='loading';state.message='Opening label PDFs…';render();
  try{const loaded=[];for(const file of incoming){
   const item=await inspectFile(file,false,tool);
   if(meesho&&thumbnail)try{item.labelThumb=await thumbnail(item);}catch{/* The original preview can still be opened. */}
   loaded.push(item);
  }if(!active())return;if([...state.files,...loaded].reduce((n,f)=>n+f.count,0)>500)throw new Error('Choose up to 500 source pages.');await storeSelectedFiles(loaded,tool.id,progress);if(!active())return;state.files.push(...loaded);state.error='';}
  catch(e){if(!active())return;state.error=e.message;}
  if(state.files.length&&!state.error){await analyze();return;}
  state.phase=state.files.length?'configure':'choose';rerender();
 }
 root.querySelector('#file-input').onchange=e=>addFiles(e.target.files);
 root.querySelector('#choose-files')?.addEventListener('click',()=>root.querySelector('#file-input').click());
 const drop=root.querySelector('#dropzone');if(drop){drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging');};drop.ondragleave=()=>drop.classList.remove('dragging');drop.ondrop=e=>{e.preventDefault();addFiles(e.dataTransfer.files);};}
 root.querySelector('#fk-clear')?.addEventListener('click',()=>{state.files=[];state.fkAnalysis=null;state.phase='choose';render();});
 root.querySelectorAll('[data-remove]').forEach(el=>el.onclick=()=>{state.files.splice(Number(el.dataset.remove),1);state.fkAnalysis=null;state.phase=state.files.length?'configure':'choose';render();});
 root.querySelector('#fk-analyze')?.addEventListener('click',analyze);
 root.querySelector('#process')?.addEventListener('click',async()=>{
  state.phase='processing';state.error='';state.message='Analyzing and preparing your labels…';render();
  try{const result=await processTool(tool,state.files,options,progress);if(!active())return;if(state.result)URL.revokeObjectURL(state.result.url);state.result={...result,url:URL.createObjectURL(result.blob)};state.phase='done';
   window.dispatchEvent(new CustomEvent('pdftech:tool-complete',{detail:tool.id}));
  }
  catch(e){if(!active())return;state.error=e.message;state.phase='configure';}rerender();
 });
 root.querySelector('#fk-back')?.addEventListener('click',()=>{state.phase='configure';render();});
 root.querySelector('#fk-clear-regions')?.addEventListener('click',()=>{options.manualLabels='';options.manualInvoices='';state.fkAnalysis=null;render();});
 if(!busy&&state.files.length){
  const original=root.querySelector('#fk-original');
  if(original){
   let originalIndex=0;
   original.innerHTML=`<div class="field"><label for="fk-source">Original file</label><select id="fk-source">${state.files.map((f,i)=>`<option value="${i}">${escape(f.file.name)}</option>`).join('')}</select></div><div id="fk-original-view"></div>`;
   async function showOriginal(){await viewer(root.querySelector('#fk-original-view'),state.files[originalIndex].data,'Original',!done&&flipkart);}
   root.querySelector('#fk-source').onchange=e=>{originalIndex=Number(e.target.value);showOriginal();};showOriginal();
  }
  if(done){
   const select=root.querySelector('#fk-output');
   const show=()=>{
    const index=Number(select.value),preview=result.previews[index];
    if(!flipkart){
     const download=root.querySelector('#amazon-download-pdf');
     download.href=previewUrls[index];download.download=preview.name;
     root.querySelector('#amazon-print').href=previewUrls[index];
    }
    return viewer(root.querySelector('#fk-processed'),preview.data,'Processed',false);
   };
   select.onchange=show;show();
  }
 }
 async function viewer(host,data,title,draw){
  if(!host)return;host.cleanupViewer?.();const token={};host.viewerToken=token;
  host.innerHTML=`<div class="fk-viewer"><div class="fk-viewer-toolbar"><strong>${title}</strong><button type="button" data-prev aria-label="Previous ${title.toLowerCase()} page">‹</button><span data-position>Loading…</span><button type="button" data-next aria-label="Next ${title.toLowerCase()} page">›</button><label>Zoom <select data-zoom><option value="0.7">70%</option><option value="1" selected>100%</option><option value="1.5">150%</option><option value="2">200%</option></select></label></div><div class="fk-canvas-scroll"><div class="fk-canvas-wrap"><canvas aria-label="${title} PDF page"></canvas><svg class="fk-crop-overlay" aria-hidden="true"></svg></div></div><p data-view-error role="status"></p></div>`;
  let doc,page=1,renderTask=null,resizeObserver=null;const canvas=host.querySelector('canvas'),overlay=host.querySelector('svg'),wrap=host.querySelector('.fk-canvas-wrap');
  overlay.style.pointerEvents='none';
  if(draw){const mode=root.querySelector('#fk-draw-mode');const update=()=>overlay.style.pointerEvents=mode.value?'auto':'none';mode.onchange=update;update();}
  const alive=()=>!disposed&&host.isConnected&&host.viewerToken===token;
  const cleanup=()=>{resizeObserver?.disconnect();renderTask?.cancel();doc?.destroy().catch(()=>{});};host.cleanupViewer=cleanup;viewers.push(cleanup);
  function showBoxes(){overlay.innerHTML='';if(!draw)return;for(const [id,color] of [['manualLabels','#2379cf'],['manualInvoices','#e58a27']]){try{for(const b of JSON.parse(options[id]||'[]'))overlay.insertAdjacentHTML('beforeend',`<rect x="${Number(b.left)}%" y="${Number(b.top)}%" width="${Number(b.width)}%" height="${Number(b.height)}%" fill="${color}22" stroke="${color}" stroke-width="2"/>`);}catch{}}}
  async function paint(){
   try{renderTask?.cancel();if(!alive())return;const p=await doc.getPage(page),zoom=Number(host.querySelector('[data-zoom]').value),base=p.getViewport({scale:1}),view=p.getViewport({scale:Math.min(1.5,Math.max(200,Math.min(440,host.clientWidth-34))/base.width)*zoom});canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);wrap.style.width=canvas.width+'px';wrap.style.height=canvas.height+'px';overlay.setAttribute('viewBox',`0 0 ${canvas.width} ${canvas.height}`);renderTask=p.render({canvasContext:canvas.getContext('2d'),viewport:view,background:'white'});await renderTask.promise;if(!alive())return;host.querySelector('[data-position]').textContent=`${page} / ${doc.numPages}`;host.querySelector('[data-prev]').disabled=page===1;host.querySelector('[data-next]').disabled=page===doc.numPages;showBoxes();}
   catch(e){if(alive()&&e.name!=='RenderingCancelledException')host.querySelector('[data-view-error]').textContent='Preview unavailable: '+e.message;}
  }
  host.querySelector('[data-prev]').onclick=()=>{if(doc&&page>1){page--;paint();}};host.querySelector('[data-next]').onclick=()=>{if(doc&&page<doc.numPages){page++;paint();}};host.querySelector('[data-zoom]').onchange=paint;
  if(draw){let start=null;const point=e=>{const b=wrap.getBoundingClientRect();return{x:Math.max(0,Math.min(100,(e.clientX-b.left)/b.width*100)),y:Math.max(0,Math.min(100,(e.clientY-b.top)/b.height*100))};};
   overlay.onpointerdown=e=>{if(!root.querySelector('#fk-draw-mode').value)return;e.preventDefault();start=point(e);overlay.setPointerCapture(e.pointerId);};
   overlay.onpointerup=e=>{if(!start)return;const end=point(e),b={left:Math.min(start.x,end.x),top:Math.min(start.y,end.y),width:Math.abs(start.x-end.x),height:Math.abs(start.y-end.y)};start=null;if(b.width<1||b.height<1)return;const id=root.querySelector('#fk-draw-mode').value;let list=[];try{list=JSON.parse(options[id]||'[]');}catch{}list.push(Object.fromEntries(Object.entries(b).map(([k,v])=>[k,Math.round(v*100)/100])));options[id]=JSON.stringify(list);root.querySelector('#'+id).value=options[id];state.fkAnalysis=null;showBoxes();};
  }
  try{doc=await loadRendered(data);if(!alive()){cleanup();return;}await paint();if(typeof ResizeObserver!=='undefined'){let width=host.clientWidth;resizeObserver=new ResizeObserver(()=>{if(width!==host.clientWidth){width=host.clientWidth;paint();}});resizeObserver.observe(host);}}catch(e){if(alive())host.querySelector('[data-view-error]').textContent='Preview unavailable: '+e.message;}
 }
 return ()=>{disposed=true;viewers.forEach(fn=>fn());previewUrls.forEach(url=>URL.revokeObjectURL(url));};
}
