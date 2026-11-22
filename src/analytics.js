// Optional analytics is loaded only after a visitor grants consent.
const id=document.querySelector('meta[name="pdftech-analytics-id"]')?.content;
const key='pdftech-analytics-consent-v3';
const choices=document.getElementById('privacy-choices');
let choice=null,loaded=false,clarityLoaded=false,panel,lastLocation='';
try{
 choice=localStorage.getItem(key);
 if(!choice&&(localStorage.getItem('pdftech-analytics-consent-v2')??localStorage.getItem('pdftech-analytics-consent'))==='denied')choice='denied';
}catch{}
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
  if(clarityLoaded){
   window.clarity('consentv2',{analytics_Storage:'denied',ad_Storage:'denied'});
   window.clarity('stop');
   clarityLoaded=false;
  }
 }
}
function enable(){
 if(!clarityLoaded){
  clarityLoaded=true;
  const config={projectId:'zh123f7tuo',upload:'https://b.clarity.ms/collect',track:true,content:true};
  if(!window.clarity){
   window.clarity=function(){(window.clarity.q=window.clarity.q||[]).push(arguments);};
   // The hosted tag injects its runtime without CORS, which require-corp blocks.
   const script=document.createElement('script');
   script.async=true;
   script.crossOrigin='anonymous';
   script.src='https://scripts.clarity.ms/0.8.79-beta/clarity.js';
   document.head.append(script);
  }
  window.clarity('start',config);
  window.clarity('consentv2',{analytics_Storage:'granted',ad_Storage:'denied'});
 }
 if(!id)return;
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
 panel.innerHTML='<p>May PDFTech record your IP address, approximate region, tool used, and time of use, and use Microsoft Clarity'+(id?' and Google Analytics':'')+' to understand site usage? You can decline and use every tool. <a href="/privacy-policy">Privacy policy</a></p><div class="consent-actions"><button type="button" data-choice="denied">Decline analytics</button><button type="button" data-choice="granted">Allow analytics</button></div>';
 panel.querySelectorAll('[data-choice]').forEach(button=>button.onclick=()=>setChoice(button.dataset.choice));document.body.append(panel);
}
if(choices){choices.hidden=false;choices.onclick=showChoices;}
if(choice==='granted')enable();else if(choice!=='denied')showChoices();
if(id)window.addEventListener('pdftech:pageview',pageView);
window.addEventListener('pdftech:tool-complete',({detail:tool})=>{
 if(choice!=='granted')return;
 void fetch('/api/tool-usage/'+encodeURIComponent(tool),{method:'POST',keepalive:true}).catch(()=>{});
});
