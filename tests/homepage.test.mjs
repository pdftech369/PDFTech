import { toolSlug } from '../src/urls.js';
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
 const pdfTools=tools.filter(tool=>tool.category!=='Shipping labels');
 const menuButton=document.getElementById('mobile-menu');
 const menu=document.getElementById('mobile-nav-menu');
 assert.equal(menu.hidden,true);
 menuButton.click();
 assert.equal(menu.hidden,false);
 assert.equal(menuButton.getAttribute('aria-expanded'),'true');
 assert.deepEqual([...menu.querySelectorAll('.mobile-site-nav a')].map(link=>link.getAttribute('href')),
  ['/','/#all-tools','/#how-it-works','/blog','/roadmap']);
 assert.equal(document.querySelector('.site-links a[href="/about"]').textContent,'Why PDFTech?');
 assert.ok(document.querySelector('.site-links a[href="/privacy-policy"]'));
 assert.ok(document.querySelector('.site-links a[href="/faq"]'));
 assert.ok(document.querySelector('header .brand-mark'));
 assert.equal(menu.querySelector('a[href="/merge-pdf"]'),null);
 assert.equal(document.querySelector('.desktop-nav a[href="/#all-tools"]').textContent,'PDF tools');
 assert.equal(document.querySelectorAll('header').length,1);
 const shippingMenu=document.getElementById('shipping-menu');
 assert.deepEqual([...shippingMenu.querySelectorAll('a')].map(link=>link.getAttribute('href')),
  tools.filter(tool=>tool.category==='Shipping labels').map(tool=>'/'+toolSlug(tool.id)));
 document.getElementById('mobile-shipping').click();
 assert.equal(shippingMenu.hidden,false);
 assert.equal(menu.hidden,true);
 document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape'}));
 const shippingTrigger=document.getElementById('shipping-menu-button');
 shippingTrigger.click();
 assert.equal(shippingMenu.parentElement,shippingTrigger.parentElement);
 assert.equal(shippingMenu.hidden,false);
 for(const [market,extension] of [['amazon','ico'],['flipkart','png'],['meesho','ico']]){
  const href=`/${market}-label-cropper`,src=`/marketplace/${market}.${extension}`;
  assert.equal(shippingMenu.querySelector(`a[href="${href}"] img`)?.getAttribute('src'),src);
  assert.equal(menu.querySelector(`a[href="${href}"]`),null);
  assert.equal(document.querySelector(`#tool-grid a[href="${href}"]`),null);
 }
 document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape'}));
 assert.equal(menu.hidden,true);
 assert.equal(shippingMenu.hidden,true);
 assert.equal(document.querySelector('[data-category="Shipping labels"]'),null);
 assert.deepEqual(cards(),pdfTools.slice(0,11).map(tool=>'/'+toolSlug(tool.id)));
 assert.equal(document.querySelector('#tool-grid').lastElementChild.textContent.trim().replace(/\s+/g,' '),'See all tools →');
 document.querySelector('[data-show-all]').click();
 assert.equal(cards().length,pdfTools.length);
 document.querySelector('[data-show-fewer]').click();
 assert.equal(cards().length,11);
 document.querySelector('[data-open-catalog]').click();
 assert.deepEqual(cards(),pdfTools.map(tool=>'/'+toolSlug(tool.id)));
 for(const market of ['amazon','flipkart','meesho']){
  document.querySelector(`[data-market="${market}"]`).click();
  assert.equal(document.querySelector('[data-market][aria-pressed="true"]').dataset.market,market);
  const images=[...document.querySelectorAll('#crop .sample-document-image')];
  assert.equal(images[0].getAttribute('src'),`/examples/label-previews/${market}-source.webp`);
  assert.equal(images.at(-1).getAttribute('src'),`/examples/label-previews/${market}-label.webp`);
  assert.ok(images.at(-1).alt.endsWith(market==='flipkart'?'shown in portrait':'shown in landscape'));
  assert.equal(!!document.querySelector('.sample-print-portrait'),market==='flipkart');
  assert.ok(document.querySelector('.sample-print-options').textContent.includes({
   amazon:'Print SKU and quantity',flipkart:'Sort by courier',meesho:'Add a store QR code'
  }[market]));
 }
 document.querySelector('[data-feature="3"]').click();
 assert.equal(document.querySelector('[data-feature][aria-pressed="true"]').dataset.feature,'3');
 const orders=document.getElementById('home-orders');
 orders.value='250';orders.dispatchEvent(new window.Event('input'));
 assert.equal(document.querySelector('[data-order-value]').textContent,'250');
 for(const button of document.querySelectorAll('.filter')){
  button.click();
  const expected=pdfTools.filter(tool=>button.dataset.category==='All tools'||tool.category===button.dataset.category).map(tool=>'/'+toolSlug(tool.id));
  assert.deepEqual(cards(),expected,button.dataset.category);
  assert.equal(button.getAttribute('aria-pressed'),'true');
  assert.equal(document.querySelectorAll('.filter[aria-pressed="true"]').length,1);
 }
 document.querySelector('[data-category="Organize"]').click();
 const search=document.getElementById('tool-search');
 search.value='reverse pages';search.dispatchEvent(new window.Event('input'));
 assert.deepEqual(cards(),['/reverse-pdf-pages']);
 window.history.replaceState(null,'','/#how-it-works');window.dispatchEvent(new window.Event('hashchange'));
 assert.equal(document.getElementById('tool-search'),search,'same-page anchors retain working controls');
 assert.equal(search.value,'reverse pages');
 document.querySelector('[data-category="All tools"]').click();
 search.value='shipping labels';search.dispatchEvent(new window.Event('input'));
 assert.equal(cards().length,0);
 search.value='no matching PDFTech tool';search.dispatchEvent(new window.Event('input'));
 assert.equal(cards().length,0);document.getElementById('reset-search').click();
 assert.equal(search.value,'');assert.equal(cards().length,11);
 document.querySelector('footer a[href="/merge-pdf"]').click();
 assert.equal(document.querySelector('h1').textContent,'Merge PDF');
 document.querySelector('a[aria-label="PDFTech home"]').click();
 document.querySelector('[data-category="Security"]').click();
 assert.deepEqual(cards(),pdfTools.filter(tool=>tool.category==='Security').slice(0,11).map(tool=>'/'+toolSlug(tool.id)));
 dom.window.close();
});
