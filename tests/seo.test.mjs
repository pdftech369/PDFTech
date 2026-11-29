import { movedPages, toolSlug } from '../src/urls.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { JSDOM } from 'jsdom';
import { tools } from '../src/tools.js';
import { posts } from '../src/blog-posts.mjs';
import { toolInfo } from '../src/tool-content.js';

const read=file=>readFileSync(file,'utf8');
const base='https://pdftech.in';
const xml=read('dist/sitemap.xml');
const urls=[...new JSDOM(xml,{contentType:'text/xml'}).window.document.querySelectorAll('loc')].map(node=>node.textContent);
const fileFor=path=>'dist'+(path==='/'?'':path)+'/index.html';

test('all canonical pages have valid metadata, content, structured data and internal links',()=>{
 const expected=['/',...tools.map(t=>'/'+toolSlug(t.id)),'/blog',...posts.map(p=>'/blog/'+p.slug),'/about','/contact','/privacy-policy','/terms','/faq','/roadmap'].map(path=>base+path);
 assert.deepEqual(urls,expected);
 assert.equal(new Set(urls).size,urls.length);
 assert.equal(read('sitemap.xml'),xml);assert.equal(read('src/sitemap.xml'),xml);
 const titles=new Set(),descriptions=new Set(),anchorIds=new Map();
 for(const url of urls){
  const path=new URL(url).pathname;
  const {window}=new JSDOM(read(fileFor(path)),{url});
  const doc=window.document;
  assert.equal(doc.querySelectorAll('h1').length,1,url);
  assert.equal(doc.querySelectorAll('body > .header').length,1,url);
  assert.equal(doc.querySelectorAll('footer').length,1,url);
  assert.ok(doc.querySelector('header .desktop-nav a[href="/#all-tools"]'),url);
  assert.ok(doc.querySelector('header #shipping-menu-button'),url);
  assert.ok(doc.querySelector('header a[href="/blog"]'),url);
  assert.ok(doc.querySelector('header a[href="/roadmap"]'),url);
  assert.ok(doc.querySelector('link[rel="stylesheet"][href="/styles.css"]'),url);
  assert.equal(doc.querySelectorAll('meta[charset]').length,1,url);
  const title=doc.title;assert.ok(title.length>10,url);assert.ok(!titles.has(title),'Duplicate title: '+title);titles.add(title);
  assert.equal(doc.querySelectorAll('link[rel="canonical"]').length,1,url);
  assert.equal(doc.querySelector('link[rel="canonical"]').href,url);
  const description=doc.querySelector('meta[name="description"]')?.content;
  assert.ok(description&&description.length>35,url);assert.ok(!descriptions.has(description),'Duplicate description: '+url);descriptions.add(description);
  assert.equal(doc.querySelector('meta[property="og:url"]').content,url);
  assert.equal(doc.querySelector('meta[property="og:title"]').content,title);
  assert.equal(doc.querySelector('meta[name="twitter:title"]').content,title);
  const preview=doc.querySelector('meta[property="og:image"]').content;
  const previewPath=new URL(preview);
  assert.equal(previewPath.origin,base);
  assert.equal(previewPath.pathname,'/social/'+(tools.find(t=>path==='/'+toolSlug(t.id))?.id||'pdftech')+'.jpg');
  assert.ok(existsSync('dist'+previewPath.pathname));
  assert.equal(doc.querySelector('meta[name="twitter:image"]').content,preview);
  assert.equal(doc.querySelector('meta[name="twitter:card"]').content,'summary_large_image');
  assert.ok(doc.querySelector('meta[property="og:image:alt"]').content);
  assert.ok(!/noindex/i.test(doc.querySelector('meta[name="robots"]')?.content||''),url);
  assert.equal(doc.querySelector('script[src*="googletagmanager"]'),null,'No analytics before consent');
  assert.ok(doc.querySelector('a[href="/contact"]'),url);
  const graphs=[...doc.querySelectorAll('script[type="application/ld+json"]')].flatMap(node=>{
   const schema=JSON.parse(node.textContent);assert.equal(schema['@context'],'https://schema.org');return schema['@graph']||[schema];
  });
  assert.equal(graphs.filter(node=>node['@type']==='Organization').length,1,url);
  for(const faq of graphs.filter(node=>node['@type']==='FAQPage'))for(const item of faq.mainEntity){
   assert.ok(doc.body.textContent.includes(item.name),url+' FAQ question');
   assert.ok(doc.body.textContent.includes(item.acceptedAnswer.text),url+' FAQ answer');
  }
  for(const link of doc.querySelectorAll('a[href],link[rel="stylesheet"],script[src]')){
   const href=link.href||link.src;
   const target=new URL(href,url);if(target.origin!==base)continue;
   assert.ok(!target.pathname.includes('/dist/')&&!target.hash.startsWith('#tool='),href);
   assert.ok(!Object.hasOwn(movedPages,target.pathname.slice(1)),url+' â†’ legacy URL '+href);
   const local=resolve('dist','.'+decodeURIComponent(target.pathname));
   assert.ok(local.startsWith(resolve('dist')+sep)||local===resolve('dist'),href);
   assert.ok(existsSync(local),url+' → '+href);
   if(statSync(local).isDirectory())assert.ok(existsSync(resolve(local,'index.html')),href);
   if(target.hash){
    if(!anchorIds.has(target.pathname)){
     const destination=target.pathname===path?doc:new JSDOM(read(fileFor(target.pathname))).window.document;
     anchorIds.set(target.pathname,new Set([...destination.querySelectorAll('[id]')].map(element=>element.id)));
     if(destination!==doc)destination.defaultView.close();
    }
    assert.ok(anchorIds.get(target.pathname).has(target.hash.slice(1)),url+' → '+href);
   }
  }
  const tool=tools.find(t=>path==='/'+toolSlug(t.id));
  if(tool){
   const info=toolInfo(tool);assert.equal(doc.title,info.title);assert.ok(doc.querySelector('article.seo-content'));
   assert.equal(doc.querySelectorAll('.seo-content ol li').length,4,url);
   assert.equal(doc.querySelectorAll('.seo-related a').length,3,url);
   assert.ok(doc.body.textContent.includes(info.note),url);
   assert.equal(graphs.filter(node=>node['@type']==='WebApplication').length,1,url);
  }
  window.close();
 }
 const catalog=new JSDOM(read('dist/index.html')).window.document.querySelector('#tool-grid');
 assert.equal(catalog.querySelectorAll('.tool-card').length,11);
 assert.match(catalog.lastElementChild.textContent,/See all tools/);
 assert.match(read('robots.txt'),/Sitemap: https:\/\/pdftech.in\/sitemap.xml/);
 assert.equal(read('robots.txt'),read('dist/robots.txt'));
 assert.ok(!/Disallow:\s*\//.test(read('dist/robots.txt')));
 assert.ok(!urls.includes(base+'/404'));
 assert.match(read('dist/404.html'),/noindex,follow/);
 assert.match(read('dist/contact/index.html'),/pdftechsupport@gmail\.com/);
 const hosting=JSON.parse(read('wrangler.jsonc'));
 assert.equal(hosting.assets.directory,'./dist');
 assert.equal(hosting.assets.html_handling,'drop-trailing-slash');
 assert.doesNotMatch(read('dist/_redirects'),/\/index\.html 200/,'native Worker HTML routing must not redirect an internal index rewrite back to itself');
});

test('direct refresh, canonical aliases, content types and real 404 status',async t=>{
 const child=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']});
 t.after(()=>child.kill());
 const address=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('Server start timeout')),10000);
  child.once('error',error=>{clearTimeout(timer);reject(error);});
  child.once('exit',code=>{clearTimeout(timer);reject(new Error('Server exited '+code));});
  child.stdout.once('data',data=>{clearTimeout(timer);resolve(String(data).match(/http:\/\/127\.0\.0\.1:\d+/)[0]);});
 });
 for(const url of urls){const path=new URL(url).pathname;const response=await fetch(address+path,{redirect:'manual'});assert.equal(response.status,200,path);assert.match(response.headers.get('content-type'),/text\/html/);}
 for(const [alias,canonical] of [['/index.html','/'],['/dist/','/'],['/dist/index.html','/'],['/merge-pdf/','/merge-pdf'],['/merge-pdf/index.html','/merge-pdf'],['/roadmap/','/roadmap'],['/blog/','/blog'],['/blog/how-to-compress-pdf/','/blog/how-to-compress-pdf']]){
  const response=await fetch(address+alias,{redirect:'manual'});assert.equal(response.status,301,alias);assert.equal(response.headers.get('location'),canonical);
 }
 for(const [oldPath,newPath] of Object.entries(movedPages)){
  assert.ok(urls.includes(base+'/'+newPath));
  assert.ok(!urls.includes(base+'/'+oldPath));
  for(const suffix of ['', '/', '/index.html']){
   const alias='/'+oldPath+suffix;
   assert.ok(read('dist/_redirects').includes(alias+' /'+newPath+' 301\n'));
   const response=await fetch(address+alias+'?ref=bookmark',{redirect:'manual'});
   assert.equal(response.status,301,alias);
   assert.equal(response.headers.get('location'),'/'+newPath+'?ref=bookmark');
  }
 }
 for(const path of ['/missing-tool','/blog/missing-post']){const response=await fetch(address+path);assert.equal(response.status,404);assert.ok((await response.text()).includes('Page not found'));}
 const robots=await fetch(address+'/robots.txt');assert.match(robots.headers.get('content-type'),/text\/plain/);
 assert.match(await robots.text(),/Sitemap:/);
 const llms=await fetch(address+'/llms.txt');assert.equal(llms.status,200);assert.match(await llms.text(),/experimental/i);
});

test('optional analytics needs consent and strips query strings and fragments',()=>{
 const dom=new JSDOM('<meta name="pdftech-analytics-id" content="G-TEST123"><button id="privacy-choices" hidden>Privacy choices</button>',{url:base+'/merge-pdf?file=private.pdf#secret',runScripts:'outside-only'});
 const {window}=dom;window.eval(read('src/analytics.js'));
 assert.equal(window.document.querySelector('script[src*="googletagmanager"]'),null);
 assert.equal(window.document.querySelector('script[src*="scripts.clarity.ms"]'),null);
 window.document.querySelector('[data-choice="denied"]').click();
 assert.equal(window.localStorage.getItem('pdftech-analytics-consent-v3'),'denied');
 window.document.getElementById('privacy-choices').click();window.document.querySelector('[data-choice="granted"]').click();
 assert.ok(window.document.querySelector('script[src*="googletagmanager"]'));
 assert.equal(window.document.querySelector('script[src*="scripts.clarity.ms"]').crossOrigin,'anonymous');
 assert.equal(window.clarity.q[0][1].projectId,'zh123f7tuo');
 const events=()=>window.dataLayer.filter(args=>args[0]==='event');
 assert.equal(events().at(-1)[2].page_location,base+'/merge-pdf');
 window.dispatchEvent(new window.Event('pdftech:pageview'));assert.equal(events().length,1,'initial runtime hydration does not double-count');
 assert.ok(!JSON.stringify(events()).includes('private.pdf'));
 window.document.getElementById('privacy-choices').click();window.document.querySelector('[data-choice="denied"]').click();
 const count=events().length;window.dispatchEvent(new window.Event('pdftech:pageview'));assert.equal(events().length,count);
 assert.equal(window['ga-disable-G-TEST123'],true);
 assert.equal(window.clarity.q.at(-1)[0],'stop');dom.window.close();
});
