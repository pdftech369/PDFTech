import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { homeHtml } from '../src/home-content.js';
import { tools } from '../src/tools.js';

const html=readFileSync('src/index.html','utf8').replace('<main id="main" tabindex="-1"></main>',`<main id="main" tabindex="-1">${homeHtml()}</main>`);
const dom=new JSDOM(html,{url:'https://pdftech.in/#all-tools'});
const {window}=dom;
Object.assign(globalThis,{document:window.document,window,location:window.location,Element:window.Element,HTMLElement:window.HTMLElement,SVGElement:window.SVGElement,requestAnimationFrame:callback=>callback()});
window.scrollTo=()=>{};window.HTMLElement.prototype.scrollIntoView=()=>{};
await import('../src/app.js');

test('prerendered homepage initializes category and search controls on direct visits',()=>{
 const cards=()=>[...document.querySelectorAll('#tool-grid .tool-card')].map(card=>card.getAttribute('href'));
 const menuButton=document.getElementById('mobile-menu');
 const menu=document.getElementById('tools-menu');
 assert.equal(menu.hidden,true);
 menuButton.click();
 assert.equal(menu.hidden,false);
 assert.equal(menuButton.getAttribute('aria-expanded'),'true');
 assert.deepEqual([...menu.querySelectorAll('.mobile-site-nav a')].map(link=>link.getAttribute('href')),
  ['/','/blog','/coming-soon','/#how-it-works','/#privacy']);
 assert.ok(menu.querySelector('a[href="/merge-pdf"]'));
 assert.deepEqual([...menu.querySelectorAll('.mobile-marketplace a')].map(link=>link.getAttribute('href')),
  tools.filter(tool=>tool.category==='Shipping labels').map(tool=>'/'+tool.id));
 for(const [market,extension] of [['amazon','ico'],['flipkart','png'],['meesho','ico']]){
  const href=`/${market}-label-cropper`,src=`/marketplace/${market}.${extension}`;
  for(const selector of ['.mobile-marketplace','#shipping-menu','#tool-grid']){
   assert.equal(document.querySelector(`${selector} a[href="${href}"] img`)?.getAttribute('src'),src);
  }
 }
 document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape'}));
 assert.equal(menu.hidden,true);
 assert.equal(cards().length,tools.length);
 for(const button of document.querySelectorAll('.filter')){
  button.click();
  const expected=tools.filter(tool=>button.dataset.category==='All tools'||tool.category===button.dataset.category).map(tool=>'/'+tool.id);
  assert.deepEqual(cards(),expected,button.dataset.category);
  assert.equal(button.getAttribute('aria-pressed'),'true');
  assert.equal(document.querySelectorAll('.filter[aria-pressed="true"]').length,1);
 }
 document.querySelector('[data-category="Organize"]').click();
 const search=document.getElementById('tool-search');
 search.value='reverse pages';search.dispatchEvent(new window.Event('input'));
 assert.deepEqual(cards(),['/reverse-pages']);
 window.history.replaceState(null,'','/#how-it-works');window.dispatchEvent(new window.Event('hashchange'));
 assert.equal(document.getElementById('tool-search'),search,'same-page anchors retain working controls');
 assert.equal(search.value,'reverse pages');
 search.value='no matching PDFTech tool';search.dispatchEvent(new window.Event('input'));
 assert.equal(cards().length,0);document.getElementById('reset-search').click();
 assert.equal(search.value,'');assert.equal(cards().length,tools.length);
 document.querySelector('footer a[href="/merge-pdf"]').click();
 assert.equal(document.querySelector('h1').textContent,'Merge PDF');
 document.querySelector('a[aria-label="PDFTech home"]').click();
 document.querySelector('[data-category="Security"]').click();
 assert.deepEqual(cards(),tools.filter(tool=>tool.category==='Security').map(tool=>'/'+tool.id));
 dom.window.close();
});
