import { toolSlug } from '../src/urls.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { posts } from '../src/blog-posts.mjs';
import { tools } from '../src/tools.js';

test('every blog has crawlable content, correct metadata and working related tool links',()=>{
 const ids=new Set(tools.map(tool=>tool.id));
 const slugs=new Set();
 const sitemap=readFileSync('dist/sitemap.xml','utf8');
 for(const post of posts){
  assert.match(post.slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(!slugs.has(post.slug));slugs.add(post.slug);
  const html=readFileSync(`dist/blog/${post.slug}/index.html`,'utf8');
  const doc=new JSDOM(html,{url:`https://pdftech.in/blog/${post.slug}`}).window.document;
  assert.equal(doc.querySelectorAll('h1').length,1);
  assert.equal(doc.querySelector('h1').textContent,post.title);
  assert.equal(doc.querySelector('link[rel="canonical"]').href,`https://pdftech.in/blog/${post.slug}`);
  assert.equal(doc.querySelector('meta[name="description"]').content,post.summary);
  assert.equal(JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'].find(node=>node['@type']==='Article').headline,post.title);
  assert.equal(doc.querySelector('script[src$="app.js"]'),null,'app router must not replace blog content');
  assert.ok(doc.querySelector('article').textContent.length>1000);
  assert.ok(post.related.length>0);
  for(const id of post.related){
   assert.ok(ids.has(id),id);
   assert.ok(doc.querySelector(`aside a[href="/${toolSlug(id)}"]`),id);
   assert.ok(existsSync(`dist/${toolSlug(id)}/index.html`),id);
  }
  for(const link of doc.querySelectorAll('a[href^="#"]'))assert.ok(doc.getElementById(link.hash.slice(1)),link.href);
  assert.ok(sitemap.includes(`https://pdftech.in/blog/${post.slug}</loc>`));
  assert.doesNotMatch(html,/ihatepdf|#tool=|href="\/dist\//i);
  if(post.category==='Shipping labels'){
   const tool=post.related[0];
   const toolPage=new JSDOM(readFileSync(`dist/${toolSlug(tool)}/index.html`,'utf8')).window.document;
   assert.ok(toolPage.querySelector(`main a[href="/blog/${post.slug}"]`));
   const graph=JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
   const article=graph.find(node=>node['@type']==='Article');assert.equal(article.datePublished,post.datePublished);assert.equal(article.dateModified,post.dateModified);
   assert.equal(doc.querySelector('time').getAttribute('datetime'),post.datePublished);
   assert.equal(doc.querySelector('meta[property="article:published_time"]').content,post.datePublished);
   assert.ok(graph.some(node=>node['@type']==='BreadcrumbList'));
   assert.ok(sitemap.includes(`<loc>https://pdftech.in/blog/${post.slug}</loc><lastmod>${post.dateModified.slice(0,10)}</lastmod>`));
   assert.ok(readFileSync('dist/llms.txt','utf8').includes('https://pdftech.in/blog/'+post.slug));
  }
  if(post.quickAnswer){
   assert.equal(doc.querySelector('.blog-answer p').textContent,post.quickAnswer);
   const graph=JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
   assert.equal(graph.find(node=>node['@type']==='Article').abstract,post.quickAnswer);
   const faq=graph.find(node=>node['@type']==='FAQPage');assert.equal(faq.mainEntity.length,post.faqs.length);
   for(const question of faq.mainEntity){assert.ok(doc.querySelector('#questions').textContent.includes(question.name));assert.ok(doc.querySelector('#questions').textContent.includes(question.acceptedAnswer.text));}
   assert.equal(doc.querySelectorAll('.blog-comparison tbody tr').length,post.comparison.rows.length);
  }
 }
 const index=new JSDOM(readFileSync('dist/blog/index.html','utf8')).window.document;
 assert.equal(index.querySelectorAll('.blog-card').length,posts.length);
 for(const post of posts)assert.ok(index.querySelector(`${post.category==='Shipping labels'?'#shipping-guides ':''}a[href="/blog/${post.slug}"]`));
 assert.ok(new JSDOM(readFileSync('dist/index.html','utf8')).window.document.querySelector('a[href="/blog"]'));
});
