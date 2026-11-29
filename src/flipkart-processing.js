import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { zipSync } from 'fflate';
import Papa from 'papaparse';
import { enabled, validateFlipkartOptions } from './flipkart-settings.js';

const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
const unique=values=>[...new Set(values)];
const x=i=>i.transform[4],y=i=>i.transform[5];
const inside=(i,b)=>x(i)>=b.left-1&&x(i)<=b.left+b.width+1&&y(i)>=b.bottom-1&&y(i)<=b.bottom+b.height+1;
const pageBox=page=>{const b=page.getCropBox();return {left:b.x,bottom:b.y,width:b.width,height:b.height};};
const plain=s=>String(s??'').replace(/[^\x20-\x7E\u00A0-\u00FF]/g,'?');
const key=s=>clean(s).toUpperCase();
export function textLines(items){
 const rows=[];
 for(const item of items.filter(i=>clean(i.str)).sort((a,b)=>y(b)-y(a)||x(a)-x(b))){
  const baseline=y(item);
  // Items descend by Y and row baselines are at least 1.5 points apart.
  let row=rows.at(-1);
  if(!row||row.y-baseline>=1.5){row={y:baseline,items:[]};rows.push(row);}
  row.items.push(item);
 }
 return rows.map(r=>({...r,items:r.items.sort((a,b)=>x(a)-x(b)),text:clean(r.items.map(i=>i.str).join(' '))}));
}
export function parseReviewIds(value){
 const rows=Papa.parse(String(value||''),{skipEmptyLines:true}).data.flat().flatMap(v=>String(v).split(/[;\s]+/)).map(v=>key(v).replace(/^["']|["']$/g,'')).filter(v=>v&&!/^(ORDER_?ID|SHIPMENT_?ID|AWB|ID|ORDER|SHIPMENT|TRACKING)$/.test(v));
 const ids=unique(rows);return {ids,duplicates:rows.length-ids.length};
}
function manualRegions(raw,page){
 if(!clean(raw))return null;
 let list;try{list=JSON.parse(raw);}catch{throw new Error('Manual regions must be a JSON array.');}
 if(!Array.isArray(list)||list.length>20)throw new Error('Use at most 20 manual rectangles per page.');
 const c=pageBox(page);
 return list.map(b=>{const {left,top,width,height}=b;if(![left,top,width,height].every(Number.isFinite)||left<0||top<0||width<=0||height<=0||left+width>100||top+height>100)throw new Error('Manual rectangles use percentages from the top left and must stay inside the page.');return {left:c.left+left*c.width/100,bottom:c.bottom+(100-top-height)*c.height/100,width:width*c.width/100,height:height*c.height/100};});
}

// Verified wkhtmltopdf label template. Bounds follow text anchors, not A4 coordinates.
const template={leftPadding:12.75,topPadding:22.25,footerPadding:10.5,rightPadding:28.75};
export function detectFlipkartRegions(page,items,options){
 const c=pageBox(page),manual=manualRegions(options.manualLabels,page);
 if(manual)return manual.map(box=>({box,layout:'manual'}));
 if(options.cropMode==='custom'){
  return manualRegions(JSON.stringify([{left:Number(options.x),top:Number(options.y),width:Number(options.width),height:Number(options.height)}]),page).map(box=>({box,layout:'custom'}));
 }
 const headers=items.filter(i=>/^STD$/.test(clean(i.str))),footers=items.filter(i=>/not for resale\.?/i.test(i.str));
 const compactText=clean(items.map(i=>i.str).join(' '));
 if(headers.length<=1&&c.width<=320&&c.height<=470&&/AWB|tracking|shipping\/customer/i.test(compactText)&&/OD\d{10,}/i.test(compactText)&&!/Tax Invoice/i.test(compactText))return [{box:c,layout:'existing-label'}];
 const found=[];
 for(const header of headers){
  const footer=footers.filter(f=>Math.abs(x(f)-x(header))<15&&y(f)<y(header)).sort((a,b)=>y(b)-y(a))[0];
  if(!footer)continue;
  const regionItems=items.filter(i=>y(i)<=y(header)+12&&y(i)>=y(footer)-1&&x(i)>=x(header)-2&&x(i)<x(header)+400);
  const qty=regionItems.find(i=>/^QTY$/i.test(clean(i.str))),table=regionItems.find(i=>/SKU\s*ID\s*\|\s*Description/i.test(i.str));
  const shipping=regionItems.some(i=>/AWB|Shipping\/Customer|\bOD\d{10,}\b/i.test(i.str));
  if(!qty||!table||!shipping)continue;
  const box={left:x(header)-template.leftPadding,bottom:y(footer)-template.footerPadding,width:x(qty)+template.rightPadding-(x(header)-template.leftPadding),height:y(header)+template.topPadding-(y(footer)-template.footerPadding)};
  if(box.left<c.left-1||box.bottom<c.bottom-1||box.left+box.width>c.left+c.width+1||box.bottom+box.height>c.bottom+c.height+1)continue;
  found.push({box,layout:'flipkart-std-v1'});
 }
 if(found.length)return found;
 return [];
}
export function extractFlipkartRecord(items,region,source,options){
 const labelItems=items.filter(i=>inside(i,region.box)),lines=textLines(labelItems),text=lines.map(l=>l.text).join('\n');
 const orderIds=unique(text.match(/\bOD\d{10,}\b/gi)||[]).map(key);
 const tracking=unique(text.match(/\b(?:FM[A-Z]{1,5}\d{7,}|(?:AWB|Tracking)(?:\s*(?:No\.?|ID|Number))?\s*[:#-]?\s*([A-Z0-9-]{7,}))\b/gi)||[]).map(s=>key(s.replace(/^(AWB|Tracking)(\s*(No\.?|ID|Number))?\s*[:#-]?\s*/i,'')));
 const courier=text.match(/E[ -]?Kart(?: Logistics)?|Delhivery|Blue\s*Dart|Xpress\s*bees|Shadowfax|Ecom Express|DTDC|India Post|Amazon Shipping/i)?.[0]||'Unknown';
 const sellerLine=lines.find(l=>/Sold\s*By\s*:/i.test(l.text));
 const seller=clean(sellerLine?.text.split(/Sold\s*By\s*:/i)[1]?.split(',')[0])||'Unknown';
 const nameLine=lines.find(l=>/^Name\s*:/i.test(l.text));
 const customer=clean(nameLine?.text.replace(/^Name\s*:/i,'').replace(/,$/,''));
 const addressIndex=lines.findIndex(l=>/Shipping\/Customer address|Shipping address/i.test(l.text));
 const address=addressIndex<0?'':lines.slice(addressIndex+1).filter(l=>!sellerLine||l.y>sellerLine.y).map(l=>l.text).join(' ');
 const skuHeader=labelItems.find(i=>/SKU\s*ID\s*\|\s*Description/i.test(i.str)),qtyHeader=labelItems.find(i=>/^QTY$/i.test(clean(i.str)));
 const footerTracking=labelItems.filter(i=>/^(FM[A-Z]{1,5}\d{7,})$/.test(clean(i.str))).sort((a,b)=>y(a)-y(b))[0];
 const products=[];
 if(skuHeader&&qtyHeader){
  const rows=lines.filter(l=>l.y<y(skuHeader)-2&&l.y>(footerTracking?y(footerTracking)+8:region.box.bottom+28));
  for(const row of rows){
   const qty=row.items.find(i=>x(i)>=x(qtyHeader)-2&&/^\d+$/.test(clean(i.str)));
   const cells=row.items.filter(i=>x(i)<x(qtyHeader)-2&&clean(i.str));
   // The first cell can be a line number. Keep the SKU even when it sits close to the crop edge.
   const hasRowNumber=qty&&cells.length>1&&/^\d+$/.test(clean(cells[0].str))&&!clean(cells[1].str).startsWith('|')
    &&(x(cells[0])<=region.box.left+16||cells.slice(1).some(i=>/\|/.test(i.str)));
   if(hasRowNumber)cells.shift();
   const content=clean(cells.map(i=>i.str).join(' '));
   if(qty&&content){const parts=content.split('|');products.push({sku:clean(parts.shift()),product:clean(parts.join(' | ')),quantity:Number(qty.str),source:'label product table'});}
   else if(content&&products.length)products.at(-1).product=clean(products.at(-1).product+' '+content);
  }
 }
 const plastic=/\bplastic\b/i.test(text),npp=/\bNPP\b/i.test(text),packaging=plastic!==npp?(plastic?'Plastic':'NPP'):'Unknown';
 const largeMarkers=String(options.largeKeywords).split(',').map(clean).filter(Boolean);
 const large=largeMarkers.some(marker=>text.toLowerCase().includes(marker.toLowerCase()));
 const multi=orderIds.length>1||/\b(?:multi[ -]order|multiple orders)\b/i.test(text);
 return {...source,...region,orderIds,shipmentIds:tracking,courier,seller,customer,address,products,packaging,large,multi,invoiceRefs:[],fieldSources:{orderIds:'label text',shipmentIds:'label text',courier:courier==='Unknown'?'missing':'label text',seller:seller==='Unknown'?'missing':'Sold By',products:products.length?'label product table':'missing',packaging:packaging==='Unknown'?'missing or ambiguous':'explicit label marker',large:large?'configured label marker':'not indicated',multi:multi?'distinct order IDs or explicit marker':'not indicated'}};
}
export async function normalizeSource(data){
 const pdf=await PDFDocument.load(data),rotated=pdf.getPages().some(p=>p.getRotation().angle%360!==0);
 if(!rotated)return {pdf,data};
 const normalized=await PDFDocument.create();
 for(const p of pdf.getPages()){
  const c=p.getCropBox(),angle=((p.getRotation().angle%360)+360)%360;
  if(![0,90,180,270].includes(angle))throw new Error('Only right-angle page rotations are supported.');
  const out=normalized.addPage(angle%180?[c.height,c.width]:[c.width,c.height]);
  if(!p.node.Contents())p.drawRectangle({x:0,y:0,width:0,height:0,opacity:0});
  const embedded=await normalized.embedPage(p,{left:c.x,bottom:c.y,right:c.x+c.width,top:c.y+c.height});
  const pos=angle===90?{x:0,y:c.width,rotate:degrees(270)}:angle===180?{x:c.width,y:c.height,rotate:degrees(180)}:angle===270?{x:c.height,y:0,rotate:degrees(90)}:{x:0,y:0};out.drawPage(embedded,pos);
 }
 return {pdf:normalized,data:await normalized.save()};
}
export async function analyzeFlipkart(items,input,progress,{parsePages,loadRendered}){
 const options=validateFlipkartOptions(input),sources=[],records=[],invoices=[],warnings=[];
 let pageCount=0;
 for(const [fileIndex,item] of items.entries()){
  const source=await normalizeSource(item.data);source.name=item.file.name;sources.push(source);
  pageCount+=source.pdf.getPageCount();if(pageCount>500)throw new Error('Choose at most 500 source pages per task.');
  const selected=options.pages==='all'?source.pdf.getPageIndices():parsePages(options.pages||`1-${source.pdf.getPageCount()}`,source.pdf.getPageCount());
  const rendered=await loadRendered(source.data);
  try{
   for(const pageIndex of selected){
    const page=source.pdf.getPage(pageIndex),view=await rendered.getPage(pageIndex+1),textItems=(await view.getTextContent()).items;
    const regions=detectFlipkartRegions(page,textItems,options),tax=textItems.filter(i=>/^Tax Invoice\b/i.test(clean(i.str)));
    const origin={fileIndex,pageIndex,sourceName:item.file.name,sourcePage:pageIndex+1};
    const pageRecords=regions.map((r,index)=>extractFlipkartRecord(textItems,r,{...origin,id:`${fileIndex}:${pageIndex}:${index}`,position:records.length+index},options));
    const manualInvoice=manualRegions(options.manualInvoices,page);
    if(manualInvoice){for(const box of manualInvoice)invoices.push({...origin,box,orderIds:unique(textItems.filter(i=>inside(i,box)).flatMap(i=>i.str.match(/\bOD\d{10,}\b/g)||[]))});}
    else if(tax.length){
     if(regions.length>1)throw new Error(`${item.file.name}, page ${pageIndex+1}: multiple labels with invoices need explicit manual invoice regions.`);
     const c=pageBox(page),box=regions.length?{left:c.left,bottom:c.bottom,width:c.width,height:Math.max(...tax.map(i=>y(i)))+14-c.bottom}:c;
     invoices.push({...origin,box,orderIds:unique(textItems.filter(i=>inside(i,box)).flatMap(i=>i.str.match(/\bOD\d{10,}\b/g)||[]))});
    }
    if(!regions.length&&!tax.length)throw new Error(`${item.file.name}, page ${pageIndex+1}: unsupported or scanned layout. Draw manual label regions or choose custom cropping. No pages were silently removed.`);
    records.push(...pageRecords);progress(Math.min(.45,.45*(fileIndex+(pageIndex+1)/source.pdf.getPageCount())/items.length),'Analyzing labels and invoice associations…');
   }
  }finally{await rendered.destroy();}
 }
 if(!records.length)throw new Error('No shipping labels were detected. Select label pages or draw manual regions.');
 for(const invoice of invoices){
  const candidates=records.filter(r=>r.fileIndex===invoice.fileIndex&&r.orderIds.some(id=>invoice.orderIds.includes(id)));
  if(candidates.length===1&&invoice.orderIds.every(id=>candidates[0].orderIds.includes(id))) candidates[0].invoiceRefs.push(invoice);
  else if(enabled(options.keepInvoice))throw new Error(`${invoice.sourceName}, page ${invoice.sourcePage}: invoice association is ${candidates.length?'ambiguous':'missing'}. Select matching pages or turn off Keep Invoice.`);
  else warnings.push(`${invoice.sourceName}, page ${invoice.sourcePage}: unassociated invoice omitted.`);
 }
 const seen=new Set();
 for(const r of records){
  for(const id of r.shipmentIds.length?r.shipmentIds:r.orderIds){if(seen.has(id))warnings.push(`Duplicate shipment/order identifier ${id}; all source labels retained.`);seen.add(id);}
  if(r.courier==='Unknown'||r.seller==='Unknown'||!r.products.length)warnings.push(`${r.sourceName}, page ${r.sourcePage}: missing ${[r.courier==='Unknown'?'courier':'',r.seller==='Unknown'?'seller':'',!r.products.length?'SKU / quantity':''].filter(Boolean).join(', ')}.`);
  if(!r.orderIds.length)warnings.push(`${r.sourceName}, page ${r.sourcePage}: order ID unavailable; order count and invoice matching cannot include this label.`);
  if(enabled(options.keepInvoice)&&!r.invoiceRefs.length)throw new Error(`${r.sourceName}, page ${r.sourcePage}: no uniquely matched invoice. Turn off Keep Invoice or provide matching invoice pages.`);
 }
 if(enabled(options.packagingSort)&&records.some(r=>r.packaging==='Unknown'))warnings.push('Labels without an explicit Plastic / NPP marker remain in the Unknown packaging group.');
 return {sources,records,warnings:unique(warnings),options};
}
export function orderFlipkart(records,options){
 const cmp=(a,b)=>a.localeCompare(b,'en',{numeric:true,sensitivity:'base'});
 return [...records].sort((a,b)=>{
  const bottom=()=> (enabled(options.largeLast)?Number(a.large)-Number(b.large):0)||(enabled(options.multiLast)?Number(a.multi)-Number(b.multi):0);
  if(options.sortScope==='all'&&bottom())return bottom();
  for(const [option,field] of [['courierSort','courier'],['sellerSort','seller'],['packagingSort','packaging']])if(enabled(options[option])){const diff=cmp(a[field],b[field]);if(diff)return diff;}
  return bottom()||a.position-b.position;
 });
}

function orderAmazon(records,options){
 const cmp=(a,b)=>String(a??'').localeCompare(String(b??''),'en',{numeric:true,sensitivity:'base'});
 return [...records].sort((a,b)=>(enabled(options.multiLast)?Number(a.multi)-Number(b.multi):0)
  ||cmp(a.courier,b.courier)||cmp(a.products[0]?.sku,b.products[0]?.sku)
  ||cmp(a.products[0]?.quantity,b.products[0]?.quantity)||a.position-b.position);
}

async function makeOutput(records,sources,options,market,layoutFactory,summaryOnly=false){
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const amazon=market==='Amazon',margin=Number(options.printMargin)*72/25.4,numberBand=!amazon&&enabled(options.pageNumbers)?14:0;
 const timestamp=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(new Date());
 let sheet=null,slot=0,picklistCount=0;
 const single=options.labelFormat==='single';
 const layout=single?'a4-1':options.paperLayout,perSheet=layout==='a4-4'?4:layout==='a4-2'?2:1;
 const reset=()=>{sheet=null;slot=0;customPrint?.reset();};
 function addPage(size){if(pdf.getPageCount()>=1500)throw new Error('Output exceeds 1500 pages. Reduce the batch or summary copies.');return pdf.addPage(size);}
 const customPrint=layoutFactory&&!summaryOnly?await layoutFactory({pdf,font,options,addPage,numberBand}):null;
 async function embedReference(ref){
  const p=sources[ref.fileIndex].pdf.getPage(ref.pageIndex),b=ref.box;
  if(!p.node.Contents())p.drawRectangle({x:0,y:0,width:0,height:0,opacity:0});
  return pdf.embedPage(p,{left:b.left,bottom:b.bottom,right:b.left+b.width,top:b.bottom+b.height});
 }
 async function drawInvoice(ref,out,areaHeight){
  const b=ref.box,embedded=await embedReference(ref),padding=Math.max(margin,12);
  const scale=Math.min((out.getWidth()-2*padding)/b.width,(areaHeight-2*padding)/b.height);
  if(scale<=0)throw new Error('Print margins leave no space for the invoice.');
  out.drawPage(embedded,{x:(out.getWidth()-b.width*scale)/2,y:numberBand+areaHeight-padding-b.height*scale,width:b.width*scale,height:b.height*scale});
 }
 async function drawReference(ref,labelNumber=0){
  const b=ref.box,embedded=await embedReference(ref);
  if(single&&ref.invoiceRefs.length>1)throw new Error(`${ref.sourceName}, page ${ref.sourcePage}: choose Separate Page for shipments with multiple invoices.`);
  const annotations=[],skuLines=[];
  if(amazon){
   const printSkuQuantity=enabled(options.printSkuQuantity??true);
   for(const product of ref.products){
    if(printSkuQuantity)skuLines.push(plain(`( ${product.sku||'SKU unavailable'} ) (Qty: ${product.quantity??'unavailable'})`));
    if(enabled(options.listingName)&&product.product)annotations.push(product.product);
   }
   if(enabled(options.labelDate))annotations.push(timestamp);
   if(enabled(options.pageNumbers))annotations.push(`Label ${labelNumber} / ${records.length}`);
  }
  const skuHeight=skuLines.length*12+4;
  const gap=b.skuGap;
  const band=count=>count?count*9+4:0;
  const cols=perSheet===4?2:1,rows=perSheet===1?1:2;
  const fitSize=count=>layout.startsWith('a4')?[595.28,841.89]:layout==='thermal'?[288,432]:layout==='custom'?[Number(options.labelWidth)*72/25.4,Number(options.labelHeight)*72/25.4]:[Math.max(count?120:0,b.width+2*margin),b.height+2*margin+numberBand+band(count)];
  const oriented=size=>!single&&options.orientation==='landscape'?[size[1],size[0]]:size;
  const invoiceBand=size=>single&&ref.invoiceRefs.length?(size[1]-numberBand)*.52:0;
  const provisional=oriented(fitSize(annotations.length));
  const initialScale=Math.min((provisional[0]/cols-2*margin)/b.width,((provisional[1]-numberBand)/rows-invoiceBand(provisional)-2*margin-band(annotations.length))/b.height);
  const inline=skuLines.length&&gap&&(gap.top-gap.bottom)*initialScale>=skuHeight
   &&skuLines.every(line=>bold.widthOfTextAtSize(line,10)<=gap.width*initialScale-8);
  if(!inline)annotations.unshift(...skuLines);
  const annotationBand=band(annotations.length);
  const size=oriented(fitSize(annotations.length));
  if(!sheet){sheet=addPage(size);slot=0;}
  const reserved=invoiceBand(size),cw=size[0]/cols,ch=(size[1]-numberBand)/rows-reserved;
  const scale=Math.min((cw-2*margin)/b.width,(ch-2*margin-annotationBand)/b.height);if(scale<=0)throw new Error('Print margins leave no space for the label.');
  const col=slot%cols,row=Math.floor(slot/cols);
  const base=numberBand+reserved+(rows-1-row)*ch;
  const artX=col*cw+(cw-b.width*scale)/2,artY=base+annotationBand+(ch-annotationBand-b.height*scale)/2;
  sheet.drawPage(embedded,{x:artX,y:artY,width:b.width*scale,height:b.height*scale});
  if(inline){
   const left=artX+gap.left*scale,top=artY+gap.top*scale;
   sheet.drawRectangle({x:left,y:top-skuHeight,width:gap.width*scale,height:skuHeight,borderWidth:.5,borderColor:rgb(0,0,0)});
   skuLines.forEach((line,i)=>sheet.drawText(line,{x:left+4,y:top-12-i*12,size:10,font:bold}));
  }
  annotations.forEach((line,i)=>{
   const text=plain(line);
   if(!inline&&i<skuLines.length){
    sheet.drawText(text,{x:col*cw+8,y:base+5+(annotations.length-1-i)*9,size:Math.min(8,(cw-16)/bold.widthOfTextAtSize(text,1)),font:bold});
    return;
   }
   let length=text.length;
   while(length>0&&font.widthOfTextAtSize(text.slice(0,length)+(length<text.length?'...':''),8)>cw-16)length--;
   const value=length<text.length?text.slice(0,length)+'...':text;
   sheet.drawText(value,{x:col*cw+8,y:base+5+(annotations.length-1-i)*9,size:8,font});
  });
  if(reserved)await drawInvoice(ref.invoiceRefs[0],sheet,reserved);
  slot++;if(slot===perSheet)reset();
 }
 function report(title,lines){
  reset();let page,yy;
  const next=()=>{page=addPage([595.28,841.89]);yy=805;page.drawText(plain(title),{x:30,y:yy,size:15,font:bold});yy-=25;};next();
  for(const line of lines){let words=plain(line).split(/\s+/),part='';const segments=[];for(const word of words){const proposed=part?part+' '+word:word;if(font.widthOfTextAtSize(proposed,9)>530&&part){segments.push(part);part=word;}else part=proposed;}if(part)segments.push(part);for(let segment of segments){while(font.widthOfTextAtSize(segment,9)>530){let cut=segment.length;while(font.widthOfTextAtSize(segment.slice(0,cut),9)>530)cut--;if(yy<35)next();page.drawText(segment.slice(0,cut),{x:30,y:yy,size:9,font});yy-=13;segment=segment.slice(cut);}if(yy<35)next();page.drawText(segment,{x:30,y:yy,size:9,font});yy-=13;}yy-=4;}
 }
 function picklist(batch){
  picklistCount++;const totals=new Map();
  const lines=[`Batch ${picklistCount}: ${batch.length} shipment labels.`];
  const countedOrders=new Set();
  for(const r of batch){lines.push(`Order: ${r.orderIds.join(', ')||'Unavailable'} | Courier: ${r.courier}`);if(!r.products.length)lines.push('SKU / product / quantity: unavailable');const count=!amazon||!r.orderIds.some(id=>countedOrders.has(id));for(const p of r.products){lines.push(`SKU: ${p.sku||'Unavailable'} | ${p.product||'Product unavailable'} | Qty: ${p.quantity??'Unavailable'}`);if(count&&p.sku&&p.quantity!=null)totals.set(p.sku,(totals.get(p.sku)||0)+p.quantity);}r.orderIds.forEach(id=>countedOrders.add(id));}
  lines.push('SKU totals',...Array.from(totals,([sku,total])=>`${sku}: ${total}`));report('Packing picklist',lines);
 }
 let batch=[];
 const batchOrders=new Set();
 for(const [index,r] of (summaryOnly?[]:records).entries()){
  if(customPrint)await customPrint.draw(r,sources,index+1,records.length);
  else{
   await drawReference(r,index+1);
   if(!single&&enabled(options.keepInvoice)&&r.invoiceRefs.length){
    reset();
    for(const invoice of r.invoiceRefs){
     const page=addPage([595.28,841.89]);
     await drawInvoice(invoice,page,page.getHeight()-numberBand);
    }
   }
  }
  batch.push(r);
  (r.orderIds.length?r.orderIds:[r.id]).forEach(id=>batchOrders.add(id));
  if(enabled(options.picklists)&&(amazon?batchOrders.size:batch.length)>=Number(options.picklistInterval)){
   picklist(batch);batch=[];batchOrders.clear();
  }
 }
 if(enabled(options.picklists)&&batch.length)picklist(batch);
 if(enabled(options.repeatCustomers)&&(options.summaryPlacement!=='separate'||summaryOnly)){
  const groups=new Map();for(const r of records){const identity=key(r.address||(market==='Meesho'?'':r.customer));if(!identity)continue;if(!groups.has(identity))groups.set(identity,[]);groups.get(identity).push(r);}
  const repeated=[...groups.values()].filter(group=>unique(group.flatMap(r=>r.orderIds.length?r.orderIds:[r.id])).length>1);
  for(let copy=0;copy<Number(options.summaryCopies);copy++)report(`Repeat customer orders - copy ${copy+1}`,[repeated.length?`${repeated.length} customers with multiple distinct orders. Matched using name and available address.`:'No repeated customers with multiple distinct orders were detected.',...repeated.flatMap(group=>group.flatMap(r=>[`${r.customer||'Customer name unavailable'} | Order: ${r.orderIds.join(', ')||'Unavailable'} | ${r.courier}`,...r.products.map(p=>`${p.sku} | ${p.product} | Qty: ${p.quantity}`)]))]);
 }
 if(!amazon&&enabled(options.pageNumbers))for(const [i,page] of pdf.getPages().entries())page.drawText(`${i+1} / ${pdf.getPageCount()}`,{x:8,y:4,size:8,font,color:rgb(.25,.3,.35)});
 return {bytes:await pdf.save(),pages:pdf.getPageCount(),picklists:picklistCount};
}
export async function processFlipkart(items,input,progress,dependencies){
 return packageLabelOutputs(await analyzeFlipkart(items,input,progress,dependencies),progress);
}
export async function packageLabelOutputs(analysis,progress,market='Flipkart',{order,layoutFactory}={}){
 const {records,sources,options}=analysis;
 const review=parseReviewIds(options.reviewIds),wanted=new Set(enabled(options.separateReview)?review.ids:[]),matched=new Set();
 if(enabled(options.separateReview)&&!review.ids.length)throw new Error('Enter at least one review order or shipment ID.');
 const reviewRecords=[],normal=[];
 for(const record of records){const ids=[...record.orderIds,...record.shipmentIds].filter(id=>wanted.has(key(id)));ids.forEach(id=>matched.add(key(id)));(ids.length?reviewRecords:normal).push(record);}
 const outputs=[],partitions=enabled(options.mergeFiles)?[{name:market,records}]:sources.map((source,fileIndex)=>({name:`${fileIndex+1}-${source.name.replace(/\.pdf$/i,'').replace(/[^\w.-]/g,'_')}`,records:records.filter(r=>r.fileIndex===fileIndex)}));
 let pages=0,picklists=0;
 for(const part of partitions)for(const [suffix,list] of [['Labels',normal],['Review_Labels',reviewRecords]]){
  const ids=new Set(part.records.map(r=>r.id)),selected=(order||(market==='Amazon'?orderAmazon:orderFlipkart))(list.filter(r=>ids.has(r.id)),options);if(!selected.length)continue;
  const out=await makeOutput(selected,sources,options,market,layoutFactory);pages+=out.pages;picklists+=out.picklists;outputs.push({name:`${part.name}_${suffix}_Processed.pdf`,data:out.bytes});
 }
 if(market==='Meesho'&&enabled(options.repeatCustomers)&&options.summaryPlacement==='separate'){
  const report=await makeOutput(records,sources,options,market,layoutFactory,true);
  pages+=report.pages;outputs.push({name:'Meesho_Repeat_Customers.pdf',data:report.bytes});
 }
 const summary={labels:records.length,orders:unique(records.flatMap(r=>r.orderIds)).length,pages,picklists,couriers:Object.fromEntries(unique(records.map(r=>r.courier)).map(c=>[c,records.filter(r=>r.courier===c).length])),review:enabled(options.separateReview)?{matched:matched.size,unmatched:review.ids.filter(id=>!matched.has(id)),duplicates:review.duplicates}:undefined,warnings:analysis.warnings,records:records.map(({box,invoiceRefs,...record})=>({...record,invoiceCount:invoiceRefs.length}))};
 progress(1,'PDFs ready to preview and download.');
 const note=`${summary.labels} labels, ${summary.orders} detected orders, ${pages} output pages, ${picklists} picklists. ${summary.warnings.length} warnings. Inspect all labels and test barcode scanning before printing.`;
 if(outputs.length===1)return {blob:new Blob([outputs[0].data],{type:'application/pdf'}),name:outputs[0].name,note,summary,previews:outputs};
 const zip=zipSync(Object.fromEntries([...outputs.map(o=>[o.name,o.data]),['processing-report.json',new TextEncoder().encode(JSON.stringify(summary,null,2))]]));
 return {blob:new Blob([zip],{type:'application/zip'}),name:`${market}_Processed_Labels.zip`,note,summary,previews:outputs};
}
