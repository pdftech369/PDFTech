import { mkdirSync, readFileSync, writeFileSync, copyFileSync, cpSync } from 'node:fs';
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
const writePage=(path,html)=>{mkdirSync('dist/'+path,{recursive:true});writeFileSync('dist/'+(path?path+'/':'')+'index.html',html);};
writePage('',renderPage(template,{title:homeTitle,description:homeDescription,content:homeHtml(),interactive:true}));
for(const tool of tools){
 const info=toolInfo(tool),brandIcon=marketplaceIcon(tool.id);
 const content='<section class="workspace"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">PDFTech</a> / <span aria-current="page">'+esc(tool.name)+'</span></nav><div class="tool-title">'+(brandIcon?'<div class="tool-icon">'+brandIcon+'</div>':'')+'<h1>'+esc(tool.name)+'</h1><p>'+esc(info.intro)+'</p></div><div class="dropzone"><div class="dropzone-inner"><button class="button primary" disabled>Loading tool…</button><p>Choose local files when the tool is ready.</p><noscript><p>JavaScript is required to process files in your browser. You can read the guide below without JavaScript.</p></noscript></div></div></section>'+toolContent(tool);
 writePage(tool.id,renderPage(template,{path:tool.id,title:info.title,description:info.description,content,schema:toolSchema(tool),interactive:true,socialTool:tool}));
}
const blogPaths=buildBlog(template,tools);
const pages=[...infoPages(config),{
 path:'coming-soon',
 title:'Coming Soon | PDFTech Roadmap',
 description:'Preview AI-assisted shipping label processing, seller productivity tools and the planned PDFTech dashboard.',
 schema:[],
 content:`<article class="roadmap">
  <section class="roadmap-hero">
   <div class="container roadmap-hero-layout">
    <div>
     <h1>Coming Soon</h1>
     <p>Upload Amazon, Meesho, and Flipkart PDFs together. Let AI identify the marketplace for each file, then download print-ready labels separately.</p>
     <a class="button primary" href="/#all-tools">Explore available tools</a>
    </div>
    <img class="roadmap-hero-labels" src="/examples/roadmap/shipping-labels.webp" width="720" height="495" alt="Illustrated Amazon, Meesho, and Flipkart shipping labels with fictional order details.">
   </div>
  </section>
  <section class="container roadmap-section" aria-labelledby="marketplace-workflow">
   <h2 id="marketplace-workflow">One upload, separate downloads</h2>
   <div class="roadmap-workflow">
    <ol class="roadmap-workflow-steps">
     <li><strong>Upload your PDFs together</strong><p>Drop your Amazon, Meesho, and Flipkart shipping PDFs into the same upload area.</p></li>
     <li><strong>Let AI detect the marketplace</strong><p>PDFTech would inspect each PDF and group it by marketplace automatically.</p></li>
     <li><strong>Download labels separately</strong><p>Get a separate print-ready PDF for each marketplace in your batch.</p></li>
    </ol>
    <details class="roadmap-demo" open>
     <summary>Animated demo <span>Planned workflow</span></summary>
     <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="/examples/roadmap/marketplace-upload.png">
      <img src="/examples/roadmap/marketplace-upload.gif" width="680" height="438" alt="Three sample PDFs enter one upload area. AI identifies Amazon, Meesho, and Flipkart, then each marketplace gets a separate download." loading="lazy">
     </picture>
    </details>
   </div>
  </section>
  <section class="container roadmap-section" aria-labelledby="ai-label-preview">
   <h2 id="ai-label-preview">AI-assisted shipping label processing</h2>
   <p class="roadmap-intro">The planned workspace would detect labels and invoice sections in marketplace PDFs and use OCR to read scanned documents. Sellers could review the detected crop, SKU and quantity before printing.</p>
   <figure class="roadmap-preview">
    <div class="roadmap-preview-grid">
     <div class="roadmap-document">
      <h3>Original marketplace PDF</h3>
      <div class="roadmap-paper">
       <strong>Shipping label</strong>
       <p>Order DEMO-1048<br>Sample recipient</p>
       <div class="roadmap-barcode" aria-hidden="true"></div>
       <div class="roadmap-invoice"><strong>Invoice</strong><p>SKU DEMO-BLK-M · Qty 2</p></div>
      </div>
     </div>
     <div class="roadmap-document">
      <h3>4×6 thermal label preview</h3>
      <div class="roadmap-paper roadmap-output">
       <strong>Shipping label</strong>
       <p>Order DEMO-1048<br>Sample recipient</p>
       <div class="roadmap-barcode" aria-hidden="true"></div>
       <p><strong>SKU</strong> DEMO-BLK-M · <strong>Qty</strong> 2</p>
      </div>
     </div>
    </div>
    <figcaption>Planned workflow shown with fictional sample data.</figcaption>
   </figure>
  </section>
  <section class="container roadmap-section" aria-labelledby="ai-review">
   <h2 id="ai-review">What AI could help you check</h2>
   <div class="roadmap-grid">
    <section><h3>Match labels to invoices</h3><p>Use order IDs to pair shipping labels with invoices so the right invoice stays with the right order when you choose to keep it.</p></section>
    <section><h3>Read SKUs from scans</h3><p>Use OCR to suggest order IDs, SKUs, and quantities from scanned PDFs. Review the extracted values before adding them to labels or picklists.</p></section>
    <section><h3>Flag uncertain results</h3><p>Review unfamiliar PDF layouts, unclear crops, and unreadable fields before exporting the batch.</p></section>
   </div>
  </section>
  <section class="container roadmap-section" aria-labelledby="planned-features">
   <h2 id="planned-features">What’s planned</h2>
   <div class="roadmap-grid">
    <section><h3>Batch printing and sorting</h3><p>Process multiple PDFs together, choose whether to keep invoices, sort labels by SKU or courier, and arrange them for 4×6 thermal printing or A4 sheets.</p></section>
    <section><h3>Seller productivity tools</h3><p>Generate barcodes, QR codes, FNSKU labels, GST invoices, packing picklists and order summaries.</p></section>
    <section><h3>Seller dashboard</h3><p>Open frequently used tools, track processing status and find recent downloads in one workspace.</p></section>
   </div>
  </section>
  <section class="container roadmap-section roadmap-available" aria-labelledby="available-croppers">
   <h2 id="available-croppers">Crop marketplace labels today</h2>
   <div class="roadmap-links">
    <a class="button secondary" href="/amazon-label-cropper">${marketplaceIcon('amazon-label-cropper')}Amazon</a>
    <a class="button secondary" href="/flipkart-label-cropper">${marketplaceIcon('flipkart-label-cropper')}Flipkart</a>
    <a class="button secondary" href="/meesho-label-cropper">${marketplaceIcon('meesho-label-cropper')}Meesho</a>
   </div>
  </section>
 </article>`
}];
for(const page of pages)writePage(page.path,renderPage(template,{...page,schema:[...siteSchema,...page.schema]}));
const paths=['',...tools.map(t=>t.id),...blogPaths,...pages.filter(p=>!p.noindex).map(p=>p.path)];
const datedPosts=new Map(posts.filter(post=>post.dateModified).map(post=>['blog/'+post.slug,post.dateModified.slice(0,10)]));
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+paths.map(path=>'  <url><loc>'+origin+'/'+path+'</loc>'+(datedPosts.has(path)?'<lastmod>'+datedPosts.get(path)+'</lastmod>':'')+'</url>').join('\n')+'\n</urlset>\n';
for(const file of ['src/sitemap.xml','sitemap.xml','dist/sitemap.xml'])writeFileSync(file,sitemap);
const robots='User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n';
for(const file of ['robots.txt','dist/robots.txt'])writeFileSync(file,robots);
const llms='# PDFTech\n\n> Free browser-based PDF and document tools. Server upload storage is disabled for this deployment. Document processing runs in the browser. Engine assets may download; optional consented analytics is separate.\n\n## Public information\n'+['about','contact','privacy-policy','terms','faq','blog'].map(path=>'- ['+path+']('+origin+'/'+path+')').join('\n')+'\n\n## Document guides\n'+posts.map(post=>'- ['+post.title+']('+origin+'/blog/'+post.slug+'): '+post.summary).join('\n')+'\n\n## Tools\n'+tools.map(t=>'- ['+t.name+']('+origin+'/'+t.id+'): '+toolInfo(t).intro).join('\n')+'\n\n## Limits\n50 MB per file; 100 MB and 30 files per task; ordinary PDFs up to 500 pages. Image processing has a 100-page and cumulative pixel limit. OCR is English-only. Compression can rasterize pages; Word export does not preserve layout; signatures are visual. Office conversion requires cross-origin isolation and sufficient memory.\n\nThis file is an experimental discovery aid and does not guarantee AI indexing or citations.\n';
for(const file of ['llms.txt','dist/llms.txt'])writeFileSync(file,llms);
const aliases=['/dist / 301','/dist/ / 301','/dist/index.html / 301','/index.html / 301'];
// Worker assets.html_handling resolves clean paths. Rewriting to index.html here
// would make its HTML normalizer redirect back to the same clean URL in a loop.
for(const path of paths.filter(Boolean)){aliases.push('/'+path+'/ /'+path+' 301','/'+path+'/index.html /'+path+' 301');}
writeFileSync('dist/_redirects',aliases.join('\n')+'\n');
writeFileSync('dist/404.html',renderPage(template,{path:'404',title:'Page not found | PDFTech',description:'This PDFTech page could not be found. Browse the PDF tools or read a document guide.',noindex:true,content:'<article class="info-page"><h1>Page not found</h1><p>The requested page does not exist.</p><p><a href="/">Go to PDFTech</a> · <a href="/blog">Read the blog</a> · <a href="/#all-tools">Find a PDF tool</a></p></article>'}));
copyFileSync('src/.htaccess','dist/.htaccess');
copyFileSync('src/analytics.js','dist/analytics.js');
// The repository-root Apache configuration serves this same generated homepage.
copyFileSync('dist/index.html','index.html');
