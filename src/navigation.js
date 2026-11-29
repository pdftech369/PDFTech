import { toolSlug } from './urls.js';
import { toolIcon } from './tool-icons.js';
import { tools } from './tools.js';

export function mountNavigation(){
 const mobileNavigation=document.querySelector('.mobile-site-nav');
 for(const link of document.querySelectorAll('.desktop-nav > a'))mobileNavigation.append(link.cloneNode(true));
 for(const kind of ['tools','shipping']){
  const menu=document.getElementById(kind+'-menu');
  const links=tools.filter(t=>(t.category==='Shipping labels')===(kind==='shipping')).map(t=>`<a href="/${toolSlug(t.id)}" style="color:${t.color}">${toolIcon(t)}<span style="color:var(--ink)">${t.name}</span></a>`).join('');
  menu.insertAdjacentHTML('beforeend',links);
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
 return closeMenu;
}
