import { PDFDocument } from 'pdf-lib';

// Independent implementation. Reference workflows are documented in
// docs/AMAZON-LABEL-CROPPER.md; no third-party application code is bundled.
// ponytail: text markers cover known layouts; custom bounds handle other exports.
export function shippingBounds(market, page, items, options) {
 const c=page.getCropBox();
 if(page.getRotation().angle%360!==0)throw new Error('Rotate pages to 0 degrees before cropping shipping labels.');
 if(options.cropMode==='custom'){
  const [x,y,w,h]=['x','y','width','height'].map(key=>Number(options[key])/100);
  if(![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>1||y+h>1)throw new Error('The custom crop rectangle must stay inside the page.');
  return {left:c.x+x*c.width,bottom:c.y+(1-y-h)*c.height,width:w*c.width,height:h*c.height};
 }
 const text=items.map(i=>i.str).join(' ').replace(/\s+/g,' ').toLowerCase();
 if(market==='amazon'){
  const tracking=/\b(tracking\s*(id|number)|awb|easy\s*ship|shipping label)\b|tracking\s*#/.test(text);
  const shipping=tracking||/\b(ship\s*to|shipping address)\b/.test(text);
  const invoice=/\b(tax invoice|invoice number|invoice no\.?|bill of supply)\b/.test(text);
  // Invoices often also contain a shipping address; that alone is not a label.
  if(invoice&&!tracking)return null;
  if(!shipping)throw new Error('Amazon shipping markers were not found. Use custom mode and select only label pages.');
  if(invoice)throw new Error('Amazon label and invoice text share a page. Use custom mode to select the label area.');
  return {left:c.x,bottom:c.y,width:c.width,height:c.height};
 }
 if(market==='flipkart'){
  if(!/e[ -]?kart|flipkart/.test(text))throw new Error('Flipkart shipping markers were not found. Use custom mode for this layout.');
  if(Math.abs(c.width-595.28)>6||Math.abs(c.height-841.89)>6)throw new Error('The Flipkart preset requires portrait A4 pages. Use custom mode for this layout.');
  return {left:c.x+180,bottom:c.y+458,width:238,height:365};
 }
 if(!/customer address|exchange/.test(text))throw new Error('Meesho address markers were not found. Use custom mode for this layout.');
 const boundary=items.filter(i=>/original\s+for\s+recipient|tax\s+invoice/i.test(i.str)).map(i=>i.transform[5]+Math.abs(i.height||i.transform[3]||0)+5).filter(y=>y>c.y&&y<c.y+c.height);
 if(!boundary.length)throw new Error('The Meesho invoice boundary was not found. Use custom mode to select the label area.');
 const bottom=Math.max(...boundary);
 return {left:c.x,bottom,width:c.width,height:c.y+c.height-bottom};
}

export async function amazonContentBounds(renderedPage,page,findSkuGap=false){
 const c=page.getCropBox();
 // Already label-sized: keep its existing quiet zones and page geometry.
 if(c.width<=306&&c.height<=450)return {left:c.x,bottom:c.y,width:c.width,height:c.height};
 const original=renderedPage.getViewport({scale:1});
 const view=renderedPage.getViewport({scale:Math.min(1,1200/Math.max(original.width,original.height))});
 const canvas=document.createElement('canvas');canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);
 try{
  const ctx=canvas.getContext('2d');
  await renderedPage.render({canvasContext:ctx,viewport:view,background:'#ffffff'}).promise;
  const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
  let left=canvas.width,right=-1,top=canvas.height,bottom=-1;
  const inkRows=new Uint8Array(canvas.height);
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
   const i=(y*canvas.width+x)*4;
   if(data[i+3]>0&&Math.min(data[i],data[i+1],data[i+2])<220){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);inkRows[y]=1;}
  }
  if(right<left||bottom<top)throw new Error('No visible Amazon label content was found. Use custom mode for this page.');
  // Keep nine PDF points of white space around artwork and barcode quiet zones.
  const padding=9*view.scale;
  const [x1,y1]=view.convertToPdfPoint(Math.max(0,left-padding),Math.min(view.height,bottom+1+padding));
  const [x2,y2]=view.convertToPdfPoint(Math.min(view.width,right+1+padding),Math.max(0,top-padding));
  const box={left:Math.max(c.x,x1),bottom:Math.max(c.y,y1),width:Math.min(c.x+c.width,x2)-Math.max(c.x,x1),height:Math.min(c.y+c.height,y2)-Math.max(c.y,y1)};
  if(findSkuGap){
   // ATSPL labels leave a full-width gap between the declaration table and routing footer.
   const height=bottom-top;
   for(let row=top+1;row<bottom;row++){
    if(inkRows[row])continue;
    const start=row;
    while(row<bottom&&!inkRows[row])row++;
    if(start<top+height*.70||start>top+height*.84||row-start<height*.046)continue;
    const [gapLeft,gapTop]=view.convertToPdfPoint(left,start+2);
    const [gapRight,gapBottom]=view.convertToPdfPoint(right+1,row-2);
    box.skuGap={left:gapLeft-box.left,top:gapTop-box.bottom,bottom:gapBottom-box.bottom,width:gapRight-gapLeft};
    break;
   }
  }
  return box;
 }finally{canvas.width=canvas.height=0;}
}

export async function cropShippingLabels(tool,item,options,progress,{parsePages,loadRendered}){
 const source=await PDFDocument.load(item.data),out=await PDFDocument.create();
 const selected=parsePages(options.pages,source.getPageCount()),market=tool.id.split('-')[0];
 const rendered=options.cropMode==='custom'?null:await loadRendered(item.data);
 let skipped=0;
 try{
  for(const [position,index] of selected.entries()){
   const page=source.getPage(index);
   const renderedPage=rendered?await rendered.getPage(index+1):null;
   const items=renderedPage?(await renderedPage.getTextContent()).items:[];
   let box;
   try{
    box=shippingBounds(market,page,items,options);
    if(box&&market==='amazon'&&options.cropMode!=='custom')box=await amazonContentBounds(renderedPage,page);
   }catch(error){throw new Error(`Page ${index+1}: ${error.message}`);}
   if(!box){skipped++;continue;}
   if(box.width<10||box.height<10)throw new Error(`Page ${index+1}: the detected label area is too small. Use custom mode.`);
   const embedded=await out.embedPage(page,{left:box.left,bottom:box.bottom,right:box.left+box.width,top:box.bottom+box.height});
   const size=options.labelOutput==='thermal'?[288,432]:[box.width,box.height];
   const target=out.addPage(size),scale=Math.min(size[0]/box.width,size[1]/box.height);
   target.drawPage(embedded,{x:(size[0]-box.width*scale)/2,y:(size[1]-box.height*scale)/2,width:box.width*scale,height:box.height*scale});
   progress((position+1)/selected.length,`Preparing label ${position+1} of ${selected.length}…`);
  }
 }finally{await rendered?.destroy();}
 if(!out.getPageCount())throw new Error('No shipping labels were found in the selected pages.');
 const data=await out.save();
 return {blob:new Blob([data],{type:'application/pdf'}),name:`${item.file.name.replace(/\.pdf$/i,'')}-${market}-labels.pdf`,note:`${out.getPageCount()} labels prepared; ${skipped} invoice-only pages skipped. Open the PDF to inspect all labels before printing at Actual Size (100%).`};
}
