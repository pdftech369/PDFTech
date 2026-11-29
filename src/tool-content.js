import { toolSlug } from './urls.js';
import { marketplaceIcon } from './tool-icons.js';
import { tools, acceptedInput } from './tools.js';
export const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const origin='https://pdftech.in';
export const homeTitle='Free PDF Tools Online & 4×6 Label Croppers | PDFTech';
export const homeDescription='Merge, split, compress, convert, and sign PDFs online. Crop Amazon, Flipkart, and Meesho labels for 4×6 thermal printing. Free browser tools with no sign-up.';
export const siteSchema=[{'@type':'Organization','@id':origin+'/#organization',name:'PDFTech',url:origin+'/',logo:origin+'/social/logo.png'},{'@type':'WebSite','@id':origin+'/#website',name:'PDFTech',url:origin+'/',inLanguage:'en',publisher:{'@id':origin+'/#organization'}}];
export function socialPreview(tool){
 return{image:origin+'/social/'+(tool?.id||'pdftech')+'.jpg',alt:tool?'PDFTech · '+tool.name:'PDFTech · PDF tools and shipping label croppers'};
}
export const jsonLd=graph=>JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c');

// Specific review guidance for each operation, based on the implemented engines.
const notes={
 'amazon-label-cropper':'Automatic cropping trims supported Amazon labels and uses local OCR for image-only pages. Matched invoices supply SKU and quantity and can be kept in the output. For a combined page or an unrecognized scan, use a custom rectangle to select the label. Preview the barcode before printing.',
 'flipkart-label-cropper':'Automatic detection supports the verified Flipkart STD layout and compact pre-cropped labels. Other layouts and scans need a manual crop. Invoice matching uses unique order IDs within each source PDF and stops on ambiguity. Review unknown metadata and scan a test barcode before batch printing.',
 'meesho-label-cropper':'The cropper preserves the shipping artwork and product table. It detects invoices using page landmarks and can use local OCR for scans. If detection fails, enter a custom rectangle as percentages from the top left. Preview the result before printing.',
 'compress-pdf':'Balanced, Smallest file and Clearer pages rebuild pages as images. Selectable text, links, forms, annotations and digital signatures may be lost. Savings are not guaranteed; keep the original or try Lossless compression first.',
 'merge-pdf':'Arrange selected files before merging, then check the boundary between each source document. Use Organize PDF afterward if individual pages need moving. Existing certificate signatures may no longer validate after modification.',
 'jpg-to-pdf':'Choose JPG or PNG images, then set page size, orientation and margins. Images become PDF pages; conversion alone does not recognize text. Use OCR separately if you need searchable English text.',
 'edit-pdf':'This adds a text overlay at a chosen position and font size. It does not replace existing PDF text and must not be used to hide confidential content. Use Redact a region for that workflow.',
 'sign-pdf':'Draw, type or upload a PNG/JPG signature, then place, move and resize it on the preview. Multiple placements can span pages. These are visual signatures, not certificate-based digital signatures.',
 'pdf-to-jpg':'Choose Standard (90 dpi) or High (144 dpi). Multiple pages download as images in a ZIP. The images do not retain selectable text, working links or PDF form fields.',
 'split-pdf':'Enter file page positions, such as 1, 3-5, rather than printed labels. The output keeps selected pages; Delete pages keeps the remainder instead. Check page order in the downloaded PDF.',
 'organize-pdf':'Use page selections to set the order and omit pages you no longer need. Check the downloaded sequence before adding page numbers or merging additional attachments.',
 'rotate-pdf':'Choose a right-angle rotation and the pages it applies to. Rotation changes orientation; it does not correct a skewed camera photo or remove content outside a crop.',
 'watermark-pdf':'Set watermark text, size, opacity and placement. A watermark adds visible text but does not prevent copying or replace password protection. Check that it does not obscure important details.',
 'number-pdf':'Set a starting number from 1 to 9999 and choose bottom-left, bottom-center or bottom-right placement. Number after arranging pages, and check existing footers for overlap.',
 'pdf-to-text':'Extracts existing selectable text into a plain-text file. It does not recognize text inside scanned images. Use OCR PDF for English scans and review the reading order of columns.',
 'delete-pages':'Select the pages to remove, not the ones to keep. At least one page must remain in the output. Use Split PDF to extract a positive selection into a separate document.',
 'reverse-pages':'The last page becomes the first and the first becomes the last. This is useful for scans saved backward; it does not reverse the text or artwork within each page.',
 'duplicate-pages':'Copies the requested page positions and appends them to the document. Recheck the final page count and order when duplicating more than one range.',
 'add-blank-page':'Choose the insertion position and the number of blank pages. Position 0 inserts before the first page. Blank pages change file positions used by later page-selection operations.',
 'alternate-merge':'Choose the PDFs in order; the tool takes a page from each file in turn. Confirm the result when source documents have different page counts.',
 'duplex-collate':'Select front scans followed by back scans. The back sequence is reversed before interleaving. Check the first front/back pair against the originals before using the assembled document.',
 'overlay-pdf':'The second PDF is drawn over the first with adjustable opacity. Page sizes may differ, so inspect alignment and text overlap on the result.',
 'n-up-pdf':'Choose a sheet size and the number of pages per sheet. Fitting more pages reduces their displayed size; check that small print stays legible before printing.',
 'pdf-booklet':'Reorders pages for booklet-style double-sided printing on a chosen paper size. Printer duplex settings and binding direction still need a physical test sheet.',
 'combine-single-page':'Stacks selected pages vertically into one long page. Very long output may be unsuitable for ordinary printing or viewers with page-size limits.',
 'divide-pages':'Split every page into horizontal or vertical halves. Choose the direction that matches your two-up scan, then inspect the output reading order.',
 'crop-pdf':'Set a rectangle as percentages of the page. Crop currently requires unrotated pages. Cropping changes the visible area and does not safely remove hidden confidential content.',
 'resize-pdf':'Fits pages onto A4, Letter or A3 sheets. Scaling can change the apparent size of text and artwork; inspect the result at the size you plan to print.',
 'rotate-custom':'Applies a clockwise angle between -360 and 360 degrees and expands the page canvas. This rotates artwork rather than performing perspective correction.',
 'split-each-page':'Creates a separate PDF for every source page and packages the results in a ZIP. Extract the archive before submitting individual page PDFs.',
 'split-by-size':'Set a maximum target in MB per part. A single page that exceeds the target may need compression first. Check every generated part against the receiving service’s actual limit.',
 'split-by-text':'Enter a phrase found in selectable PDF text. Matching pages start new parts. Image-only scans need a searchable text layer before text matching can work.',
 'split-by-bookmarks':'Uses top-level PDF bookmarks as section boundaries. A file without usable bookmarks needs page-based splitting or bookmarks added first.',
 'pdf-to-zip':'Bundles the selected original PDFs into a ZIP; it does not merge their pages. ZIP packaging does not guarantee meaningful size savings on already compressed PDFs.',
 'page-dimensions':'Downloads page sizes and rotation values as JSON. PDF point measurements describe the page geometry, rather than the resolution of embedded images.',
 'view-metadata':'Downloads document information as JSON. Metadata is descriptive and may be missing or inaccurate; it is not proof of authorship or document authenticity.',
 'edit-metadata':'Set document title, author, subject and comma-separated keywords. Updating these values does not change visible page text or certify who created the document.',
 'remove-metadata':'Removes supported document information and the XMP metadata stream. It does not promise to remove names or other personal information visible on pages.',
 'remove-annotations':'Removes annotations including comments, links and form widgets. Existing form values can be lost; flatten completed fields first if those values must remain visible.',
 'flatten-pdf':'Makes filled form fields permanent page content. Keep an editable original and verify all field values. This does not encrypt the file or flatten every possible interactive PDF feature.',
 'form-filler':'Supply JSON using the document’s field names. Supported fields include text, checkbox, dropdown and radio controls. Inspect form fields first when names or accepted values are unknown.',
 'form-fields':'Exports field names, types and current values as JSON. Use those names when filling a form; the exported JSON may itself contain personal information.',
 'form-creator':'Use a JSON field list to add text boxes or checkboxes. Coordinates are PDF points measured from the bottom left, not screen pixels. Check names, bounds and page numbers.',
 'header-footer':'Set header or footer text and use {page} and {total} for numbering. Existing content is not moved out of the way, so inspect margins for overlap.',
 'bates-numbering':'Set a prefix, starting number and minimum digit count. The visible identifier sequence is added to pages; it does not establish legal authenticity or chain of custody.',
 'add-page-labels':'Sets viewer page labels with a prefix and starting number. Labels can differ from file positions and are distinct from visible numbers printed on the page.',
 'bookmark':'Provide a JSON list of titles and integer page positions. The tool creates top-level bookmarks rather than a nested outline. Check destinations after any page reordering.',
 'table-of-contents':'Adds a contents page from existing top-level bookmarks. Review the generated headings and destinations; a document without suitable bookmarks needs preparation first.',
 'extract-attachments':'Downloads embedded files as a ZIP. Treat extracted attachments as untrusted files and inspect their types before opening them outside the browser.',
 'add-attachments':'Select a PDF first, followed by the files to embed. Attachments are stored as document entries without executing them. The receiving PDF viewer must support attachments to expose them.',
 'remove-attachments':'Removes supported embedded-file entries and attachment annotations. This operation is separate from removing visible text or images on document pages.',
 'protect-pdf':'Uses QPDF to add AES-256 encryption with an opening password. Enter a matching confirmation and keep the password somewhere safe; PDFTech has no password-recovery service.',
 'unlock-pdf':'Requires the document password to remove encryption. It does not crack unknown passwords. Use only documents you are authorized to unlock.',
 'change-permissions':'Set an owner password and printing/copying preferences. Viewer enforcement varies, so permissions should not be treated as a guarantee that content cannot be copied.',
 'linearize-pdf':'Rewrites document structure for progressive loading in compatible viewers. Actual viewing speed also depends on the host, network, file contents and viewer support.',
 'repair-pdf':'Attempts a QPDF structural rebuild. Some damaged or incomplete documents cannot be recovered. Preserve the input and verify every recovered page.',
 'lossless-compress':'Optimizes PDF streams without deliberately rendering pages into images. Already optimized files may have little or no size reduction; compare the actual output size.',
 'fingerprint-pdf':'Computes a SHA-256 fingerprint of the original file bytes and downloads a checksum record. A matching hash checks byte equality, not whether a document’s claims are true.',
 'rasterize-pdf':'Rebuilds selected pages as images. Text layers and interactive features on rebuilt pages are removed; retain the original if you need those features later.',
 'sanitize-pdf':'Rebuilds every visible page as an image in a new PDF, discarding text layers, forms, scripts, metadata and attachments. Check the visible pages for information that still needs redaction.',
 'redact-pdf':'Choose pages and a percentage-based rectangle. All pages are rebuilt as images; the selected region is removed and text layers and attachments are discarded. Inspect every affected page before sharing.',
 'pdf-to-greyscale':'Creates grayscale page images. Color distinctions in charts can become difficult to interpret, and rebuilt pages no longer retain their original text and interactive structure.',
 'invert-colors':'Inverts image colors on selected pages. Photographs and chart legends change along with text backgrounds. This produces a transformed visual copy rather than a viewer-only dark mode.',
 'adjust-colors':'Set brightness and contrast percentages for selected page images. Strong settings can obscure faint marks or highlights; compare the exported copy with the original.',
 'background-color':'Adds a chosen background behind existing page artwork. An opaque white page image can cover the new background, so the change may not be visible on scans.',
 'remove-blank-pages':'Uses a conservative rendered-pixel threshold to identify blank-looking pages. Faint marks may affect detection; verify that no required page was removed.',
 'pdf-to-png':'Exports complete rendered pages as PNG images. PNG encoding is lossless for the rendered pixels, but the PDF’s text, vectors and forms become a flat image.',
 'pdf-to-webp':'Exports rendered pages in WebP format when the browser supports WebP encoding. Confirm the receiving application accepts WebP before choosing it over PNG or JPG.',
 'pdf-to-bmp':'Exports uncompressed bitmap page images. BMP files can be much larger than JPG or WebP output, so check storage and upload requirements.',
 'pdf-to-tiff':'Exports selected pages as individual TIFF images in a ZIP. Extract the files and check that the receiving application supports the generated TIFF format.',
 'pdf-to-svg':'Creates SVG files containing rendered page images. The export does not reconstruct editable vector paths, text objects or original diagram shapes.',
 'pdf-to-cbz':'Packages selected page images as PNG files in a comic-book ZIP archive. Reading order follows the output page sequence; use a CBZ-compatible reader.',
 'image-to-pdf':'Accepts JPG, PNG, WebP, BMP and TIFF images. Image pages are combined into a PDF; OCR is a separate operation and unsupported image variants may fail to decode.',
 'scan-to-pdf':'Requests camera capture where supported and combines selected document photos. It does not automatically detect edges or correct perspective. Use English OCR separately for searchable text.',
 'cbz-to-pdf':'Reads JPG, PNG and WebP pages from an unencrypted comic archive in filename order. Archive expansion and image-page limits apply; check that numbered filenames sort as expected.',
 'txt-to-pdf':'Decodes UTF-8 text and writes paginated text using standard Latin font support. Characters outside the supported range may be replaced; review non-English text before distributing.',
 'markdown-to-pdf':'Converts Markdown source as readable plain text. Markdown styling is not rendered, so headings, code fences and markup may appear as source text.',
 'html-to-pdf':'Extracts local HTML text into a text PDF. CSS layout, scripts and remote resources are not executed. It is not a pixel-perfect webpage screenshot converter.',
 'json-to-pdf':'Requires valid JSON and formats it into a paginated text PDF. It is suitable for reading structured data, not for reproducing an application’s interactive data view.',
 'xml-to-pdf':'Converts XML text content without executing resources. Document type declarations and entities are rejected. The output does not preserve an XML stylesheet’s layout.',
 'csv-to-pdf':'Converts CSV cell contents into a paginated text document. Wide tables may need a different layout workflow; review column readability and wrapped lines.',
 'epub-to-pdf':'Reads chapter text from an unencrypted EPUB. Original illustrations and page layout are not retained. Protected ebooks are not supported.',
 'pdf-to-markdown':'Exports selectable text with page headings as Markdown. It does not reconstruct the original heading hierarchy, tables or image layout.',
 'pdf-to-json':'Exports page text, dimensions and supported metadata as structured JSON. Check the resulting text order before using it in a downstream data pipeline.',
 'pdf-to-html':'Exports selectable text to self-contained escaped HTML. Original CSS layout and interactive PDF features are not reproduced.',
 'pdf-to-word':'Exports selectable text into an editable DOCX. Original page layout, images and complex formatting are not retained; run OCR separately on English scans first.',
 'pdf-to-csv':'Groups positioned selectable text into CSV rows. Complex tables may need manual column correction; image-only tables require text recognition first.',
 'pdf-to-excel':'Exports positioned text rows into an XLSX spreadsheet. It does not recover original spreadsheet formulas or reliably reconstruct every complex table.',
 'pdf-to-epub':'Creates a reflowable EPUB from selectable PDF text. Fixed page layout and illustrations are not retained; check paragraph order in an EPUB reader.',
 'pdf-to-pptx':'Creates PowerPoint slides containing page images. Text inside those images cannot be edited as individual PowerPoint text objects.',
 'extract-images':'Extracts supported embedded bitmap images from selected pages. This differs from rendering a whole page and may not recover every image representation in every PDF.',
 'extract-tables':'Exports selectable text rows as CSV rather than recognizing every table structure. Check multi-line cells and column alignment before using the data.',
 'posterize-pdf':'Tiles each page across a chosen grid of paper sheets. Check the row and column count and make a small print test before printing the full poster.',
 'scanner-effect':'Creates a high-contrast grayscale raster copy. Fine gray details may disappear at the threshold; keep the original for evidence and detailed artwork.',
 'remove-restrictions':'Uses the owner password to remove supported PDF permissions. It does not recover unknown passwords or establish permission to use someone else’s document.',
 'svg-to-pdf':'Sanitizes and rasterizes a local SVG into a PDF. Scripts and external resources are excluded, and the result is not an editable vector reconstruction.',
 'fb2-to-pdf':'Reads FictionBook XML text and converts it to a text PDF. Images and original page layout are not retained; check unsupported characters in the result.',
 'ocr-pdf':'Recognizes English scans with a locally loaded Tesseract model and exports plain text or a searchable PDF. Accuracy depends on image quality; verify names, dates and numbers.'
};
const officeDetails={
 'word-to-pdf':'Check paragraph breaks, tables, fonts and headers in the converted Word document.',
 'excel-to-pdf':'Set print areas and orientation in the workbook first; check columns, charts and page breaks.',
 'powerpoint-to-pdf':'Check slide boundaries, fonts and artwork. A PDF is a static copy and cannot preserve presentation animations.',
 'odt-to-pdf':'Check OpenDocument text pagination, fonts and tables against the original.',
 'ods-to-pdf':'Review sheet print areas, numeric values and page breaks after spreadsheet conversion.',
 'odp-to-pdf':'Review OpenDocument slides as static PDF pages; animation and slide interaction are not retained.',
 'rtf-to-pdf':'Review RTF font substitutions and page layout before distributing the PDF.',
 'odg-to-pdf':'Check drawing page sizes, shapes and text placement against the original OpenDocument drawing.'
};
for(const [id,note] of Object.entries(officeDetails))notes[id]=note+' The browser Office engine requires HTTPS or localhost with cross-origin isolation, downloads a large module on first use, and may not run on low-memory devices. Complex documents can render differently.';

const relatedGroups=[['amazon-label-cropper','flipkart-label-cropper','meesho-label-cropper','crop-pdf'],['merge-pdf','split-pdf','organize-pdf','number-pdf'],['compress-pdf','lossless-compress','split-by-size','linearize-pdf'],['jpg-to-pdf','pdf-to-jpg','image-to-pdf','scan-to-pdf'],['sign-pdf','edit-pdf','form-filler','flatten-pdf'],['protect-pdf','unlock-pdf','change-permissions','remove-restrictions'],['crop-pdf','redact-pdf','sanitize-pdf','remove-metadata'],['ocr-pdf','pdf-to-text','pdf-to-word','extract-tables'],['rotate-pdf','rotate-custom','resize-pdf','organize-pdf']];
relatedGroups.push(
 ['delete-pages','duplicate-pages','add-blank-page','reverse-pages','split-pdf'],
 ['alternate-merge','duplex-collate','overlay-pdf','merge-pdf'],
 ['n-up-pdf','pdf-booklet','posterize-pdf','resize-pdf'],
 ['combine-single-page','divide-pages','split-each-page','split-pdf'],
 ['split-by-text','split-by-bookmarks','split-by-size','split-pdf'],
 ['page-dimensions','view-metadata','edit-metadata','remove-metadata'],
 ['form-fields','form-creator','form-filler','flatten-pdf','remove-annotations'],
 ['header-footer','bates-numbering','add-page-labels','number-pdf'],
 ['bookmark','table-of-contents','split-by-bookmarks','add-page-labels'],
 ['extract-attachments','add-attachments','remove-attachments','pdf-to-zip'],
 ['repair-pdf','linearize-pdf','lossless-compress','fingerprint-pdf'],
 ['rasterize-pdf','sanitize-pdf','scanner-effect','pdf-to-greyscale'],
 ['adjust-colors','invert-colors','pdf-to-greyscale','background-color'],
 ['remove-blank-pages','delete-pages','organize-pdf','scan-to-pdf'],
 ['pdf-to-png','pdf-to-webp','pdf-to-bmp','pdf-to-tiff','pdf-to-svg','pdf-to-jpg'],
 ['cbz-to-pdf','pdf-to-cbz','image-to-pdf','jpg-to-pdf'],
 ['txt-to-pdf','markdown-to-pdf','html-to-pdf','pdf-to-text'],
 ['json-to-pdf','xml-to-pdf','csv-to-pdf','pdf-to-json'],
 ['epub-to-pdf','fb2-to-pdf','pdf-to-epub','pdf-to-text'],
 ['pdf-to-markdown','pdf-to-html','pdf-to-word','pdf-to-text'],
 ['pdf-to-csv','pdf-to-excel','extract-tables','ocr-pdf'],
 ['pdf-to-json','view-metadata','page-dimensions','pdf-to-text'],
 ['pdf-to-pptx','extract-images','pdf-to-png','pdf-to-jpg'],
 ['svg-to-pdf','image-to-pdf','pdf-to-svg','pdf-to-png'],
 ['word-to-pdf','excel-to-pdf','powerpoint-to-pdf','odt-to-pdf','ods-to-pdf','odp-to-pdf','rtf-to-pdf','odg-to-pdf']
);
const relatedToolOverrides = {
 'edit-pdf': ['watermark-pdf', 'sign-pdf', 'form-filler'],
 'flatten-pdf': ['remove-annotations', 'form-filler', 'form-fields'],
 'delete-pages': ['remove-blank-pages', 'organize-pdf', 'split-pdf'],
 'pdf-to-svg': ['svg-to-pdf', 'pdf-to-png', 'extract-images'],
 'powerpoint-to-pdf': ['odp-to-pdf', 'odg-to-pdf', 'pdf-to-pptx'],
 'excel-to-pdf': ['ods-to-pdf', 'csv-to-pdf', 'pdf-to-excel'],
 'word-to-pdf': ['rtf-to-pdf', 'odt-to-pdf', 'pdf-to-word']
};
export function relatedTools(tool){
 const overrides=relatedToolOverrides[tool.id];
 if(overrides)return overrides.map(id=>tools.find(t=>t.id===id));
 const ids=relatedGroups.find(group=>group.includes(tool.id));
 return (ids?ids.filter(id=>id!==tool.id).map(id=>tools.find(t=>t.id===id)):tools.filter(t=>t.category===tool.category&&t.id!==tool.id)).slice(0,3);
}
const labelFaqs={
 'amazon-label-cropper':{question:'Can I print Amazon shipping labels on a 4×6 thermal printer?',answer:'Choose 4×6 inches as the output size. In the print dialog, select 4×6-inch paper and print at actual size (100%). Check that the full barcode is visible and scan a test label before printing a batch.'},
 'flipkart-label-cropper':{question:'Can I keep Flipkart invoices and create a packing picklist?',answer:'Yes. Turn on Keep Invoice to include uniquely matched invoices with their labels. Generate a packing picklist from supported PDFs and sort shipments by courier, seller or packaging. Choose cropped size, 4×6-inch pages or four labels per A4 sheet.'},
 'meesho-label-cropper':{question:'How do I crop a Meesho shipping label without the invoice?',answer:'Choose Remove invoice and generate your labels. The crop includes the product table. If detection fails, use a custom rectangle to select the shipping area and product details. Choose 4×6 thermal or four labels per A4 sheet.'}
};
const toolGuides={
 'amazon-label-cropper':['print-amazon-shipping-labels-4x6','How to crop and print Amazon shipping labels on 4×6 paper'],
 'flipkart-label-cropper':['flipkart-label-crop-guide','Read the Flipkart label crop, invoice and picklist guide'],
 'meesho-label-cropper':['crop-meesho-label-without-invoice','How to crop a Meesho shipping label without the invoice'],
 'compress-pdf':['how-to-compress-pdf','How to compress a PDF for email or an upload form'],
 'merge-pdf':['how-to-merge-pdf','How to merge PDF files in the right order'],
 'split-pdf':['how-to-split-pdf','How to split a PDF and keep only the pages you need'],
 'jpg-to-pdf':['jpg-to-pdf-guide','How to turn JPG and PNG images into a PDF'],
 'pdf-to-jpg':['pdf-to-jpg-guide','How to export PDF pages as JPG images'],
 'number-pdf':['how-to-add-page-numbers','How to add page numbers to a PDF']
};
const searchMetadata={
 'amazon-label-cropper':{title:'Amazon Label Cropper for 4×6 Thermal & A4 | PDFTech',description:'Crop Amazon shipping label PDFs for 4×6 thermal or A4 printing. Keep matched invoices, separate review orders and create SKU picklists in your browser.'},
 'flipkart-label-cropper':{title:'Flipkart Label Cropper for 4×6 Thermal & A4 | PDFTech',description:'Crop Flipkart shipping label PDFs for 4×6 thermal or A4 printing. Keep matched invoices, sort labels by courier, and generate SKU picklists in your browser.'},
 'meesho-label-cropper':{title:'Meesho Label Cropper for 4×6 Thermal & A4 | PDFTech',description:'Crop and sort Meesho shipping labels, keep or remove invoices, and print 4×6 thermal or A4 sheets with packing picklists.'},
 'crop-pdf':{title:'Crop PDF Online and Trim Page Margins | PDFTech',description:'Crop PDF pages online by setting a visible crop rectangle. Trim blank margins or fit a specific area, such as a shipping label.'},
 'compress-pdf':{title:'Compress PDF Online and Reduce File Size | PDFTech',description:'Reduce PDF file size in your browser for email and uploads. Choose balanced compression, a smaller file, or clearer pages.'},
 'ocr-pdf':{title:'OCR PDF Online and Make Scans Searchable | PDFTech',description:'Recognize English text in scanned PDF pages. Export plain text or download a searchable PDF using browser-based OCR.'}
};
export function toolInfo(tool){
 if(!notes[tool.id])throw new Error('Missing factual tool guidance: '+tool.id);
 const formats=tool.image?'JPG and PNG images':acceptedInput[tool.input]||'Unprotected PDF files';
 const settings=tool.fields?.length?tool.fields.map(([,label,type,,values])=>label+(type==='select'?': '+values.map(([,name])=>name).join(', '):'')).join('; '):({
  'compress-pdf':'Choose Balanced, Smallest file or Clearer pages.',
  'merge-pdf':'Arrange files in the order they should appear.',
  'jpg-to-pdf':'Set image order, page size, orientation and margins.',
  'sign-pdf':'Create a signature, choose a page, then place and resize it.',
  'edit-pdf':'Set page selection, text, placement and font size.',
  'pdf-to-jpg':'Choose pages and Standard or High image quality.',
  'organize-pdf':'Set the desired page order and omit unwanted pages.',
  'number-pdf':'Set the starting number and bottom placement.',
  'rotate-pdf':'Choose pages and a right-angle rotation.',
  'watermark-pdf':'Set page selection, watermark text, size, placement and opacity.'
 }[tool.id]||'Review the selected input and the operation described below.');
 const intro=officeDetails[tool.id]?`Convert ${tool.name.replace(' to PDF','')} files to PDF locally using the browser Office engine. Review pagination and formatting before sharing the download.`:tool.intro;
 const labelFaq=labelFaqs[tool.id];
 const metadata=searchMetadata[tool.id];
 const description=metadata?.description ?? `${tool.name} with PDFTech. ${intro} ${tool.id==='sign-pdf'?'Add a visual signature in your browser.':'No sign-up required.'}`;
 const steps=[`Open ${tool.name} and choose ${tool.multiple?'your files':'your file'} (${formats}).`,settings,`Select “${tool.action}” and keep the tab open while processing finishes.`,`Download the result and check ${tool.id==='fingerprint-pdf'?'the checksum against the intended original file':'its content before sharing; retain your original file'}.`];
 if(['flipkart-label-cropper','amazon-label-cropper','meesho-label-cropper'].includes(tool.id))steps.splice(1,2,'Choose a print layout and set invoice, sorting and picklist preferences.','Select “Generate labels” and preview the result before downloading.');
 const faqs=[{question:`What does PDFTech’s ${tool.name} tool do?`,answer:intro},{question:`What should I check when using ${tool.name}?`,answer:notes[tool.id]},{question:`Does ${tool.name} upload my document for processing?`,answer:`No. Server upload storage is disabled for this deployment. Document processing runs in your browser. Engine assets may download, and optional consented analytics is separate from document processing. See the privacy policy.`}];
 if(labelFaq)faqs.splice(1,0,labelFaq);
 return{title:metadata?.title ?? `${tool.name} Online Free | PDFTech`,description,intro,note:notes[tool.id],formats,settings,steps,faqs,related:relatedTools(tool)};
}
const flipkartExample = `<section id="worked-example">
 <h2>Example of cropping a Flipkart label for 4×6 thermal printing</h2>
 <p>Try this synthetic seller order to see how PDFTech crops a Flipkart shipping label from an A4 PDF. Choose 4×6 thermal for a label printer. Turn off Keep Invoice for a label-only PDF, or enable it to place the matched tax invoice on the next page.</p>
 <figure><img class="label-example-image" src="/examples/flipkart/before-after.png" width="800" height="530" loading="lazy" alt="Original A4 order PDF with an invoice below the label, beside the cropped 4 by 6 inch label"><figcaption>Output from PDFTech using sample data.</figcaption></figure>
 <ul>
  <li><a href="/examples/flipkart/sample-order.pdf" download>Download the synthetic A4 order PDF</a></li>
  <li><a href="/examples/flipkart/label-4x6.pdf" download>Download the cropped 4 × 6 label</a></li>
  <li><a href="/examples/flipkart/label-with-invoice.pdf" download>Download the label and matched invoice</a></li>
 </ul>
</section>`;

export function toolContent(tool){
 const info=toolInfo(tool),guide=toolGuides[tool.id];
 return `<article class="seo-content" aria-label="${esc(tool.name)} guide"><section><h2>What does ${esc(tool.name)} do?</h2><p>${esc(info.intro)}</p></section><section><h2>How to use ${esc(tool.name)}</h2><ol>${info.steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol></section>${tool.id==='flipkart-label-cropper'?flipkartExample:''}<section><h2>Supported files and settings</h2><p><strong>Input:</strong> ${esc(info.formats)}.</p><p>${esc(info.settings)}</p><h3>Important limitations</h3><p>${esc(info.note)}</p><p>Up to 50 MB per file, 100 MB and 30 files per task. Ordinary PDFs support up to 500 pages; image processing is limited to 100 pages and a cumulative pixel budget. Available device memory may impose a lower practical limit.</p></section><section><h2>${esc(tool.name)} questions</h2>${info.faqs.map(faq=>`<details><summary>${esc(faq.question)}</summary><p>${esc(faq.answer)}</p></details>`).join('')}</section><section><h2>Related PDF tools</h2><div class="seo-related">${info.related.map(t=>`<a href="/${toolSlug(t.id)}"><strong>${marketplaceIcon(t.id)}${esc(t.name)}</strong><span>${esc(t.desc)}</span></a>`).join('')}</div>${guide?`<p><a href="/blog/${guide[0]}">${esc(guide[1])}</a></p>`:''}<p><a href="/blog">Read PDFTech’s document guides</a> · <a href="/faq">General questions and limits</a> · <a href="/privacy-policy">Privacy policy</a></p></section></article>`;
}
export function toolSchema(tool){
 const info=toolInfo(tool),url=origin+'/'+toolSlug(tool.id);
 return [...siteSchema,{'@type':'WebApplication','@id':url+'#application',name:tool.name,description:info.intro,url,applicationCategory:'UtilitiesApplication',operatingSystem:'Modern web browser',browserRequirements:'JavaScript, WebAssembly for selected tools',isAccessibleForFree:true,offers:{'@type':'Offer',price:'0',priceCurrency:'INR'},provider:{'@id':origin+'/#organization'}},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'PDFTech',item:origin+'/'},{'@type':'ListItem',position:2,name:tool.name,item:url}]},{'@type':'FAQPage',mainEntity:info.faqs.map(faq=>({'@type':'Question',name:faq.question,acceptedAnswer:{'@type':'Answer',text:faq.answer}}))}];
}
