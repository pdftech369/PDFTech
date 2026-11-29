import * as layout from './home-v2-markup.js';
import { HomeDesign } from './home-v2-model.js';

export function homeMarkup(design=new HomeDesign()){
 const data=design.renderVals();
 return `<div class="home-v2">
 <link rel="stylesheet" href="/home-v2.css">
 ${layout.hero(data)}
 ${layout.tapes(data)}
 <div id="shipping-labels">${layout.sample(data)}</div>
 <div id="how-it-works">${layout.features(data)}</div>
 ${layout.calculator(data)}
 ${layout.privacy()}
 <div id="all-tools">${layout.catalog(data)}</div>
 ${layout.comparison(data)}
 ${layout.faq(data)}
 ${layout.cta()}
 </div>`;
}

export const homeHtml=()=>homeMarkup();

export function mountHome(main,refreshIcons){
 const design=new HomeDesign(),s=design.state;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(reduced)s.playing=false;
 main.innerHTML=homeMarkup(design);
 const root=main.querySelector('.home-v2');
 const fragment=html=>{
  const template=document.createElement('template');
  template.innerHTML=html.trim();
  return template.content;
 };
 function update(name,focus){
  const selector=`[data-home-section="${name}"]`;
  const section=root.querySelector(selector);
  section.replaceWith(fragment(layout[name](design.renderVals())).querySelector(selector));
  if(focus)root.querySelector(focus)?.focus({preventScroll:true});
 }
 function catalog(){
  const next=fragment(layout.catalog(design.renderVals()));
  for(const button of root.querySelectorAll('[data-category]')){
   const match=[...next.querySelectorAll('[data-category]')].find(el=>el.dataset.category===button.dataset.category);
   button.setAttribute('aria-pressed',match.getAttribute('aria-pressed'));
   button.style.cssText=match.style.cssText;
  }
  for(const selector of ['#tool-grid','[data-tool-count]','[data-empty-tools]','[data-collapse-catalog]']){
   root.querySelector(selector).replaceWith(next.querySelector(selector));
  }
  refreshIcons();
 }
 let sampleTimer;
 function animateSample(){
  clearTimeout(sampleTimer);
  if(reduced||s.phase===3)return;
  sampleTimer=setTimeout(()=>{
   const focus=document.activeElement;
   if(focus?.closest('#crop')&&!focus.matches('[data-market]')){
    sampleTimer=setTimeout(animateSample,500);
    return;
   }
   s.phase++;
   update('sample',focus?.matches('[data-market]')?`[data-market="${s.mp}"]`:null);
   animateSample();
  },[1100,1500,1100][s.phase]);
 }
 root.addEventListener('click',event=>{
  if(event.target.closest('[data-open-catalog]')){
   s.cat='All tools';
   s.q='';
   s.expanded=true;
   root.querySelector('#tool-search').value='';
   catalog();
   return;
  }
  const button=event.target.closest('button');
  if(!button)return;
  if(button.matches('[data-market]')){
   s.mp=button.dataset.market;
   s.phase=reduced?3:0;
   update('sample',`[data-market="${s.mp}"]`);
   animateSample();
  }else if(button.matches('[data-feature]')){
   s.tab=Number(button.dataset.feature);
   update('features',`[data-feature="${s.tab}"]`);
  }else if(button.matches('[data-play]')){
   s.playing=!s.playing;
   update('features','[data-play]');
  }else if(button.matches('[data-faq]')){
   const index=Number(button.dataset.faq);
   s.faq=s.faq===index?-1:index;
   update('faq',`[data-faq="${index}"]`);
  }else if(button.matches('[data-category]')){
   s.cat=button.dataset.category;
   catalog();
  }else if(button.matches('[data-show-all],[data-show-fewer]')){
   const firstHidden=Array.from(root.querySelectorAll('#tool-grid .tool-card')).findIndex(card=>!card.getClientRects().length);
   const visibleCount=firstHidden<0?root.querySelectorAll('#tool-grid .tool-card').length:firstHidden;
   s.expanded=button.matches('[data-show-all]');
   catalog();
   const focus=s.expanded?root.querySelectorAll('#tool-grid .tool-card')[visibleCount]:root.querySelector('[data-show-all]');
   (focus??root.querySelector('#tool-search')).focus();
  }else if(button.id==='reset-search'){
   s.cat='All tools';
   s.q='';
   s.expanded=false;
   const input=root.querySelector('#tool-search');
   input.value='';
   catalog();
   input.focus();
  }
 });
 root.querySelector('#tool-search').addEventListener('input',event=>{
  s.q=event.target.value;
  catalog();
 });
 root.querySelector('#home-orders').addEventListener('input',event=>{
  s.orders=Number(event.target.value);
  const next=fragment(layout.calculator(design.renderVals()));
  for(const selector of ['[data-order-value]','[data-order-results]']){
   root.querySelector(selector).replaceWith(next.querySelector(selector));
  }
 });
 root.addEventListener('animationend',event=>{
  if(event.target.matches('[data-feature-progress]')&&s.playing&&!root.querySelector('#how').contains(document.activeElement)){
   s.tab=(s.tab+1)%5;
   update('features');
  }
 });
 let tutorialTimer;
 if(typeof window.ResizeObserver==='function'){
  design.heroCv={current:root.querySelector('[data-hero-art]')};
  design.calcCv={current:root.querySelector('[data-calculator-art]')};
  design.initHero();
  design.initCalc();
  if(!reduced){
   const bar=root.querySelector('[data-tutorial-progress]');
   const number=root.querySelector('[data-tutorial-number]');
   const steps=root.querySelectorAll('[data-tutorial-step]');
   tutorialTimer=setInterval(()=>{
    const ms=bar.getAnimations?.()[0]?.currentTime??0;
    const f=(ms%12000)/12000,step=f<.3?0:f<.42?1:f<.75?2:3;
    if(step===s.tut)return;
    s.tut=step;
    number.textContent=step+1;
    for(const [i,element] of steps.entries()){
     element.style.background=i===step?'#fdeceb':'transparent';
     element.firstElementChild.style.background=i===step?'#c7302b':i<step?'#141414':'#ece9e3';
     element.firstElementChild.style.color=i<=step?'#fff':'#5c5a55';
    }
   },150);
  }
 }
 refreshIcons();
 return ()=>{
  clearTimeout(sampleTimer);
  clearInterval(tutorialTimer);
  for(const cleanup of design.cleanups)cleanup();
 };
}
