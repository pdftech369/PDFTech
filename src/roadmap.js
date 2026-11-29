const markets={
 amazon:{name:'Amazon',color:'#ff9900',labels:24},
 flipkart:{name:'Flipkart',color:'#2874f0',labels:36},
 meesho:{name:'Meesho',color:'#9f2089',labels:18}
};
const batch=document.getElementById('batch-demo');
const view=batch.querySelector('[data-batch-view]');
const status=batch.querySelector('[data-batch-status]');
const detect=batch.querySelector('[data-detect]');
const clear=batch.querySelector('[data-clear]');
const addButtons=[...batch.querySelectorAll('[data-add]')];
const filenames=[];
let nextFile=1,timer,sorted=false;

function render(){
 const busy=timer!==undefined;
 detect.disabled=busy||filenames.length===0;
 clear.disabled=filenames.length===0;
 for(const button of addButtons)button.disabled=busy||filenames.length>=12;
 detect.textContent=busy?'Detecting…':sorted?'Show batch again':'Detect marketplaces';
 if(filenames.length===0){
  view.innerHTML='<p class="roadmap-empty">Your batch is empty. Add a sample PDF above.</p>';
  return;
 }
 const fileList=files=>files.map(file=>`<span>${file.name}</span>`).join('');
 const cards=sorted?Object.entries(markets).map(([key,market])=>{
  const files=filenames.filter(file=>file.market===key);
  if(!files.length)return '';
  return `<div class="roadmap-batch-item" style="--market-color:${market.color}"><strong>${market.name}</strong><small>${files.length*market.labels} labels · sample output</small>${fileList(files)}<small>${key}_labels_4x6.pdf</small></div>`;
 }).join(''):filenames.map(file=>`<div class="roadmap-batch-item"><strong>${file.name}</strong><small>${busy?'Checking marketplace…':'Marketplace unknown'}</small></div>`).join('');
 view.innerHTML=`<div class="roadmap-batch-grid">${cards}</div>`;
}
batch.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button)return;
 if(button.dataset.add){
  const keys=button.dataset.add==='mixed'?['meesho','amazon','flipkart','amazon','meesho','flipkart']:[button.dataset.add];
  for(const key of keys.slice(0,12-filenames.length)){
   filenames.push({market:key,name:`sample_labels_${String(nextFile++).padStart(3,'0')}.pdf`});
  }
  sorted=false;
  status.textContent=`${filenames.length} sample PDFs ready.`;
 }else if(button===clear){
  clearTimeout(timer);
  timer=undefined;
  filenames.length=0;
  sorted=false;
  status.textContent='Sample batch cleared.';
 }else if(button===detect){
  if(sorted){
   sorted=false;
   status.textContent='Showing the original sample batch.';
  }else{
   status.textContent='Checking sample PDFs…';
   timer=setTimeout(()=>{
    timer=undefined;
    sorted=true;
    status.textContent='Sample PDFs grouped by marketplace.';
    render();
   },window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:700);
  }
 }
 render();
});
render();

const comparison=document.querySelector('.roadmap-compare');
const slider=document.getElementById('roadmap-comparison');
const move=()=>comparison.style.setProperty('--compare',`${slider.value}%`);
slider.addEventListener('input',move);
comparison.addEventListener('pointerdown',event=>{
 if(event.pointerType!=='mouse'||event.button!==0)return;
 comparison.setPointerCapture(event.pointerId);
 updateComparison(event);
});
comparison.addEventListener('pointermove',event=>{
 if(comparison.hasPointerCapture(event.pointerId))updateComparison(event);
});
function updateComparison(event){
 const {left,width}=comparison.getBoundingClientRect();
 slider.value=Math.round((event.clientX-left)/width*100);
 move();
}
