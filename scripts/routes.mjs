import { movedPages, toolSlug } from '../src/urls.js';
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, cpSync, rmSync } from 'node:fs';
import { marketplaceIcon } from '../src/tool-icons.js';
import { tools } from '../src/tools.js';
import { homeHtml } from '../src/home-content.js';
import { esc, toolInfo, toolContent, toolSchema, siteSchema, origin, homeTitle, homeDescription } from '../src/tool-content.js';
import { buildBlog } from './blog.mjs';
import { posts } from '../src/blog-posts.mjs';
import { configureTemplate, renderPage } from './page.mjs';
import { infoPages } from './info-pages.mjs';
import { buildSocialImages } from './social-images.mjs';
import configDefaults from '../site.config.json' with { type:'json' };

const config={
 contactEmail:process.env.PDFTECH_CONTACT_EMAIL||configDefaults.contactEmail,
 operator:process.env.PDFTECH_OPERATOR||'',jurisdiction:process.env.PDFTECH_JURISDICTION||'',
 gaId:process.env.GA_MEASUREMENT_ID||'',googleVerification:process.env.GOOGLE_SITE_VERIFICATION||'',bingVerification:process.env.BING_SITE_VERIFICATION||''
};
if(config.gaId&&!/^G-[A-Z0-9]+$/.test(config.gaId))throw new Error('Invalid GA_MEASUREMENT_ID');
if(config.contactEmail&&!/^[^\s@<>"'&]+@[^\s@<>"'&]+\.[^\s@<>"'&]+$/.test(config.contactEmail))throw new Error('Invalid contact email');
const template=configureTemplate(readFileSync('src/index.html','utf8'),config);
await buildSocialImages(tools);
cpSync('assets/flipkart-example','dist/examples/flipkart',{recursive:true});
cpSync('assets/marketplace','dist/marketplace',{recursive:true});
cpSync('assets/roadmap','dist/examples/roadmap',{recursive:true});
cpSync('assets/label-previews','dist/examples/label-previews',{recursive:true});
const writePage=(path,html)=>{mkdirSync('dist/'+path,{recursive:true});writeFileSync('dist/'+(path?path+'/':'')+'index.html',html);};
writePage('',renderPage(template,{title:homeTitle,description:homeDescription,content:homeHtml(),interactive:true}));
for(const tool of tools){
 const info=toolInfo(tool),brandIcon=marketplaceIcon(tool.id);
 const content='<section class="workspace"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">PDFTech</a> / <span aria-current="page">'+esc(tool.name)+'</span></nav><div class="tool-title">'+(brandIcon?'<div class="tool-icon">'+brandIcon+'</div>':'')+'<h1>'+esc(tool.name)+'</h1><p>'+esc(info.intro)+'</p></div><div class="dropzone"><div class="dropzone-inner"><button class="button primary" disabled>Loading tool…</button><p>Choose local files when the tool is ready.</p><noscript><p>JavaScript is required to process files in your browser. You can read the guide below without JavaScript.</p></noscript></div></div></section>'+toolContent(tool);
 const path=toolSlug(tool.id);
 writePage(path,renderPage(template,{path,title:info.title,description:info.description,content,schema:toolSchema(tool),interactive:true,socialTool:tool}));
}
const blogPaths=buildBlog(template,tools);
const pages=[...infoPages(config),{
 path:'roadmap',
 title:'Coming Soon | PDFTech Roadmap',
 description:'Preview AI-assisted shipping label processing, seller productivity tools and the planned PDFTech dashboard.',
 schema:[],
 content:`<article class="home-v2 roadmap-v2">
  <link rel="stylesheet" href="/home-v2.css">
  <link rel="stylesheet" href="/roadmap.css">
  ${readFileSync(new URL('./roadmap.html',import.meta.url),'utf8')}
  <script type="module" src="/roadmap.js"></script>
 </article>`
}];
for(const page of pages)writePage(page.path,renderPage(template,{...page,schema:[...siteSchema,...page.schema]}));
const paths=['',...tools.map(t=>toolSlug(t.id)),...blogPaths,...pages.filter(p=>!p.noindex).map(p=>p.path)];
const datedPosts=new Map(posts.filter(post=>post.dateModified).map(post=>['blog/'+post.slug,post.dateModified.slice(0,10)]));
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+paths.map(path=>'  <url><loc>'+origin+'/'+path+'</loc>'+(datedPosts.has(path)?'<lastmod>'+datedPosts.get(path)+'</lastmod>':'')+'</url>').join('\n')+'\n</urlset>\n';
for(const file of ['src/sitemap.xml','sitemap.xml','dist/sitemap.xml'])writeFileSync(file,sitemap);
const robots='User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n';
for(const file of ['robots.txt','dist/robots.txt'])writeFileSync(file,robots);
const llms='# PDFTech\n\n> Free browser-based PDF and document tools. Server upload storage is disabled for this deployment. Document processing runs in the browser. Engine assets may download; optional consented analytics is separate.\n\n## Public information\n'+['about','contact','privacy-policy','terms','faq','blog'].map(path=>'- ['+path+']('+origin+'/'+path+')').join('\n')+'\n\n## Document guides\n'+posts.map(post=>'- ['+post.title+']('+origin+'/blog/'+post.slug+'): '+post.summary).join('\n')+'\n\n## Tools\n'+tools.map(t=>'- ['+t.name+']('+origin+'/'+toolSlug(t.id)+'): '+toolInfo(t).intro).join('\n')+'\n\n## Limits\n50 MB per file; 100 MB and 30 files per task; ordinary PDFs up to 500 pages. Image processing has a 100-page and cumulative pixel limit. OCR is English-only. Compression can rasterize pages; Word export does not preserve layout; signatures are visual. Office conversion requires cross-origin isolation and sufficient memory.\n\nThis file is an experimental discovery aid and does not guarantee AI indexing or citations.\n';
for(const file of ['llms.txt','dist/llms.txt'])writeFileSync(file,llms);
const aliases=['/dist / 301','/dist/ / 301','/dist/index.html / 301','/index.html / 301'];
// Worker assets.html_handling resolves clean paths. Rewriting to index.html here
// would make its HTML normalizer redirect back to the same clean URL in a loop.
for(const path of paths.filter(Boolean)){aliases.push('/'+path+'/ /'+path+' 301','/'+path+'/index.html /'+path+' 301');}
for(const [oldPath,newPath] of Object.entries(movedPages)){
 if(!paths.includes(newPath)||paths.includes(oldPath))throw new Error('Invalid page redirect: '+oldPath);
 for(const suffix of ['', '/', '/index.html'])aliases.push('/'+oldPath+suffix+' /'+newPath+' 301');
 rmSync('dist/'+oldPath+'/index.html',{force:true});
}
writeFileSync('dist/_redirects',aliases.join('\n')+'\n');
writeFileSync('dist/404.html',renderPage(template,{path:'404',title:'Page not found | PDFTech',description:'This PDFTech page could not be found. Browse the PDF tools or read a document guide.',noindex:true,content:'<article class="info-page"><h1>Page not found</h1><p>The requested page does not exist.</p><p><a href="/">Go to PDFTech</a> · <a href="/blog">Read the blog</a> · <a href="/#all-tools">Find a PDF tool</a></p></article>'}));
const redirectStart='# BEGIN generated page redirects';
const redirectEnd='# END generated page redirects';
const apacheRedirects=[redirectStart,...Object.entries(movedPages).map(([oldPath,newPath])=>
 'RewriteRule ^'+oldPath+'(?:/index\\.html|/)?$ /'+newPath+' [R=301,L]'),redirectEnd].join('\n');
for(const [source,dest] of [['src/.htaccess','dist/.htaccess'],['.htaccess','.htaccess']]){
 const apache=readFileSync(source,'utf8');
 const start=apache.indexOf(redirectStart);
 const end=apache.indexOf(redirectEnd)+redirectEnd.length;
 writeFileSync(dest,apache.slice(0,start)+apacheRedirects+apache.slice(end));
}
copyFileSync('src/analytics.js','dist/analytics.js');
// The repository-root Apache configuration serves this same generated homepage.
copyFileSync('dist/index.html','index.html');
