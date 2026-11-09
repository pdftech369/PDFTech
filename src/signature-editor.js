import { storeSelectedFiles } from './upload-storage.js';
const loadRendered=async(...args)=>(await import('./pdf-engine.js')).loadRendered(...args);

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function signatureEditor(root,item,options,loadPdf=loadRendered){
 let disposed=false,doc,renderTask,sequence=0,selected=-1,placing=false,assetSequence=0,loadSequence=0,loadController;
 let previewState='loading',previewError='';
 let pageNumber=options.signaturePage||1,pageWidth=1,pageHeight=1;
 const placements=options.signaturePlacements??=[];
 root.innerHTML=`<div class="sign-builder">
 <div class="sign-modes" role="group" aria-label="Signature source"><button type="button" data-mode="draw" aria-pressed="true">Draw</button><button type="button" data-mode="type" aria-pressed="false">Type</button><button type="button" data-mode="upload" aria-pressed="false">Upload image</button></div>
 <div data-panel="draw"><label for="signature">Draw your signature</label><canvas id="signature" width="800" height="220" aria-label="Draw your signature with a mouse, finger, or stylus"></canvas><div class="sign-buttons"><button type="button" id="sign-use-drawing" class="button secondary">Use drawing</button><button type="button" id="sign-clear-drawing">Clear drawing</button></div></div>
 <div data-panel="type" hidden><label for="sign-name">Type your signature</label><input id="sign-name" type="text" maxlength="80" autocomplete="off" placeholder="Your name"><label for="sign-font">Signature style</label><select id="sign-font"><option value="cursive">Handwritten</option><option value="serif">Classic italic</option><option value="sans-serif">Simple italic</option></select><button type="button" id="sign-use-name" class="button secondary">Use typed signature</button></div>
 <div data-panel="upload" hidden><label for="sign-image">Upload a signature image</label><input id="sign-image" type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg"><p>PNG or JPG, up to 5 MB. Transparent PNG works best.</p></div>
 <div class="sign-asset"><img id="sign-asset" alt="Current signature" hidden><button type="button" id="sign-place" class="button secondary" disabled>Place signature</button><button type="button" id="sign-retry" class="button secondary" hidden>Retry PDF preview</button><span id="sign-status" role="status" aria-live="polite">Loading the PDF preview. You can create a signature while waiting.</span></div></div>
 <div class="sign-toolbar"><button type="button" id="sign-prev" class="button secondary" aria-label="Previous signature page">Previous</button><label for="sign-page">Page</label><input id="sign-page" type="number" min="1" max="${item.count}" value="${pageNumber}"><span>of ${item.count}</span><button type="button" id="sign-next" class="button secondary" aria-label="Next signature page">Next</button></div>
 <p class="settings-note">Click “Place signature”, then click anywhere on the PDF. Drag a placed signature to move it; drag its corner to resize. Arrow keys move the selected signature.</p>
 <div id="sign-stage" class="sign-stage" aria-label="Signature placement preview"><canvas id="sign-page-canvas" aria-label="PDF page preview"></canvas><div id="sign-layer" class="sign-layer"></div></div>
 <div class="sign-controls"><div><label for="sign-width">Signature width (% of page)</label><input id="sign-width" type="range" min="2" max="100" step="0.5" value="25" disabled></div><div><label for="sign-x">Left (%)</label><input id="sign-x" type="number" min="0" max="100" step="0.1" disabled></div><div><label for="sign-y">Top (%)</label><input id="sign-y" type="number" min="0" max="100" step="0.1" disabled></div><button type="button" id="sign-remove" class="button secondary" disabled>Remove selected</button></div>
 <div id="sign-list" class="sign-list" role="group" aria-label="Placed signatures"></div><p class="settings-note">This adds visual signatures. It does not create a certificate-based digital signature.</p>`;
 const find=id=>root.querySelector('#'+id),status=find('sign-status'),stage=find('sign-stage'),layer=find('sign-layer'),pageCanvas=find('sign-page-canvas'),drawing=find('signature'),ctx=drawing.getContext('2d');
 const message=text=>{if(!disposed)status.textContent=text;};
 const current=()=>placements[selected];
 function ready(){find('sign-place').disabled=previewState!=='ready'||!options.signature;find('sign-retry').hidden=previewState!=='error';}
 function readinessMessage(){message(previewState==='error'?previewError:previewState==='loading'?(options.signature?'Signature saved. Waiting for the PDF preview to load…':'Loading the PDF preview. You can create a signature while waiting.'):options.signature?'Signature ready. Click Place signature, then click the PDF.':'Create a signature, then place it on the page.');}
 function failPreview(error){previewState='error';previewError=`PDF preview unavailable: ${error.message||'Could not load the PDF.'} Keep the local server running and click Retry PDF preview.`;stage.classList.remove('loading');layer.hidden=true;ready();readinessMessage();}
 function controls(){const p=current(),valid=!!p&&p.page===pageNumber;for(const id of ['sign-width','sign-x','sign-y','sign-remove'])find(id).disabled=!valid;if(valid){find('sign-width').value=p.width*100;find('sign-x').value=(p.x*100).toFixed(1);find('sign-y').value=(p.y*100).toFixed(1);}}
 function update(){
  if(disposed)return;layer.replaceChildren();find('sign-list').replaceChildren();
  placements.forEach((p,index)=>{
   const entry=document.createElement('button');entry.type='button';entry.textContent=`Signature ${index+1} · page ${p.page}`;entry.setAttribute('aria-pressed',String(index===selected));entry.onclick=()=>{selected=index;pageNumber=p.page;showPage();};find('sign-list').append(entry);
   if(p.page!==pageNumber)return;
   const el=document.createElement('div');el.className='sign-placement'+(index===selected?' selected':'');el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',`Signature ${index+1} on page ${p.page}. Arrow keys move; Delete removes.`);
   Object.assign(el.style,{left:p.x*100+'%',top:p.y*100+'%',width:p.width*100+'%',height:p.height*100+'%'});
   const img=document.createElement('img');img.src=p.signature;img.alt='';img.draggable=false;el.append(img);
   const handle=document.createElement('span');handle.className='sign-resize';handle.setAttribute('aria-hidden','true');el.append(handle);
   el.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation();placing=false;stage.classList.remove('placing');selected=index;const resize=e.target===handle,bounds=stage.getBoundingClientRect(),start={pointerX:e.clientX,pointerY:e.clientY,...p};el.setPointerCapture(e.pointerId);el.focus();
    layer.querySelectorAll('.sign-placement').forEach(node=>node.classList.toggle('selected',node===el));controls();
    el.onpointermove=event=>{const dx=(event.clientX-start.pointerX)/bounds.width,dy=(event.clientY-start.pointerY)/bounds.height;
     if(resize){const ratio=start.height/start.width,max=Math.min(1-start.x,(1-start.y)/ratio),w=clamp(start.width+Math.max(dx,dy/ratio),Math.min(.02,max),max);p.width=w;p.height=w*ratio;}
     else{p.x=clamp(start.x+dx,0,1-p.width);p.y=clamp(start.y+dy,0,1-p.height);}
     Object.assign(el.style,{left:p.x*100+'%',top:p.y*100+'%',width:p.width*100+'%',height:p.height*100+'%'});controls();
    };
    const end=()=>{el.onpointermove=null;el.onpointerup=null;el.onpointercancel=null;update();};el.onpointerup=end;el.onpointercancel=end;
   };
   el.onkeydown=e=>{if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();selected=index;remove();return;}const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(!directions[e.key])return;e.preventDefault();selected=index;const step=e.shiftKey?.05:.005;const [dx,dy]=directions[e.key];p.x=clamp(p.x+dx*step,0,1-p.width);p.y=clamp(p.y+dy*step,0,1-p.height);update();layer.querySelectorAll('.sign-placement')[placements.filter((p,i)=>p.page===pageNumber&&i<index).length]?.focus();};
   layer.append(el);
  });controls();
 }
 async function showPage(){
  const token=++sequence;renderTask?.cancel();pageNumber=clamp(pageNumber,1,item.count);options.signaturePage=pageNumber;find('sign-page').value=pageNumber;find('sign-prev').disabled=pageNumber===1;find('sign-next').disabled=pageNumber===item.count;
  previewState='loading';layer.hidden=true;stage.classList.add('loading');placing=false;stage.classList.remove('placing');ready();readinessMessage();
  try{if(!doc)return;const page=await doc.getPage(pageNumber);if(disposed||token!==sequence)return;const base=page.getViewport({scale:1}),scale=Math.min(1.7,1200/base.width,Math.sqrt(3000000/(base.width*base.height))),view=page.getViewport({scale});pageWidth=base.width;pageHeight=base.height;pageCanvas.width=Math.ceil(view.width);pageCanvas.height=Math.ceil(view.height);stage.style.aspectRatio=`${view.width} / ${view.height}`;
   renderTask=page.render({canvasContext:pageCanvas.getContext('2d'),viewport:view,background:'white'});const task=renderTask;let timer;
   try{await Promise.race([task.promise,new Promise((_,reject)=>{timer=setTimeout(()=>{reject(new Error('Rendering the page timed out.'));task.cancel();},30000);})]);}finally{clearTimeout(timer);}
   if(disposed||token!==sequence)return;previewState='ready';layer.hidden=false;stage.classList.remove('loading');update();ready();readinessMessage();
  }catch(e){if(e.name!=='RenderingCancelledException'&&!disposed&&token===sequence)failPreview(e);}
 }
 function installAsset(canvas){
  const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);let left=canvas.width,top=canvas.height,right=-1,bottom=-1;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(pixels.data[(y*canvas.width+x)*4+3]>10){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
  if(right<left)throw new Error('Create a signature before using it.');
  const asset=document.createElement('canvas');asset.width=right-left+1;asset.height=bottom-top+1;asset.getContext('2d').drawImage(canvas,left,top,asset.width,asset.height,0,0,asset.width,asset.height);
  options.signature=asset.toDataURL('image/png');options.signatureAssetWidth=asset.width;options.signatureAssetHeight=asset.height;const preview=find('sign-asset');preview.src=options.signature;preview.hidden=false;ready();readinessMessage();
 }
 find('sign-use-name').onclick=()=>{try{const value=find('sign-name').value.trim();if(!value)throw new Error('Type your name first.');const canvas=document.createElement('canvas');canvas.width=800;canvas.height=160;const c=canvas.getContext('2d');c.fillStyle='#172844';c.font=`italic 64px ${find('sign-font').value}`;c.fillText(value,15,105,770);installAsset(canvas);}catch(e){message(e.message);}};
 find('sign-use-drawing').onclick=()=>{try{installAsset(drawing);}catch(e){message(e.message);}};
 find('sign-clear-drawing').onclick=()=>ctx.clearRect(0,0,drawing.width,drawing.height);
 ctx.strokeStyle='#172844';ctx.fillStyle='#172844';ctx.lineWidth=3.5;ctx.lineCap=ctx.lineJoin='round';let drawingNow=false;
 const drawPoint=e=>{const r=drawing.getBoundingClientRect();return{x:(e.clientX-r.left)*drawing.width/r.width,y:(e.clientY-r.top)*drawing.height/r.height};};
 drawing.onpointerdown=e=>{e.preventDefault();drawingNow=true;drawing.setPointerCapture(e.pointerId);const p=drawPoint(e);ctx.beginPath();ctx.arc(p.x,p.y,1.75,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(p.x,p.y);};drawing.onpointermove=e=>{if(!drawingNow)return;const p=drawPoint(e);ctx.lineTo(p.x,p.y);ctx.stroke();};drawing.onpointerup=drawing.onpointercancel=()=>drawingNow=false;
 find('sign-image').onchange=async e=>{
  const file=e.target.files[0],token=++assetSequence;if(!file)return;
  try{if(!file.size||file.size>5*1024*1024)throw new Error('Use a PNG or JPG smaller than 5 MB.');const data=new Uint8Array(await file.arrayBuffer());if(!(data[0]===137&&data[1]===80&&data[2]===78&&data[3]===71)&&!(data[0]===255&&data[1]===216))throw new Error('Use a PNG or JPG image.');
   const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});try{if(bitmap.width*bitmap.height>20000000)throw new Error('Use an image below 20 megapixels.');if(disposed||token!==assetSequence)return;await storeSelectedFiles([{file}],'sign-pdf');if(disposed||token!==assetSequence)return;const scale=Math.min(1,800/bitmap.width,400/bitmap.height),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);installAsset(c);}finally{bitmap.close();}
  }catch(error){message(error.message);}finally{if(!disposed)e.target.value='';}
 };
 root.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{root.querySelectorAll('[data-panel]').forEach(panel=>panel.hidden=panel.dataset.panel!==button.dataset.mode);root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));});
 find('sign-place').onclick=()=>{if(!options.signature||previewState!=='ready')return;placing=true;stage.classList.add('placing');message('Click the page to place your signature.');};
 layer.onpointerdown=e=>{
  if(e.target!==layer)return;if(!placing){selected=-1;update();return;}if(placements.length>=100){message('Use up to 100 signatures per document.');return;}
  const bounds=stage.getBoundingClientRect(),ratio=(options.signatureAssetHeight/options.signatureAssetWidth)*(pageWidth/pageHeight),width=Math.min(.25,.8/ratio),height=width*ratio;
  const p={page:pageNumber,x:clamp((e.clientX-bounds.left)/bounds.width-width/2,0,1-width),y:clamp((e.clientY-bounds.top)/bounds.height-height/2,0,1-height),width,height,signature:options.signature};placements.push(p);selected=placements.length-1;placing=false;stage.classList.remove('placing');update();message('Signature placed. Drag it to move or resize it.');
 };
 function remove(){if(selected<0)return;placements.splice(selected,1);selected=-1;update();message('Signature removed.');}
 find('sign-remove').onclick=remove;
 find('sign-width').oninput=e=>{const p=current();if(!p)return;const ratio=p.height/p.width,max=Math.min(1-p.x,(1-p.y)/ratio);p.width=clamp(Number(e.target.value)/100,Math.min(.02,max),max);p.height=p.width*ratio;update();};
 for(const key of ['x','y'])find('sign-'+key).oninput=e=>{const p=current(),v=Number(e.target.value);if(!p||!Number.isFinite(v))return;p[key]=clamp(v/100,0,1-p[key==='x'?'width':'height']);update();};
 find('sign-page').onchange=e=>{const n=Number(e.target.value);if(!Number.isInteger(n)||n<1||n>item.count){e.target.value=pageNumber;message(`Choose a page from 1 to ${item.count}.`);return;}pageNumber=n;showPage();};find('sign-prev').onclick=()=>{pageNumber--;showPage();};find('sign-next').onclick=()=>{pageNumber++;showPage();};
 if(options.signature){find('sign-asset').src=options.signature;find('sign-asset').hidden=false;}
 async function startPreview(){
  const token=++loadSequence;loadController?.abort();renderTask?.cancel();if(doc)doc.destroy().catch(()=>{});doc=null;
  loadController=new AbortController();previewState='loading';stage.classList.add('loading');layer.hidden=true;ready();readinessMessage();
  try{const loaded=await loadPdf(item.data,{signal:loadController.signal});if(disposed||token!==loadSequence){loaded.destroy();return;}doc=loaded;await showPage();}
  catch(error){if(!disposed&&token===loadSequence)failPreview(error);}
 }
 find('sign-retry').onclick=startPreview;
 update();startPreview();
 return()=>{disposed=true;sequence++;loadSequence++;assetSequence++;loadController?.abort();renderTask?.cancel();if(doc)doc.destroy().catch(()=>{});};
}
