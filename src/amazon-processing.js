import { textLines, normalizeSource } from './flipkart-processing.js';
import { enabled, validateFlipkartOptions } from './flipkart-settings.js';
import { amazonContentBounds, shippingBounds } from './shipping-labels.js';
import { createLocalOCR } from './local-ocr.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const unique=values=>[...new Set(values)];
const orderIds=text=>{
 const explicit=text.match(/\b\d{3}\s*[-–—−]\s*\d{7}\s*[-–—−]\s*\d{7}\b/g)||[];
 const headed=[...text.matchAll(/\bOrder\s*(?:Id|Number)\s*[:#]?\s*(\d{3})\s*[-–—−]?\s*(\d{7})\s*[-–—−]?\s*(\d{7})\b/gi)];
 return unique([...explicit.map(id=>id.replace(/\s/g,'').replace(/[–—−]/g,'-')),...headed.map(match=>match.slice(1).join('-'))]);
};
const fullBox=page=>{const {x,y,width,height}=page.getCropBox();return {left:x,bottom:y,width,height};};
const invoiceHeading=/\b(?:tax invoice|bill of supply|packing slip)\b/i;
const trackingMarker=/\b(?:AWB|tracking(?:\s*(?:id|number|#))?)\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{6,})\b/gi;

function invoiceRecipient(items,page){
 const heading=items.find(i=>/^shipping address\s*:/i.test(clean(i.str)));
 if(!heading)return {};
 const {left,width}=fullBox(page);
 const lines=textLines(items.filter(i=>i.transform[4]>left+width/2&&i.transform[5]<heading.transform[5]));
 const end=lines.findIndex(line=>/^state\/ut code|^place of supply|^invoice/i.test(line.text));
 const address=unique(lines.slice(0,end<0?7:end).map(line=>line.text));
 return {customer:address[0],address:address.join(' ')};
}

export function amazonInvoiceProducts(items){
 const description=items.find(i=>/^description$/i.test(clean(i.str)));
 const qty=items.find(i=>/^qty\.?$/i.test(clean(i.str)));
 const price=items.find(i=>/^unit(?: price)?$/i.test(clean(i.str)));
 if(!description||!qty||!price)return [];
 const header=Math.min(description.transform[5],qty.transform[5],price.transform[5]);
 const end=items.find(i=>/^total\s*:/i.test(clean(i.str))&&i.transform[5]<header)?.transform[5]??header-300;
 const cells=items.filter(i=>i.transform[5]<header-3&&i.transform[5]>end+1&&clean(i.str));
 const boundaries=cells.filter(i=>i.transform[4]<description.transform[4]-3&&/^\d+$/.test(clean(i.str)))
  .map(i=>i.transform[5]+4).sort((a,b)=>b-a);
 return (boundaries.length?boundaries:[header]).map((top,index)=>{
  const row=cells.filter(i=>i.transform[5]<=top&&i.transform[5]>(boundaries[index+1]??end));
  const details=textLines(row.filter(i=>i.transform[4]>=description.transform[4]-2&&i.transform[4]<price.transform[4]-2&&!/^HSN\s*:/i.test(clean(i.str)))).map(line=>line.text).join(' ');
  if(!details)return null;
  const quantity=row.find(i=>i.transform[4]>=qty.transform[4]-2&&i.transform[4]<qty.transform[4]+16&&/^\d+$/.test(clean(i.str)));
  const listing=details.match(/\s*\|\s*([A-Z0-9]{10})\s*(?:\(\s*([^()]+?)\s*\))?\s*$/i);
  return {sku:clean(listing?.[2]),product:listing?details.slice(0,listing.index):details,quantity:quantity?Number(quantity.str):null};
 }).filter(Boolean);
}

async function recognize(view,worker){
 const base=view.getViewport({scale:1}),viewport=view.getViewport({scale:Math.min(2,1350/Math.max(base.width,base.height))});
 const canvas=document.createElement('canvas');
 canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
 try{
  await view.render({canvasContext:canvas.getContext('2d'),viewport,background:'white'}).promise;
  const {data}=await worker.recognize(canvas);
  return data.text;
 }finally{canvas.width=canvas.height=0;}
}

export async function analyzeAmazon(items,input,progress,{parsePages,loadRendered,createOCR=createLocalOCR,readImage=recognize}){
 const options=validateFlipkartOptions(input,'Amazon');
 const sources=[],records=[],invoices=[],warnings=[];
 let pageCount=0,worker;
 try{
  for(const [fileIndex,item] of items.entries()){
   const source=await normalizeSource(item.data);
   source.name=item.file.name;sources.push(source);
   pageCount+=source.pdf.getPageCount();
   if(pageCount>500)throw new Error('Choose at most 500 source pages per task.');
   const selected=options.pages==='all'||!options.pages?source.pdf.getPageIndices():parsePages(options.pages,source.pdf.getPageCount());
   const rendered=await loadRendered(source.data);
   try{
    for(const [position,pageIndex] of selected.entries()){
     const origin={fileIndex,pageIndex,sourceName:source.name,sourcePage:pageIndex+1};
     progress(.45*(fileIndex+position/selected.length)/items.length,`Reading Amazon PDF ${fileIndex+1}, page ${pageIndex+1}…`);
     try{
      const page=source.pdf.getPage(pageIndex),view=await rendered.getPage(pageIndex+1);
      const textItems=(await view.getTextContent()).items;
      let text=textLines(textItems).map(row=>row.text).join('\n');
      const selectable=Boolean(text.trim());
      const custom=options.cropMode==='custom';
      if(!selectable&&!custom){
       worker??=await createOCR();
       text=await readImage(view,worker);
      }
      const ids=orderIds(text);
      const shipmentIds=unique([...text.matchAll(trackingMarker)].map(match=>match[1].toUpperCase()).filter(id=>/\d/.test(id)));
      const strongShipping=shipmentIds.length>0||/\b(?:tracking\s*(?:id|number)|shipping label|easy ship)\b/i.test(text);
      const shipping=strongShipping||(/\bship\s*to\b/i.test(text)&&(selectable||ids.length>0));
      if(invoiceHeading.test(text)&&!strongShipping){
       invoices.push({...origin,box:fullBox(page),orderIds:ids,products:amazonInvoiceProducts(textItems),recipient:invoiceRecipient(textItems,page)});
       continue;
      }
      if(!custom&&!shipping)throw new Error('Amazon shipping markers were not found. Select label pages and use a custom rectangle for this layout.');
      if(!custom&&invoiceHeading.test(text))throw new Error('Label and invoice share this page. Select the label with a custom rectangle.');
      const box=custom?shippingBounds('amazon',page,[],options):await amazonContentBounds(view,page,/\bATSPL\b/i.test(text));
      if(box.width<10||box.height<10)throw new Error('The label area is too small.');
      const recipient=text.match(/(?:^|\n)\s*Ship\s*To\s*[:;]?\s*([\s\S]+?)(?=\b(?:Order\s*Id|Ship\s*Date|NDL)\b)/i)?.[1]?.trim();
      const courier=text.match(/Amazon Shipping|\bATSPL\b|Delhivery|Blue\s*Dart|DTDC|India Post|Ecom Express/i)?.[0];
      records.push({...origin,id:`${fileIndex}:${pageIndex}`,position:records.length,box,orderIds:ids,shipmentIds,
       courier:/^(ATSPL|Amazon Shipping)$/i.test(courier||'')?'Amazon Shipping':courier||'Unknown',
       seller:'Unknown',customer:clean(recipient?.split('\n')[0]),address:clean(recipient),products:[],invoiceRefs:[],
       multi:ids.length>1||/\b(?:multi[ -]order|multiple orders)\b/i.test(text)});
     }catch(error){throw new Error(`${source.name}, page ${pageIndex+1}: ${error.message}`);}
    }
   }finally{await rendered.destroy();}
  }
 }finally{await worker?.terminate();}
 if(!records.length)throw new Error('No Amazon shipping labels were detected.');
 for(const invoice of invoices){
  const candidates=records.filter(record=>invoice.orderIds.length&&invoice.orderIds.every(id=>record.orderIds.includes(id)));
  const local=candidates.filter(record=>record.fileIndex===invoice.fileIndex);
  const matches=local.length?local:candidates;
  if(matches.length===1)matches[0].invoiceRefs.push(invoice);
  else warnings.push(`${invoice.sourceName}, page ${invoice.sourcePage}: invoice match ${matches.length?'is ambiguous':'was not found'}.`);
 }
 if(enabled(options.keepInvoice)&&warnings.length)throw new Error(`${warnings[0]} Check the selected pages or turn off Keep Invoice.`);
 for(const record of records){
  const tables=new Map();
  for(const invoice of record.invoiceRefs)tables.set(JSON.stringify(invoice.products),invoice.products);
  record.products=[...tables.values()].flat();
  const recipient=record.invoiceRefs.find(invoice=>invoice.recipient.address)?.recipient;
  if(recipient)Object.assign(record,recipient);
  if(!record.orderIds.length||!record.products.length||record.products.some(p=>!p.sku||p.quantity===null)){
   warnings.push(`${record.sourceName}, page ${record.sourcePage}: order ID or SKU / quantity could not be fully read.`);
  }
  if(enabled(options.keepInvoice)&&!record.invoiceRefs.length)warnings.push(`${record.sourceName}, page ${record.sourcePage}: no matching invoice was supplied.`);
 }
 return {sources,records,warnings:unique(warnings),options};
}
