import { textLines, normalizeSource, packageLabelOutputs } from './flipkart-processing.js';
import { enabled, validateFlipkartOptions } from './flipkart-settings.js';
import { shippingBounds } from './shipping-labels.js';
import { createLocalOCR } from './local-ocr.js';
import { createMeeshoPrint } from './meesho-print.js';

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const unique=values=>[...new Set(values)];
const x=item=>item.transform[4],y=item=>item.transform[5];
const bottom=box=>box.bottom;
const top=box=>box.bottom+box.height;
const ids=text=>unique(text.match(/\b\d{12,22}(?:_\d+)?\b/g)||[]);
const orderRoot=id=>id.split('_')[0];
const matchesOrder=(order,purchase)=>purchase.includes('_')?order===purchase:orderRoot(order)===purchase;
const orderPattern=/^(?:order|sub.order)\s*(?:no\.?|id|number)$/i;
const taxPattern=/^(?:tax invoice|original for recipient)\b/i;
const isAddress=/^(?:customer|shipping|delivery) address\b/i;
const isReturn=/^(?:if undelivered|return address|return to)\b/i;
const provider=/\b(?:Valmo\s*(?:Plus|Express)|Valmo|Shadowfax|Delhivery|Ecom Express|Xpressbees|Blue\s*Dart|DTDC|India Post)\b/i;
const providerNames={valmo:'Valmo',valmoplus:'ValmoPlus',valmoexpress:'ValmoExpress',shadowfax:'Shadowfax'};
const trackingPattern=/^(?:SF\d{7,}[A-Z0-9]*|VL\d{8,}[A-Z0-9]*)$/i;
const fullBox=page=>{const {x,y,width,height}=page.getCropBox();return {left:x,bottom:y,width,height};};

function productRows(items){
 const rows=textLines(items);
 const skuHeading=/^sku(?:[\s-]+id)?\.?$/i,qtyHeading=/^(qty\.?|quantity)$/i;
 const header=rows.find(({items})=>items.some(i=>skuHeading.test(clean(i.str)))&&items.some(i=>qtyHeading.test(clean(i.str))));
 if(!header)return [];
 const columns=header.items.filter(i=>{
  const value=clean(i.str);
  return skuHeading.test(value)||qtyHeading.test(value)||/^(size|colou?r)$/i.test(value)||orderPattern.test(value);
 });
 const sku=columns.find(i=>skuHeading.test(clean(i.str)));
 const qty=columns.find(i=>qtyHeading.test(clean(i.str)));
 const order=columns.find(i=>orderPattern.test(clean(i.str)));
 const cell=(row,col)=>{
  if(!col)return '';
  const right=columns[columns.indexOf(col)+1];
  return clean(row.items.filter(i=>x(i)>=x(col)-5&&(!right||x(i)<x(right)-5)).map(i=>i.str).join(' '));
 };
 return rows.filter(row=>row.y<header.y-2&&row.y>header.y-125).map(row=>{
  const orderIds=ids(cell(row,order)),quantity=cell(row,qty),value=cell(row,sku);
  if(!order&&(!value||!/^\d+$/.test(quantity)))return null;
  if(!orderIds.length&&!value&&!/^\d+$/.test(quantity))return null;
  return {orderIds,sku:value,quantity:/^\d+$/.test(quantity)?Number(quantity):null,
   size:cell(row,columns.find(i=>/^size$/i.test(clean(i.str)))),color:cell(row,columns.find(i=>/^colou?r$/i.test(clean(i.str))))};
 }).filter(Boolean);
}

async function renderPage(view){
 const base=view.getViewport({scale:1}),viewport=view.getViewport({scale:Math.min(2,1600/Math.max(base.width,base.height))});
 const canvas=document.createElement('canvas');
 canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
 try{
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  await view.render({canvasContext:ctx,viewport,background:'white'}).promise;
  return {canvas,viewport,pixels:ctx.getImageData(0,0,canvas.width,canvas.height).data};
 }catch(error){canvas.width=canvas.height=0;throw error;}
}

function artwork(image,box,floor=bottom(box),ceiling=top(box)){
 const {canvas,viewport,pixels}=image;
 const yFrom=y=>Math.round(viewport.convertToViewportPoint(box.left,y)[1]);
 const start=Math.max(0,yFrom(ceiling)),end=Math.min(canvas.height,yFrom(floor));
 let minX=canvas.width,maxX=-1,minY=end,maxY=-1;
 for(let row=start;row<end;row++)for(let col=0;col<canvas.width;col++){
  const offset=(row*canvas.width+col)*4;
  if(Math.min(pixels[offset],pixels[offset+1],pixels[offset+2])>220)continue;
  minX=Math.min(minX,col);maxX=Math.max(maxX,col);minY=Math.min(minY,row);maxY=Math.max(maxY,row);
 }
 if(maxX<minX)return null;
 const gap=4*viewport.scale;
 const [left,low]=viewport.convertToPdfPoint(Math.max(0,minX-gap),Math.min(end,maxY+1+gap));
 const [right,high]=viewport.convertToPdfPoint(Math.min(viewport.width,maxX+1+gap),Math.max(start,minY-gap));
 const safeLeft=Math.max(box.left,left),safeBottom=Math.max(floor,low);
 return {left:safeLeft,bottom:safeBottom,width:Math.min(box.left+box.width,right)-safeLeft,height:Math.min(ceiling,high)-safeBottom};
}

function divider(image,heading,above,page){
 const {canvas,viewport,pixels}=image;
 const textTop=y(heading)+Math.abs(heading.height||heading.transform[3]||8);
 const upper=Math.max(textTop+2,above?Math.min(y(above)-2,textTop+14):textTop+12);
 const first=Math.max(0,Math.round(viewport.convertToViewportPoint(page.left,upper)[1]));
 const last=Math.min(canvas.height-1,Math.round(viewport.convertToViewportPoint(page.left,textTop)[1]));
 const dividerRows=[];
 let best=0,bestRow=-1;
 for(let row=first;row<=last;row++){
  let dark=0;
  for(let col=0;col<canvas.width;col++)if(pixels[(row*canvas.width+col)*4]<110)dark++;
  if(dark>canvas.width*.55){
   dividerRows[row]=true;
   if(dark>best){best=dark;bestRow=row;}
  }
 }
 // Keep the full rule beneath the product row, including the divider's bottom pixels.
 while(bestRow>=0&&dividerRows[bestRow+1])bestRow++;
 const boundary=bestRow<0?textTop+3:viewport.convertToPdfPoint(0,bestRow+1)[1];
 return Math.max(bottom(page),Math.min(top(page),boundary));
}

function ocrItems(lines,viewport){
 return lines.filter(l=>l.bbox&&clean(l.text)).map(line=>{
  const [left,low]=viewport.convertToPdfPoint(line.bbox.x0,line.bbox.y1);
  const [,high]=viewport.convertToPdfPoint(line.bbox.x0,line.bbox.y0);
  return {str:clean(line.text),height:high-low,transform:[1,0,0,high-low,left,low]};
 });
}

export async function analyzeMeesho(items,input,progress,{parsePages,loadRendered,createOCR=createLocalOCR}){
 const options=validateFlipkartOptions(input,'Meesho');
 const sources=[],records=[],invoices=[],warnings=[];
 const retain=options.invoiceMode!=='omit';
 let worker,pageCount=0;
 try{
  for(const [fileIndex,item] of items.entries()){
   const source=await normalizeSource(item.data);
   source.name=item.file.name;sources.push(source);
   pageCount+=source.pdf.getPageCount();
   if(pageCount>500)throw new Error('Choose at most 500 source pages per task.');
   const selected=options.pages==='all'||!options.pages?source.pdf.getPageIndices():parsePages(options.pages,source.pdf.getPageCount());
   const doc=await loadRendered(source.data);
   try{
    for(const [position,pageIndex] of selected.entries()){
     const ref={fileIndex,pageIndex,sourceName:source.name,sourcePage:pageIndex+1};
     const where=`${ref.sourceName}, page ${ref.sourcePage}`;
     const page=source.pdf.getPage(pageIndex),full=fullBox(page),view=await doc.getPage(pageIndex+1);
     progress(.5*(fileIndex+position/selected.length)/items.length,`Reading Meesho PDF ${fileIndex+1}, page ${pageIndex+1}…`);
     const custom=options.cropMode==='custom';
     let text=(await view.getTextContent()).items.filter(i=>clean(i.str));
     let recognizedWords=[];
     const image=await renderPage(view);
     try{
      if(!text.length&&!custom&&artwork(image,full)){
       worker??=await createOCR();
       const {data}=await worker.recognize(image.canvas,{}, {blocks:true,text:true});
       const lines=(data.blocks||[]).flatMap(block=>block.paragraphs||[]).flatMap(p=>p.lines||[]);
       text=ocrItems(lines,image.viewport);
       recognizedWords=ocrItems(lines.flatMap(line=>line.words||[]),image.viewport);
      }
      const heading=text.find(i=>/^tax invoice\b/i.test(i.str))||text.find(i=>taxPattern.test(i.str))
       ||textLines(text).find(line=>taxPattern.test(line.text))?.items[0];
      const labelMarkers=text.filter(i=>isAddress.test(i.str)||/^product details\b/i.test(i.str)||trackingPattern.test(i.str));
      const hasLabel=labelMarkers.length>0;
      const standalone=heading&&!hasLabel&&y(heading)>top(full)-full.height*.3;
      if(!custom&&heading&&hasLabel&&labelMarkers.every(i=>y(i)<=y(heading))){
       throw new Error(`${where}: the shipping section is not above the invoice. Rotate the page upright or use a custom rectangle.`);
      }
      const edge=heading&&!standalone?divider(image,heading,text.filter(i=>y(i)>y(heading)+3).sort((a,b)=>y(a)-y(b))[0],full):null;
      const invoiceItems=heading?text.filter(i=>standalone||y(i)<=edge):[];
      const invoiceBox=heading?artwork(image,full,bottom(full),standalone?top(full):edge):null;
      const sold=invoiceItems.find(i=>/^sold\s*by\s*:/i.test(i.str));
      const soldBy=clean(sold?.str.replace(/^sold\s*by\s*:\s*/i,''))||(sold?clean(invoiceItems.find(i=>Math.abs(x(i)-x(sold))<12&&y(i)<y(sold)&&y(i)>y(sold)-17)?.str):'');
      const purchase=invoiceItems.find(i=>/^purchase order\b/i.test(i.str));
      const purchaseIds=purchase?unique([...ids(purchase.str),...invoiceItems.filter(i=>Math.abs(x(i)-x(purchase))<14&&y(i)<y(purchase)&&y(i)>y(purchase)-22).flatMap(i=>ids(i.str))]):[];
      const invoice=invoiceBox?{...ref,box:invoiceBox,full,orderIds:purchaseIds,seller:soldBy}:null;
      if(standalone&&invoice){invoices.push(invoice);continue;}
      if(!custom&&!hasLabel){
       if(!artwork(image,full)){warnings.push(`${where}: blank page skipped.`);continue;}
       throw new Error(`${where}: shipping landmarks could not be read. Select the label pages and use a custom rectangle.`);
      }
      if(!custom&&!heading&&text.some(i=>/GSTIN|BILL TO\s*\/\s*SHIP TO/i.test(i.str)))throw new Error(`${where}: invoice boundary could not be confirmed. Use a custom rectangle.`);
      const box=custom?shippingBounds('meesho',page,[],options):artwork(image,full,edge??bottom(full));
      if(!box||box.width<10||box.height<10)throw new Error(`${where}: the label region is empty or too small.`);
      const labelItems=text.filter(i=>y(i)>=box.bottom&&y(i)<=top(box)&&x(i)>=box.left-2&&x(i)<=box.left+box.width);
      const address=labelItems.find(i=>isAddress.test(i.str));
      const product=labelItems.find(i=>/^product details\b/i.test(i.str));
      const rows=productRows(labelItems);
      const orderIds=unique(rows.flatMap(r=>r.orderIds));
      if(!orderIds.length&&product)orderIds.push(...unique(labelItems.filter(i=>y(i)<y(product)).flatMap(i=>ids(i.str))).filter(id=>id.includes('_')));
      const routing=[...labelItems,...recognizedWords.filter(i=>y(i)>=box.bottom&&y(i)<=top(box))].filter(i=>!address||x(i)>x(address)+box.width*.25);
      const courierMatch=routing.map(i=>i.str.match(provider)?.[0]).find(Boolean);
      const courier=providerNames[courierMatch?.toLowerCase().replace(/\s/g,'')]||courierMatch||'Unknown';
      const shipmentIds=unique(routing.flatMap(i=>{
       const match=i.str.match(/\b(?:AWB|Tracking(?: ID| No\.)?)\s*[:#-]?\s*([A-Z0-9-]{8,})\b/i);
       return (match&&/\d/.test(match[1]))?[match[1].toUpperCase()]:i.str.split(/\s+/).filter(v=>trackingPattern.test(v)).map(v=>v.toUpperCase());
      }));
      if(shipmentIds.length>1)throw new Error(`${where}: multiple tracking IDs share the selected region. Use a custom rectangle around one label at a time.`);
      const returnLine=labelItems.find(i=>isReturn.test(i.str));
      const addressLines=address?textLines(labelItems.filter(i=>Math.abs(x(i)-x(address))<12&&y(i)<y(address)&&y(i)>(returnLine?y(returnLine):y(address)-105))).map(l=>l.text):[];
      const record={...ref,id:`${fileIndex}:${pageIndex}`,position:records.length,box,full,
       combined:invoice?artwork(image,full):null,invoiceRefs:invoice?[invoice]:[],
       orderIds,shipmentIds,courier,seller:soldBy||'Unknown',customer:addressLines[0]||'',address:addressLines.join(' '),
       products:rows.map(({orderIds,...row})=>({...row,product:[row.size,row.color].filter(value=>value&&!/^n\/?a$/i.test(value)).join(' / ')})),
       multi:orderIds.length>1||labelItems.some(i=>/\bmulti(?:ple)?[ -]orders?\b/i.test(i.str))};
      if(invoice&&purchaseIds.length&&orderIds.length&&!purchaseIds.some(id=>orderIds.some(order=>matchesOrder(order,id)))){
       record.invoiceRefs=[];record.combined=null;
       if(retain)throw new Error(`${where}: the label and invoice order IDs disagree.`);
       warnings.push(`${where}: invoice order ID differs from the label.`);
      }
      records.push(record);
     }finally{image.canvas.width=image.canvas.height=0;}
    }
   }finally{await doc.destroy();}
  }
 }finally{await worker?.terminate();}
 if(!records.length)throw new Error('No Meesho shipping labels were detected.');
 for(const invoice of invoices){
  const matches=records.filter(r=>r.orderIds.some(id=>invoice.orderIds.some(purchase=>matchesOrder(id,purchase))));
  const local=matches.filter(r=>r.fileIndex===invoice.fileIndex);
  const candidates=local.length?local:matches;
  if(candidates.length===1){candidates[0].invoiceRefs.push(invoice);if(invoice.seller)candidates[0].seller=invoice.seller;}
  else if(retain)throw new Error(`${invoice.sourceName}, page ${invoice.sourcePage}: standalone invoice has no unique order match.`);
  else warnings.push(`${invoice.sourceName}, page ${invoice.sourcePage}: standalone invoice has no unique order match.`);
 }
 for(const record of records){
  const missing=[!record.orderIds.length&&'order ID',!record.shipmentIds.length&&'tracking ID',record.courier==='Unknown'&&'courier',
   record.seller==='Unknown'&&'seller',(!record.products.length||record.products.some(p=>!p.sku||p.quantity===null))&&'SKU or quantity'].filter(Boolean);
  record.warnings=missing.length?[`Could not extract ${missing.join(', ')}.`]:[];
  if(retain&&!record.invoiceRefs.length)record.warnings.push('No associated invoice was found; the label is retained.');
  warnings.push(...record.warnings.map(message=>`${record.sourceName}, page ${record.sourcePage}: ${message}`));
 }
 return {sources,records,warnings,options};
}

export function orderMeesho(records,options){
 const group=record=>enabled(options.combineValmo)&&record.courier==='ValmoExpress'?'Valmo':record.courier;
 const compare=(a,b)=>a.localeCompare(b,'en',{numeric:true,sensitivity:'base'});
 return [...records].sort((a,b)=>(enabled(options.multiLast)?Number(a.multi)-Number(b.multi):0)
  ||(enabled(options.courierSort)?compare(group(a),group(b)):0)
  ||(enabled(options.sellerSort)?compare(a.seller,b.seller):0)||a.position-b.position);
}

export async function processMeesho(items,options,progress,dependencies){
 const analysis=await analyzeMeesho(items,options,progress,dependencies);
 return packageLabelOutputs(analysis,progress,'Meesho',{order:orderMeesho,layoutFactory:createMeeshoPrint});
}
