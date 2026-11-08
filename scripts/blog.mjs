import { renderPage } from './page.mjs';
import { siteSchema } from '../src/tool-content.js';
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { posts } from '../src/blog-posts.mjs';

const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function buildBlog(template,tools){
 const toolMap=new Map(tools.map(tool=>[tool.id,tool]));
 const paths=['blog',...posts.map(post=>'blog/'+post.slug)];
 const card=post=>`<a class="blog-card" href="/blog/${post.slug}"><span class="blog-category">${esc(post.category)}</span><h2>${esc(post.title)}</h2><p>${esc(post.summary)}</p><span class="blog-read">Read guide <span aria-hidden="true">→</span></span></a>`;
 function page(path,title,description,content,schema){
  let html=renderPage(template,{path,title:title+' — PDFTech',description,content,schema:[...siteSchema,schema]});
  html=html.replace('</head>','<link rel="stylesheet" href="/blog.css"></head>');
  if(path!=='blog')html=html.replace('property="og:type" content="website"','property="og:type" content="article"');
  mkdirSync('dist/'+path,{recursive:true});writeFileSync('dist/'+path+'/index.html',html);
 }
 page('blog','PDF guides & practical workflows','Learn how to compress, merge, split, convert and prepare documents with PDFTech’s browser-based tools.',`<section class="blog-hero"><div class="eyebrow">THE PDFTECH BLOG</div><h1>Less paperwork.<br>More know-how.</h1><p>Practical guides, honest explanations, and the right tools for your next document.</p><a class="button primary" href="/#all-tools">Explore PDF tools</a></section><section class="blog-index" aria-label="All articles"><div class="blog-index-heading"><h2>Guides for everyday work</h2><span>${posts.length} articles</span></div><div class="blog-grid">${posts.map(card).join('')}</div></section>`,{'@context':'https://schema.org','@type':'CollectionPage',name:'PDFTech blog',url:'https://pdftech.in/blog',mainEntity:{'@type':'ItemList',itemListElement:posts.map((post,index)=>({'@type':'ListItem',position:index+1,url:'https://pdftech.in/blog/'+post.slug,name:post.title}))}});
 for(const post of posts){
  for(const id of post.related)if(!toolMap.has(id))throw new Error(`Unknown blog tool: ${id}`);
  const related=post.related.map(id=>toolMap.get(id));
  const words=[post.summary,...post.sections.flat(),...post.steps].join(' ').split(/\s+/).length;
  const more=posts.filter(other=>other!==post).sort((a,b)=>Number(b.category===post.category)-Number(a.category===post.category)).slice(0,3);
  const body=`<div class="blog-layout"><article class="blog-article"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/blog">Blog</a></nav><div class="blog-meta"><span class="blog-category">${esc(post.category)}</span><span>${Math.max(1,Math.ceil(words/200))} min read · By PDFTech</span></div><h1>${esc(post.title)}</h1><p class="blog-lead">${esc(post.summary)}</p><a class="button primary" href="/${related[0].id}">Open ${esc(related[0].name)}</a><nav class="blog-toc" aria-label="In this article"><strong>In this article</strong>${post.sections.map(([heading],i)=>`<a href="#section-${i+1}">${esc(heading)}</a>`).join('')}${post.steps.length?'<a href="#steps">Step by step</a>':''}</nav>${post.sections.map(([heading,text],i)=>`<section id="section-${i+1}"><h2>${esc(heading)}</h2><p>${esc(text)}</p></section>`).join('')}${post.steps.length?`<section id="steps"><h2>Step by step</h2><ol>${post.steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol></section>`:''}<div class="blog-cta"><h2>Put this guide to work</h2><p>Choose the relevant PDFTech tool and process your document in your browser.</p><a class="button primary" href="/${related[0].id}">Use ${esc(related[0].name)}</a></div></article><aside class="blog-related" aria-label="Related PDF tools"><div class="eyebrow">YOUR NEXT STEP</div><h2>Related tools</h2><p>Go straight from reading to doing.</p>${related.map(tool=>`<a class="blog-tool" href="/${tool.id}"><strong>${esc(tool.name)} <span aria-hidden="true">↗</span></strong><span>${esc(tool.desc)}</span></a>`).join('')}<a class="blog-all" href="/#all-tools">Browse all PDF tools →</a></aside></div><section class="blog-more"><div class="blog-index-heading"><h2>Keep reading</h2><a href="/blog">All articles →</a></div><div class="blog-grid">${more.map(card).join('')}</div></section>`;
  page('blog/'+post.slug,post.title,post.summary,body,{'@context':'https://schema.org','@type':'Article',headline:post.title,description:post.summary,mainEntityOfPage:'https://pdftech.in/blog/'+post.slug,author:{'@type':'Organization',name:'PDFTech',url:'https://pdftech.in/'},publisher:{'@type':'Organization',name:'PDFTech',url:'https://pdftech.in/'},articleSection:post.category});
 }
 copyFileSync('src/blog.css','dist/blog.css');
 return paths;
}
