import { esc, jsonLd, siteSchema, origin, socialPreview } from '../src/tool-content.js';

export function renderPage(template,{path='',title,description,content,schema=siteSchema,interactive=false,noindex=false,socialTool}){
 const url=origin+'/'+path;
 const {image,alt}=socialPreview(socialTool);
 const socialTags=`<meta property="og:image" content="${esc(image)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(alt)}"><meta name="twitter:image" content="${esc(image)}"><meta name="twitter:image:alt" content="${esc(alt)}">`;
 let html=template.replace(/<title>.*?<\/title>/,`<title>${esc(title)}</title>`)
  .replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*/g,(_,start)=>start+esc(description))
  .replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*/g,(_,start)=>start+esc(title))
  .replace(/<meta name="keywords"[^>]*>/,'')
  .replace(/(<link rel="canonical" href="|<meta property="og:url" content=")[^"]*/g,(_,start)=>start+esc(url))
  .replace('</head>',`${socialTags}<script type="application/ld+json" id="page-schema">${jsonLd(schema)}</script>${noindex?'<meta name="robots" content="noindex,follow">':''}</head>`)
  .replace('<main id="main" tabindex="-1"></main>',`<main id="main" tabindex="-1">${content}</main>`);
 if(!interactive)html=html.replace(/<script type="module" src="\/app.js"><\/script>/,'').replace(/<header class="header">[\s\S]*?<\/header>/,`<header class="header"><div class="nav-wrap"><a class="brand" href="/" aria-label="PDFTech home"><img src="/favicon.svg" width="34" height="34" alt="">PDFTech<span class="brand-dot">.</span></a><nav class="blog-nav" aria-label="Main navigation"><a href="/#all-tools">All tools</a><a href="/blog">Blog</a><a href="/coming-soon"${path==='coming-soon'?' aria-current="page"':''}>Coming Soon</a></nav></div></header>`);
 return html.replace(/^[ \t]+$/gm,'');
}

export function configureTemplate(template,config){
 const tags=[];
 for(const [name,value] of [['google-site-verification',config.googleVerification],['msvalidate.01',config.bingVerification]])if(value)tags.push(`<meta name="${name}" content="${esc(value)}">`);
 if(config.gaId)tags.push(`<meta name="pdftech-analytics-id" content="${esc(config.gaId)}">`);
 return template.replace('</head>',tags.join('')+'<script src="/analytics.js" defer></script></head>');
}
