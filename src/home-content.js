import { toolIcon } from './tool-icons.js';
import { tools } from './tools.js';
const icon=name=>'<i data-lucide="'+name+'"></i>';
const sampleLabel=`<div class="home-label">
 <div class="home-label-header"><strong>SHIP TO</strong><b>PREPAID</b></div>
 <div>Demo Customer<br>123 Sample Road<br>Surat, Gujarat 395001</div>
 <div><strong>Tracking</strong><div class="home-barcode"></div><span>DEMO 0000 10482</span></div>
 <div class="home-label-order">Order #10482 · Qty 1</div>
</div>`;
export function homeMarkup(){return `<div class="home-page">
 <section class="hero"><div class="container home-hero">
  <div class="home-hero-copy">
   <div class="eyebrow">Free browser-based PDF tools</div>
   <h1>Free PDF tools <span>and shipping label croppers</span></h1>
   <p>Merge or split PDFs, reduce PDF file size, convert JPG to PDF, and sign documents in your browser. Crop Amazon, Flipkart, and Meesho shipping label PDFs for 4×6 thermal printing.</p>
   <div class="home-actions"><a class="button primary" href="#all-tools">Find your tool</a><a class="button secondary" href="#shipping-labels">I sell on marketplaces</a></div>
   <div class="hero-checks"><span>Free to use</span><span>No sign-up needed</span><span>Browser-based processing</span></div>
  </div>
  <div class="home-preview">
   <div class="home-preview-bar">Shipping label crop preview</div>
   <div class="home-preview-stage home-label-comparison">
    <figure>
     <figcaption><strong>Before</strong> · A4 with invoice</figcaption>
     <div class="home-sheet" aria-hidden="true">
      ${sampleLabel}
      <div class="home-invoice"><strong>Tax invoice</strong><span>Invoice DEMO-10482</span><span>Sample item · Qty 1</span></div>
     </div>
    </figure>
    <figure>
     <figcaption><strong>After</strong> · 4×6 thermal label</figcaption>
     <div class="home-thermal-label" aria-hidden="true">${sampleLabel}</div>
    </figure>
    <p class="home-label-sample">Illustrative sample</p>
   </div>
   <div class="home-preview-footer"><a class="button primary small" href="#shipping-labels">Choose a marketplace</a></div>
  </div>
 </div></section>
 <section class="container tool-section" id="shipping-labels"><div class="home-seller">
  <div class="center-heading"><div class="eyebrow">For marketplace sellers</div><h2>Crop shipping labels for 4×6 thermal printing</h2><p>Crop Amazon or Meesho labels to 4×6 inches. For Flipkart seller PDFs, you can also print labels on A4, keep matched tax invoices, sort by courier, and create SKU picklists.</p></div>
  <div class="seo-related">${tools.filter(t=>t.category==='Shipping labels').map(t=>`<a href="/${t.id}"><strong>${t.name}</strong><span>${t.desc}</span></a>`).join('')}</div>
  <div class="home-actions"><a class="button secondary small" href="/blog#shipping-guides">Shipping label guides</a></div>
 </div>
 <dl class="home-stats" aria-label="PDFTech shipping and security stats">
  <div><dt>Shipping labels cropped</dt><dd>80,00,000+</dd></div>
  <div><dt>Settlements reconciled</dt><dd>₹40+ crore</dd></div>
  <div><dt>Packing workflows</dt><dd>10× faster</dd></div>
  <div><dt>A++ grade security</dt><dd>100% client-side</dd></div>
 </dl>
 </section>
 <section class="container tool-section" aria-labelledby="popular-pdf-tasks">
  <div class="section-heading"><div><h2 id="popular-pdf-tasks">Popular PDF tasks</h2></div></div>
  <div class="seo-related">
   <a href="/merge-pdf"><strong>Merge PDF files</strong><span>Combine multiple PDFs in the order you choose.</span></a>
   <a href="/compress-pdf"><strong>Compress a PDF</strong><span>Reduce PDF file size for uploads and email.</span></a>
   <a href="/crop-pdf"><strong>Crop PDF pages</strong><span>Trim visible page margins or select a label area.</span></a>
   <a href="/jpg-to-pdf"><strong>Convert JPG to PDF</strong><span>Combine JPG and PNG images into one PDF.</span></a>
   <a href="/pdf-to-word"><strong>Extract PDF text to Word</strong><span>Export selectable text as an editable DOCX.</span></a>
   <a href="/ocr-pdf"><strong>Make a scanned PDF searchable</strong><span>Use English OCR to recognize text in scanned pages.</span></a>
  </div>
 </section>
 <section class="container tool-section" id="all-tools"><div class="section-heading"><div><h2>All PDF tools</h2><p>Search or filter by category.</p></div><label class="search">${icon('search')}<input id="tool-search" type="search" placeholder="Find a PDF tool…" aria-label="Search PDF tools"></label></div><div class="filters" role="group" aria-label="Tool categories">${['All tools','Shipping labels','Organize','Convert','Edit & sign','Optimize','Security'].map((name,i)=>`<button class="filter ${i===0?'active':''}" data-category="${name}" aria-pressed="${i===0}">${name}</button>`).join('')}</div><div class="tool-grid" id="tool-grid"></div><p class="tool-footnote">${icon('shield-check')} Document processing runs in your browser. Server storage is disabled.</p></section>
 <section class="container home-editor">
  <div><div class="eyebrow">PDF editing and signing</div><h2>Add text or a signature to a PDF</h2><p>Place notes and signatures where you need them, then save the finished document to your device.</p>
   <div class="home-actions"><a class="button primary" href="/edit-pdf">Add text to PDF</a><a class="button secondary" href="/sign-pdf">Sign PDF</a></div>
  </div>
  <div class="home-preview" aria-hidden="true"><div class="home-preview-bar">Document.pdf</div><div class="home-preview-stage"><div class="home-paper home-editor-paper"><div></div><div></div><span>Reviewed</span><div></div><em>Signature</em></div></div></div>
 </section>
 <section class="how" id="how-it-works"><div class="container"><div class="center-heading"><h2>From to-do to done. In three steps.</h2><p>A smoother way to work with your documents.</p></div><div class="steps"><div class="step"><h3><span class="step-number">01</span> Choose your tool</h3><p>Find the right tool for the task,<br>from a quick conversion to a final signature.</p></div><div class="step"><h3><span class="step-number">02</span> Make it yours</h3><p>Drop in your files, preview your pages,<br>and adjust a few simple settings.</p></div><div class="step"><h3><span class="step-number">03</span> Download. And done.</h3><p>Save your finished file to your device.<br>Ready for whatever comes next.</p></div></div></div></section>
 <section class="container privacy-section" id="privacy"><div class="privacy-panel"><div class="privacy-copy"><div class="eyebrow">Your documents, your control</div><h2>Your files are your business.</h2><p>Contracts, invoices, or that very important first draft. Document processing runs in your browser. This deployment does not upload or store your selected files on a server.</p></div><div class="privacy-facts"><span>${icon('hard-drive')} Processed on your device</span><span>${icon('user-round-check')} No account required</span><span>${icon('lock-keyhole')} Server storage disabled</span></div></div></section>
 <section class="faq-section"><h2>A few things you might be wondering</h2><details><summary>Is PDFTech free to use?</summary><p>Yes. All ${tools.length} tools are free, with no account or subscription required. You can process files up to 50 MB each, with a maximum of 100 MB per task. PDFs can contain up to 500 pages; image conversion and compression support up to 100 pages per task.</p></details><details><summary>Where do my files go?</summary><p>Files are processed in your browser. Server upload storage is disabled for this deployment. Your current workspace is cleared when you leave the tool or refresh the page.</p></details><details><summary>Can I use PDFTech on my phone?</summary><p>Yes. Open PDFTech in a modern browser on your phone, tablet, or computer. Larger documents can take longer on devices with less memory.</p></details><details><summary>Which files and PDF features are supported?</summary><p>Use standard, unprotected PDFs or JPG and PNG images. Text editing adds new text without changing existing content. Drawn signatures are visual signatures. PDF to Text extracts selectable text; OCR is available as a separate tool for English scans. Compression converts pages to images, so searchable text, links, forms, and original digital signatures may be lost. Office conversion uses a local browser engine and requires an HTTPS host with cross-origin isolation headers. It needs more memory than basic tools.</p></details></section>
 <section class="container home-bottom"><div class="home-seller center-heading"><h2>Ready to crop your shipping labels?</h2>
  <div class="home-actions"><a class="button primary" href="#shipping-labels">Choose a marketplace</a><a class="button secondary" href="#all-tools">Browse all tools</a></div>
 </div></section>
 </div>`;}
export function homeHtml(){return homeMarkup().replace('<div class="tool-grid" id="tool-grid"></div>','<div class="tool-grid" id="tool-grid">'+tools.map(t=>'<a class="tool-card" href="/'+t.id+'" style="--color:'+t.color+';--tint:'+t.tint+'"><div class="tool-icon">'+toolIcon(t)+'</div><div><h3>'+t.name+'</h3><p>'+t.desc+'</p></div></a>').join('')+'</div>');}
