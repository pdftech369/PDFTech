import { flipkartFields } from './flipkart-settings.js';
const pageField = ['pages','Pages','text',''];
const number = (key,label,value,min,max) => [key,label,'number',String(value),min,max];
const text = (key,label,value='') => [key,label,'text',value];
const choice = (key,label,values) => [key,label,'select',values[0][0],values];
const paper = choice('paper','Paper size',[['a4','A4'],['letter','US Letter'],['a3','A3']]);
const rect = [number('x','Left (%)',10,0,99),number('y','Top (%)',10,0,99),number('width','Width (%)',80,1,100),number('height','Height (%)',80,1,100)];
function tool(id,name,category,desc,fields=[],input='pdf',multiple=false){
 return {id,name,category,desc,intro:desc,action:name,fields,input,multiple,extra:true,icon:category==='Convert'?'file-output':category==='Security'?'shield-check':'file-cog',color:'#4388c2',tint:'#edf6ff'};
}
export const extraTools = [
 ...[
  ['amazon','Amazon','Crop Amazon shipping label PDFs to 4×6 inches for thermal printing, or keep the cropped size.'],
  ['flipkart','Flipkart','Crop Flipkart shipping label PDFs, keep matched invoices and create packing picklists. Print on 4×6-inch labels or A4 sheets.'],
  ['meesho','Meesho','Crop Meesho shipping label PDFs to remove the invoice area and prepare 4×6-inch labels for printing.']
 ].map(([market,name,description])=>tool(`${market}-label-cropper`,`${name} Shipping Label Cropper`,'Shipping labels',description,[pageField,choice('cropMode','Crop mode',[['auto','Marketplace detection / preset'],['custom','Custom rectangle (percentages below)']]),...(market==='flipkart'?[]:[choice('labelOutput','Output size',[['thermal','4×6 inches'],['crop','Fit cropped label']])]),...rect,...(market==='flipkart'?flipkartFields:[])],'pdf',market==='flipkart')),
 tool('delete-pages','Delete pages','Organize','Remove selected pages while keeping the rest.',[pageField]),
 tool('reverse-pages','Reverse pages','Organize','Reverse the order of every page.'),
 tool('duplicate-pages','Duplicate pages','Organize','Append copies of the selected pages.',[pageField]),
 tool('add-blank-page','Add blank pages','Organize','Insert blank pages after a selected page.',[number('after','Insert after page (0 = beginning)',0,0,500),number('amount','Blank pages',1,1,100)]),
 tool('alternate-merge','Alternate merge','Organize','Interleave one page from each PDF in the order shown.',[],'pdf',true),
 tool('duplex-collate','Duplex collate','Organize','Combine front scans with reversed back scans.',[],'pdf',true),
 tool('overlay-pdf','Overlay PDFs','Edit & sign','Overlay the second PDF on the first. Page sizes may differ.',[number('opacity','Overlay opacity (%)',50,1,100)],'pdf',true),
 tool('n-up-pdf','Multiple pages per sheet','Organize','Arrange pages on sheets for printing.',[choice('perSheet','Pages per sheet',[['2','2'],['4','4'],['6','6'],['9','9'],['16','16']]),paper]),
 tool('pdf-booklet','Booklet','Organize','Arrange pages for double-sided booklet printing.',[paper]),
 tool('combine-single-page','Combine to one page','Organize','Stack selected pages into a single long page.',[pageField]),
 tool('divide-pages','Divide pages','Organize','Split each page into vertical or horizontal halves.',[choice('axis','Cut direction',[['vertical','Left and right halves'],['horizontal','Top and bottom halves']])]),
 tool('crop-pdf','Crop PDF','Edit & sign','Set a visible crop rectangle. Cropping does not remove hidden content.',[pageField,...rect]),
 tool('resize-pdf','Resize pages','Organize','Fit pages to a standard paper size.',[paper]),
 tool('rotate-custom','Custom rotation','Organize','Rotate page artwork on an expanded canvas.',[pageField,number('angle','Clockwise degrees',45,-360,360)]),
 tool('split-each-page','Split into separate pages','Organize','Download every page as a separate PDF in a ZIP.'),
 tool('split-by-size','Split by file size','Organize','Group pages into PDFs below your chosen size.',[number('maxMB','Maximum MB per part',5,0.1,50)]),
 tool('split-by-text','Split by text','Organize','Start a new PDF at each page containing your phrase.',[text('phrase','Phrase')]),
 tool('split-by-bookmarks','Split by bookmarks','Organize','Split at top-level document bookmarks.'),
 tool('pdf-to-zip','PDFs to ZIP','Convert','Bundle original PDFs in a ZIP archive.',[],'pdf',true),
 tool('page-dimensions','Page dimensions','Organize','Download page sizes and rotations as JSON.'),
 tool('view-metadata','View metadata','Organize','Download the document information as JSON.'),
 tool('edit-metadata','Edit metadata','Edit & sign','Set the title, author, subject and keywords.',[text('title','Title'),text('author','Author'),text('subject','Subject'),text('keywords','Keywords (comma separated)')]),
 tool('remove-metadata','Remove metadata','Security','Remove document information and the XMP metadata stream.'),
 tool('remove-annotations','Remove annotations','Edit & sign','Remove comments, links and form widgets. Form values will be lost.'),
 tool('flatten-pdf','Flatten forms','Edit & sign','Make filled form fields permanent page content.'),
 tool('form-filler','Fill PDF forms','Edit & sign','Fill named text, checkbox, dropdown and radio fields using JSON.',[['values','Field values (JSON)','textarea','{}']]),
 tool('form-fields','Inspect form fields','Organize','Download field names, types and current values as JSON.'),
 tool('form-creator','Create form fields','Edit & sign','Add text fields or checkboxes using JSON. Coordinates are PDF points from the bottom left.',[['fields','Fields (JSON)','textarea','[{"name":"name","type":"text","page":1,"x":30,"y":50,"width":180,"height":24}]']]),
 tool('header-footer','Header and footer','Edit & sign','Add text headers and footers. Use {page} and {total}.',[text('header','Header text'),text('footer','Footer text','Page {page} of {total}')]),
 tool('bates-numbering','Bates numbering','Edit & sign','Add padded document numbers with a prefix.',[text('prefix','Prefix','DOC-'),number('start','Starting number',1,0,999999999),number('digits','Minimum digits',6,1,12)]),
 tool('add-page-labels','Page labels','Organize','Set page labels for PDF viewers.',[text('prefix','Label prefix',''),number('start','Starting number',1,1,999999)]),
 tool('bookmark','Add bookmarks','Organize','Create top-level bookmarks from a JSON list of title and page.',[['bookmarks','Bookmarks (JSON)','textarea','[{"title":"Introduction","page":1}]']]),
 tool('table-of-contents','Table of contents','Organize','Add a contents page from top-level PDF bookmarks.'),
 tool('extract-attachments','Extract attachments','Convert','Download embedded files as a ZIP. Treat extracted files as untrusted.'),
 tool('add-attachments','Add attachments','Edit & sign','Choose a PDF first, then files to embed. Attachments are stored without execution.',[],'attachments',true),
 tool('remove-attachments','Remove attachments','Security','Remove embedded file entries and attachment annotations.'),
 tool('protect-pdf','Protect PDF','Security','Encrypt with AES-256 on your device.',[['password','Open password','password',''],['confirmPassword','Confirm password','password','']]),
 tool('unlock-pdf','Unlock PDF','Security','Remove encryption using the document password.',[['password','Document password','password','']],'encrypted'),
 tool('change-permissions','PDF permissions','Security','Encrypt and set printing and copying permissions. Viewer enforcement varies.',[['password','Owner password','password',''],choice('printing','Printing',[['full','Allow'],['none','Disallow']]),choice('copying','Copy text',[['y','Allow'],['n','Disallow']])]),
 tool('linearize-pdf','Optimize for web','Optimize','Linearize a PDF for faster progressive loading.'),
 tool('repair-pdf','Repair PDF','Optimize','Attempt to rebuild a damaged PDF structure. Some files cannot be recovered.',[],'raw-pdf'),
 tool('lossless-compress','Lossless compression','Optimize','Optimize PDF streams without rasterizing pages.'),
 tool('fingerprint-pdf','PDF fingerprint','Security','Compute the SHA-256 hash of the original file.'),
 tool('rasterize-pdf','Rasterize PDF','Optimize','Rebuild selected pages as images. Interactive content and text layers are removed.',[pageField]),
 tool('sanitize-pdf','Sanitize PDF','Security','Rebuild all visible pages as images in a new document. Removes text, forms, scripts, metadata and attachments.'),
 tool('redact-pdf','Redact a region','Security','Permanently remove a rectangle by rebuilding all pages as images. Text layers and attachments are discarded.',[pageField,...rect]),
 tool('pdf-to-greyscale','Grayscale PDF','Optimize','Rebuild pages as grayscale images.',[pageField]),
 tool('invert-colors','Invert colors','Edit & sign','Rebuild pages with inverted image colors.',[pageField]),
 tool('adjust-colors','Adjust colors','Edit & sign','Rebuild pages with adjusted brightness and contrast.',[pageField,number('brightness','Brightness (%)',100,20,200),number('contrast','Contrast (%)',100,20,200)]),
 tool('background-color','Page background','Edit & sign','Place a background behind existing artwork. Opaque page artwork may cover it.',[pageField,['color','Background color','color','#fff4db']]),
 tool('remove-blank-pages','Remove blank pages','Organize','Remove visually blank pages using a conservative pixel threshold.'),
 tool('pdf-to-png','PDF to PNG','Convert','Export selected pages as lossless PNG images.',[pageField]),
 tool('pdf-to-webp','PDF to WebP','Convert','Export selected pages as WebP images.',[pageField]),
 tool('pdf-to-bmp','PDF to BMP','Convert','Export selected pages as uncompressed BMP images.',[pageField]),
 tool('pdf-to-tiff','PDF to TIFF','Convert','Export selected pages as individual TIFF files in a ZIP.',[pageField]),
 tool('pdf-to-svg','PDF to SVG','Convert','Export SVG files containing raster page images, not editable vectors.',[pageField]),
 tool('pdf-to-cbz','PDF to comic archive','Convert','Export selected pages as PNG images in a CBZ archive.',[pageField]),
 tool('image-to-pdf','Images to PDF','Convert','Convert JPG, PNG, WebP, BMP or TIFF images to PDF.',[],'images',true),
 tool('scan-to-pdf','Scan to PDF','Convert','Capture document photos with your device camera and combine them into a PDF.',[],'images',true),
 tool('cbz-to-pdf','Comic archive to PDF','Convert','Convert JPG, PNG and WebP pages from a CBZ archive.',[],'cbz'),
 tool('txt-to-pdf','Text to PDF','Convert','Convert UTF-8 text to paginated PDF. Standard Latin text is supported.',[],'txt'),
 tool('markdown-to-pdf','Markdown to PDF','Convert','Convert Markdown source to a readable plain-text PDF. Markdown styling is not rendered.',[],'md'),
 tool('html-to-pdf','HTML to PDF','Convert','Convert local HTML to a text PDF. Scripts, remote resources and CSS are not executed.',[],'html'),
 tool('json-to-pdf','JSON to PDF','Convert','Format valid JSON as a paginated text PDF.',[],'json'),
 tool('xml-to-pdf','XML to PDF','Convert','Convert XML text content to PDF without executing resources.',[],'xml'),
 tool('csv-to-pdf','CSV to PDF','Convert','Convert CSV cells to a paginated text PDF.',[],'csv'),
 tool('epub-to-pdf','EPUB to PDF','Convert','Convert unencrypted EPUB chapter text to PDF. Layout and illustrations are not preserved.',[],'epub'),
 tool('pdf-to-markdown','PDF to Markdown','Convert','Export selectable text as Markdown with page headings.',[pageField]),
 tool('pdf-to-json','PDF to JSON','Convert','Export page text, dimensions and metadata as structured JSON.',[pageField]),
 tool('pdf-to-html','PDF to HTML','Convert','Export selectable text to a self-contained, escaped HTML document.',[pageField]),
 tool('pdf-to-word','PDF to Word','Convert','Export selectable text to an editable DOCX. Original page layout is not retained.',[pageField]),
 tool('pdf-to-csv','PDF to CSV','Convert','Export positioned text rows to CSV. Complex tables may need correction.',[pageField]),
 tool('pdf-to-excel','PDF to Excel','Convert','Export positioned text rows to an XLSX spreadsheet. Complex tables may need correction.',[pageField]),
 tool('pdf-to-epub','PDF to EPUB','Convert','Export selectable text to a reflowable EPUB. Original layout is not retained.',[pageField]),
 tool('pdf-to-pptx','PDF to PowerPoint','Convert','Create slides containing page images. Text within each image is not editable.',[pageField]),
 tool('extract-images','Extract images','Convert','Extract embedded bitmap images from selected pages.',[pageField]),
 tool('extract-tables','Extract text rows','Convert','Export selectable text rows to CSV; verify complex table columns.',[pageField]),
 tool('posterize-pdf','Poster printing','Organize','Tile each page across a grid of sheets.',[number('columns','Columns',2,1,10),number('rows','Rows',2,1,10),paper]),
 tool('scanner-effect','Scanner effect','Edit & sign','Create a high-contrast grayscale raster copy.',[pageField]),
 tool('remove-restrictions','Remove permissions','Security','Remove permissions using the owner password.',[['password','Owner password','password','']],'encrypted'),
 tool('svg-to-pdf','SVG to PDF','Convert','Rasterize a local SVG to PDF. Scripts and external resources are excluded.',[],'svg'),
 tool('fb2-to-pdf','FB2 to PDF','Convert','Convert FictionBook XML text to PDF. Images and layout are not retained.',[],'fb2'),
 tool('odg-to-pdf','OpenDocument drawing to PDF','Convert','Convert locally with the browser Office engine.',[],'odg'),
 tool('ocr-pdf','OCR PDF','Convert','Recognize English scans locally and export text or a searchable PDF.',[pageField,choice('output','Output',[['pdf','Searchable PDF'],['text','Plain text']])]),
 ...[['word','Word'],['excel','Excel'],['powerpoint','PowerPoint'],['odt','OpenDocument text'],['ods','OpenDocument spreadsheet'],['odp','OpenDocument presentation'],['rtf','RTF']].map(([id,name])=>tool(`${id}-to-pdf`,`${name} to PDF`,'Convert','Convert locally using the browser Office engine. First use loads a large module; complex documents may differ.',[],id))
];
export const acceptedInput = {
 images:'image/jpeg,image/png,image/webp,image/bmp,image/tiff,.tif,.tiff',
 attachments:'.pdf,*/*',encrypted:'.pdf', 'raw-pdf':'.pdf',cbz:'.cbz,.zip',txt:'.txt',md:'.md,.markdown',html:'.html,.htm',json:'.json',xml:'.xml',csv:'.csv',epub:'.epub',
 word:'.doc,.docx',excel:'.xls,.xlsx',powerpoint:'.ppt,.pptx',odt:'.odt',ods:'.ods',odp:'.odp',rtf:'.rtf',wps:'.wps',wpd:'.wpd',pub:'.pub',vsd:'.vsd,.vsdx',odg:'.odg',svg:'.svg',fb2:'.fb2'
};

export const tools = [
 {id:'compress-pdf',name:'Compress PDF',icon:'minimize-2',color:'#e94944',tint:'#fff0ef',category:'Optimize',popular:true,desc:'Make your PDFs smaller and easier to share.',intro:'Reduce file size with adjustable image quality.',action:'Compress PDF'},
 {id:'merge-pdf',name:'Merge PDF',icon:'files',color:'#8a58d6',tint:'#f3edff',category:'Organize',popular:true,desc:'Bring multiple PDFs together in one file.',intro:'Combine your PDFs in the order you choose.',action:'Merge PDFs',multiple:true},
 {id:'jpg-to-pdf',name:'JPG to PDF',icon:'image-plus',color:'#dca31e',tint:'#fff7df',category:'Convert',popular:true,desc:'Turn your JPG and PNG images into a PDF.',intro:'Turn images into a PDF. Adjust the order and page size.',action:'Convert to PDF',multiple:true,image:true},
 {id:'edit-pdf',name:'Add text to PDF',icon:'square-pen',color:'#3f7be3',tint:'#ecf3ff',category:'Edit & sign',desc:'Add a note, a name, or a little extra context.',intro:'Place new text on your PDF without changing the original content.',action:'Save PDF'},
 {id:'sign-pdf',name:'Sign PDF',icon:'signature',color:'#da65a0',tint:'#ffedf6',category:'Edit & sign',popular:true,desc:'Draw, type, or upload a signature and place it anywhere.',intro:'Create a signature, then place and resize it on any PDF page.',action:'Sign PDF'},
 {id:'pdf-to-jpg',name:'PDF to JPG',icon:'image',color:'#db9d1b',tint:'#fff6de',category:'Convert',desc:'Save PDF pages as high-quality JPG images.',intro:'Convert each selected page into an image. Multiple pages download as a ZIP.',action:'Convert to JPG'},
 {id:'split-pdf',name:'Split PDF',icon:'scissors',color:'#9971d4',tint:'#f3edff',category:'Organize',desc:'Keep just the pages you need in a new PDF.',intro:'Select pages to extract into a new PDF.',action:'Extract pages'},
 {id:'organize-pdf',name:'Organize PDF',icon:'layout-grid',color:'#8a58d6',tint:'#f3edff',category:'Organize',desc:'Reorder pages or remove the ones you don’t need.',intro:'Set the page order and leave out unwanted pages.',action:'Save PDF'},
 {id:'rotate-pdf',name:'Rotate PDF',icon:'rotate-cw',color:'#8a58d6',tint:'#f3edff',category:'Organize',desc:'Get your PDF pages facing the right way.',intro:'Rotate all pages or just the ones you select.',action:'Rotate PDF'},
 {id:'watermark-pdf',name:'Watermark PDF',icon:'stamp',color:'#4388c2',tint:'#edf6ff',category:'Edit & sign',desc:'Add your mark to every page of a document.',intro:'Add a subtle text watermark to your PDF pages.',action:'Add watermark'},
 {id:'number-pdf',name:'Page numbers',icon:'list-ordered',color:'#4b9c7b',tint:'#eaf7f0',category:'Edit & sign',desc:'Keep longer documents in perfect order.',intro:'Add page numbers to the bottom of your PDF pages.',action:'Add page numbers'},
 {id:'pdf-to-text',name:'PDF to Text',icon:'file-text',color:'#4b9c7b',tint:'#eaf7f0',category:'Convert',desc:'Pull selectable text out of a PDF document.',intro:'Extract selectable text into a plain text file.',action:'Extract text'},
 ...extraTools
];
export const size = bytes => bytes<1024?`${bytes} B`:bytes<1048576?`${(bytes/1024).toFixed(1)} KB`:`${(bytes/1048576).toFixed(1)} MB`;
export function parsePages(value,count,duplicates=false){
 const text=String(value??'').trim();if(!text)throw new Error('Enter at least one page number.');
 const selected=[];
 for(const piece of text.split(',')){
  const match=piece.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!match)throw new Error('Use page numbers or ranges, like 1, 3-5.');
  const start=Number(match[1]),end=Number(match[2]||match[1]);if(start<1||end>count||start>end)throw new Error(`Page numbers must be between 1 and ${count}, with ranges in ascending order.`);
  for(let n=start;n<=end;n++)selected.push(n-1);
  if(selected.length>500)throw new Error('Choose up to 500 pages at a time.');
 }
 return duplicates?selected:[...new Set(selected)];
}
