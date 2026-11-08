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
   assert.ok(doc.querySelector(`aside a[href="/${id}"]`),id);
   assert.ok(existsSync(`dist/${id}/index.html`),id);
  }
  for(const link of doc.querySelectorAll('a[href^="#"]'))assert.ok(doc.getElementById(link.hash.slice(1)),link.href);
  assert.ok(sitemap.includes(`https://pdftech.in/blog/${post.slug}</loc>`));
  assert.doesNotMatch(html,/ihatepdf|#tool=|href="\/dist\//i);
 }
 const index=new JSDOM(readFileSync('dist/blog/index.html','utf8')).window.document;
 assert.equal(index.querySelectorAll('.blog-card').length,posts.length);
 for(const post of posts)assert.ok(index.querySelector(`a[href="/blog/${post.slug}"]`));
 assert.ok(new JSDOM(readFileSync('dist/index.html','utf8')).window.document.querySelector('a[href="/blog"]'));
});
