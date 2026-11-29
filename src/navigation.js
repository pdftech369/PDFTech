import { toolSlug } from './urls.js';
import { toolIcon } from './tool-icons.js';
import { tools } from './tools.js';

export function mountNavigation(){
 const navWrap=document.querySelector('.header .nav-wrap');
 const mobileNavigation=navWrap.querySelector('.mobile-site-nav');
 const mobileMenu=document.getElementById('mobile-nav-menu');
 const shippingMenu=document.getElementById('shipping-menu');
 const mobileTrigger=document.getElementById('mobile-menu');
 const shippingTrigger=document.getElementById('shipping-menu-button');
 const mobileShippingTrigger=document.getElementById('mobile-shipping');

 for(const link of document.querySelectorAll('.desktop-nav > a'))mobileNavigation.append(link.cloneNode(true));
 shippingMenu.innerHTML=tools.filter(tool=>tool.category==='Shipping labels').map(tool=>
  `<a href="/${toolSlug(tool.id)}">${toolIcon(tool)}<span>${tool.name}</span></a>`
 ).join('');

 const triggers=[
  [mobileTrigger,mobileMenu,navWrap],
  [shippingTrigger,shippingMenu,shippingTrigger.parentElement],
  [mobileShippingTrigger,shippingMenu,navWrap]
 ];
 function closeMenu(){
  for(const popup of [mobileMenu,shippingMenu]){
   popup.hidden=true;
   popup.classList.remove('mobile-open');
  }
  for(const [trigger] of triggers)trigger.setAttribute('aria-expanded','false');
  mobileTrigger.setAttribute('aria-label','Open main menu');
 }
 for(const [trigger,popup,anchor] of triggers)trigger.onclick=()=>{
  const open=popup.hidden;
  closeMenu();
  if(!open)return;
  anchor.append(popup);
  popup.hidden=false;
  popup.classList.toggle('mobile-open',anchor===navWrap);
  trigger.setAttribute('aria-expanded','true');
  if(trigger===mobileTrigger)mobileTrigger.setAttribute('aria-label','Close main menu');
 };
 for(const popup of [mobileMenu,shippingMenu])popup.addEventListener('click',event=>{
  if(event.target.closest('a'))closeMenu();
 });
 document.addEventListener('click',event=>{
  if(!event.target.closest('.nav-menu,.tools-menu,#mobile-menu,#mobile-shipping'))closeMenu();
 });
 document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
 window.matchMedia?.('(max-width: 700px)').addEventListener('change',closeMenu);
 return closeMenu;
}
