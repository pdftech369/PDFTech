import { degrees, rgb } from 'pdf-lib';
import { enabled } from './flipkart-settings.js';

const A4=[595.28,841.89];
const pdfBounds=b=>({left:b.left,bottom:b.bottom,right:b.left+b.width,top:b.bottom+b.height});
const pageLabel=record=>`${record.sourceName}, page ${record.sourcePage}`;

export async function createMeeshoPrint({pdf,font,options,addPage,numberBand}){
 const retain=options.invoiceMode!=='omit';
 const separate=options.labelFormat==='separate';
 const single=options.labelFormat==='single';
 const containsInvoice=retain&&!separate;
 const original=options.invoiceMode==='original';
 const compact=options.invoiceMode==='compact';
 const a4=enabled(options.printA4);
 if(a4&&(original||compact))throw new Error('Choose Keep Invoice for two units per A4 sheet, or turn off Print on A4 for original or 4×4 output.');
 const cols=a4&&!retain?2:1,rows=a4?2:1;
 const margin=Number(options.printMargin)*72/25.4;
 const timestamp=enabled(options.labelDate)?displayTime(options.labelTimezone):'';
 const qr=enabled(options.storeQR)?await storeCode(options.storeURL):null;
 const qrSide=qr?Math.max(49,(qr.size+8)*1.15):0;
 const labelNumbers=a4&&enabled(options.pageNumbers);
 const sideQR=Boolean(qr&&a4&&retain);
 const band=(side)=>(timestamp&&options.datePlacement===side?15:0)+(qr&&!sideQR&&options.qrPlacement.startsWith(side)?qrSide+8:0)+(side==='bottom'&&labelNumbers?12:0);
 let sheet,slot=0;
 function reset(){sheet=null;slot=0;}
 async function drawArtwork(page,source,bounds,left,low,scale,rotate=false){
  const embedded=await pdf.embedPage(source,pdfBounds(bounds));
  page.drawPage(embedded,{x:left+(rotate?bounds.height*scale:0),y:low,width:bounds.width*scale,height:bounds.height*scale,rotate:degrees(rotate?90:0)});
 }
 async function draw(record,sources,index,total){
  const samePage=invoice=>invoice.fileIndex===record.fileIndex&&invoice.pageIndex===record.pageIndex;
  const inline=containsInvoice&&record.invoiceRefs.some(samePage);
  const primary={...record,box:original?record.full:inline?record.combined:record.box};
  const extras=retain?record.invoiceRefs.filter(invoice=>separate||!samePage(invoice)):[];
  const refs=[primary,...(original||separate?[]:extras)];
  if(compact&&!record.invoiceRefs.length)throw new Error(`${pageLabel(record)}: no associated invoice fits the compact mode. Choose another invoice mode.`);
  const unscaledWidth=Math.max(...refs.map(r=>r.box.width));
  const unscaledHeight=refs.reduce((sum,r)=>sum+r.box.height,0),gap=refs.length>1?4:0;
  const padding=original?0:margin;
  const topBand=band('top'),bottomBand=band('bottom');
  const native=!single&&(original||(containsInvoice&&!compact&&!a4)||options.paperLayout==='crop');
  const size=a4||single?A4:compact?[288,288]:native?[
   Math.max(unscaledWidth,qrSide?qrSide+16:0)+padding*2,
   unscaledHeight+gap*(refs.length-1)+padding*2+numberBand+topBand+bottomBand,
  ]:[288,432];
  const cw=size[0]/cols,ch=(size[1]-numberBand)/rows;
  const gutter=a4?Math.max(padding,8):padding;
  const sideBand=sideQR?qrSide+8:0;
  const availableWidth=cw-2*gutter-sideBand,availableHeight=ch-2*gutter-topBand-bottomBand-gap*(refs.length-1);
  const normalScale=Math.min(1,availableWidth/unscaledWidth,availableHeight/unscaledHeight);
  const rotatedScale=Math.min(1,availableWidth/unscaledHeight,availableHeight/unscaledWidth);
  const rotate=!containsInvoice&&(!native||a4)&&rotatedScale>normalScale*1.12;
  const scale=native&&!a4&&!compact?1:rotate?rotatedScale:normalScale;
  const minimum=containsInvoice?.55:.43;
  if(availableWidth<=0||availableHeight<=0||scale<minimum||qrSide+8>availableWidth){
   const alternative=compact?'Choose Keep Invoice at original artwork size or two units on A4.':a4?'Use one unit per page, or reduce print margins or overlays.':'Choose Original artwork size or reduce print margins or overlays.';
   throw new Error(`${pageLabel(record)}: the content would print too small for this layout. ${alternative}`);
  }
  if(!sheet)sheet=addPage(size);
  const col=slot%cols,row=Math.floor(slot/cols),left=col*cw,low=numberBand+(rows-1-row)*ch;
  const artLeft=left+(sideQR&&options.qrPlacement.endsWith('left')?sideBand:0);
  const artHeight=rotate?unscaledWidth:unscaledHeight;
  let cursor=low+gutter+bottomBand+(availableHeight+artHeight*scale)/2+gap*(refs.length-1);
  for(const ref of refs){
   cursor-=(rotate?ref.box.width:ref.box.height)*scale;
   const width=(rotate?ref.box.height:ref.box.width)*scale;
   await drawArtwork(sheet,sources[ref.fileIndex].pdf.getPage(ref.pageIndex),ref.box,artLeft+(cw-sideBand-width)/2,cursor,scale,rotate);
   cursor-=gap;
  }
  const textX=left+Math.max(gutter,5);
  let textY=low+Math.max(gutter,4);
  if(labelNumbers){sheet.drawText(`Label ${index} / ${total}`,{x:textX,y:textY,size:8,font});textY+=12;}
  if(timestamp){
   const dateY=options.datePlacement==='top'?low+ch-gutter-10:textY;
   const size=Math.min(9,(cw-2*Math.max(gutter,5))/font.widthOfTextAtSize(timestamp,1));
   if(size<7)throw new Error(`${pageLabel(record)}: the timestamp needs a wider label.`);
   sheet.drawText(timestamp,{x:textX,y:dateY,size,font});
  }
  if(qr){
   const atTop=options.qrPlacement.startsWith('top'),atRight=options.qrPlacement.endsWith('right');
   const inset=Math.max(gutter,4);
   const qrX=atRight?left+cw-inset-qrSide:left+inset;
   const qrY=atTop?low+ch-inset-qrSide-(timestamp&&options.datePlacement==='top'?15:0):textY+(timestamp&&options.datePlacement==='bottom'?15:0);
   const unit=qrSide/(qr.size+8);
   sheet.drawRectangle({x:qrX,y:qrY,width:qrSide,height:qrSide,color:rgb(1,1,1)});
   for(let r=0;r<qr.size;r++)for(let c=0;c<qr.size;c++){
    if(qr.get(r,c))sheet.drawRectangle({x:qrX+(c+4)*unit,y:qrY+(qr.size+3-r)*unit,width:unit+.03,height:unit+.03,color:rgb(0,0,0)});
   }
  }
  slot++;
  if(slot===cols*rows)reset();
  if(original||separate)for(const ref of extras){
   const b=original?ref.full:ref.box;
   const page=addPage(original?[b.width,b.height+numberBand]:A4);
   const padding=original?0:Math.max(margin,12);
   const usableHeight=page.getHeight()-numberBand;
   const scale=Math.min(1,(page.getWidth()-2*padding)/b.width,(usableHeight-2*padding)/b.height);
   await drawArtwork(page,sources[ref.fileIndex].pdf.getPage(ref.pageIndex),b,(page.getWidth()-b.width*scale)/2,numberBand+usableHeight-padding-b.height*scale,scale);
  }
 }
 return {draw,reset};
}

function displayTime(value){
 const timeZone=String(value||'').trim()||undefined;
 try{
  const formatter=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone});
  return `${formatter.format(new Date())} (${timeZone||formatter.resolvedOptions().timeZone})`;
 }catch{throw new Error('Enter a valid IANA timezone such as Asia/Kolkata, or leave it blank to use local time.');}
}

async function storeCode(value){
 let url;
 try{url=new URL(String(value).trim());}catch{throw new Error('Enter a complete HTTPS or HTTP store URL.');}
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.href.length>250)throw new Error('Use an HTTP or HTTPS store URL under 251 characters and without credentials.');
 const {default:QRCode}=await import('qrcode');
 return QRCode.create(url.href,{errorCorrectionLevel:'M'}).modules;
}
