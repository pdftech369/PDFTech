// Optional analytics is loaded only after a visitor grants consent.
const id=document.querySelector('meta[name="pdftech-analytics-id"]')?.content;
const key='pdftech-analytics-consent';
const choices=document.getElementById('privacy-choices');
let choice=null,loaded=false,panel,lastLocation='';
try{choice=localStorage.getItem(key);}catch{}
function setChoice(value){
 choice=value;try{localStorage.setItem(key,value);}catch{}
 if(panel){panel.remove();panel=null;}
 if(value==='granted')enable();
 else{
  if(loaded){window['ga-disable-'+id]=true;window.gtag?.('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});}
  // Remove GA cookies set on this host or its parent domain when consent is withdrawn.
  for(const cookie of document.cookie.split(';')){
   const name=cookie.split('=')[0].trim();if(!/^_ga(?:_|$)|^_gid$|^_gat/.test(name))continue;
   const domains=[null,location.hostname,'.'+location.hostname];
   for(let i=1;i<location.hostname.split('.').length-1;i++)domains.push('.'+location.hostname.split('.').slice(i).join('.'));
   for(const domain of domains)document.cookie=`${name}=; Max-Age=0; Path=/; SameSite=Lax${domain?'; Domain='+domain:''}`;
  }
 }
}
function enable(){
 window['ga-disable-'+id]=false;
 if(loaded){window.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});return;}
 loaded=true;window.dataLayer=window.dataLayer||[];
 window.gtag=function(){window.dataLayer.push(arguments);};
 window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 window.gtag('js',new Date());
 // Do not transmit query strings, fragments, filenames, passwords or file contents.
 window.gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
 const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);document.head.append(script);
 pageView();
}
function pageView(){
 const pageLocation=location.origin+location.pathname;
 if(choice!=='granted'||!loaded||lastLocation===pageLocation)return;
 lastLocation=pageLocation;
 window.gtag('event','page_view',{page_location:pageLocation,page_title:document.title,page_referrer:document.referrer?new URL(document.referrer).origin:''});
}
function showChoices(){
 if(panel)return;panel=document.createElement('section');panel.className='consent-panel';panel.setAttribute('role','region');panel.setAttribute('aria-label','Optional analytics');
 panel.innerHTML='<p>May PDFTech use Google Analytics to understand page visits? Document contents stay out of analytics. You can decline and use every tool. <a href="/privacy-policy">Privacy policy</a></p><div class="consent-actions"><button type="button" data-choice="denied">Decline analytics</button><button type="button" data-choice="granted">Allow analytics</button></div>';
 panel.querySelectorAll('[data-choice]').forEach(button=>button.onclick=()=>setChoice(button.dataset.choice));document.body.append(panel);
}
if(/^G-[A-Z0-9]+$/.test(id||'')){
 if(choices){choices.hidden=false;choices.onclick=showChoices;}
 if(choice==='granted')enable();else if(choice!=='denied')showChoices();
 window.addEventListener('pdftech:pageview',pageView);
}
