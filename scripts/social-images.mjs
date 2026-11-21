import { createCanvas, loadImage } from '@napi-rs/canvas';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

export async function buildSocialImages(tools){
 const svg=readFileSync('src/favicon.svg','utf8').replace('<svg ','<svg width="256" height="256" ');
 const mark=await loadImage(Buffer.from(svg));
 const logo=createCanvas(256,256);
 logo.getContext('2d').drawImage(mark,0,0,256,256);
 mkdirSync('dist/social',{recursive:true});
 writeFileSync('dist/social/logo.png',logo.toBuffer('image/png'));

 for(const {id,name,color,tint} of [{id:'pdftech',name:'PDF tools and shipping label croppers',color:'#f24943',tint:'#fff1ee'},...tools]){
  const card=createCanvas(1200,630);
  const ctx=card.getContext('2d');
  ctx.fillStyle='#f8f9fc';
  ctx.fillRect(0,0,1200,630);
  ctx.drawImage(mark,76,64,56,56);
  ctx.fillStyle='#202834';
  ctx.font='bold 36px Arial, sans-serif';
  ctx.fillText('PDFTech',150,104);

  ctx.font='bold 68px Arial, sans-serif';
  const lines=[];
  let line='';
  for(const word of name.split(' ')){
   const candidate=line?line+' '+word:word;
   if(line&&ctx.measureText(candidate).width>710){
    lines.push(line);
    line=word;
   }else line=candidate;
  }
  lines.push(line);
  lines.forEach((text,index)=>ctx.fillText(text,76,306+(index-(lines.length-1)/2)*78));
  ctx.font='32px Arial, sans-serif';
  ctx.fillText('pdftech.in',76,549);

  ctx.fillStyle=tint;
  ctx.beginPath();
  ctx.roundRect(858,141,266,348,36);
  ctx.fill();
  ctx.fillStyle='#fff';
  ctx.beginPath();
  ctx.roundRect(917,201,148,228,14);
  ctx.fill();
  ctx.fillStyle=color;
  ctx.fillRect(945,238,92,12);
  ctx.fillStyle='#dfe3eb';
  [92,76,92].forEach((width,index)=>ctx.fillRect(945,270+index*25,width,8));
  ctx.fillStyle=color;
  ctx.fillRect(945,370,56,12);
  writeFileSync('dist/social/'+id+'.jpg',card.toBuffer('image/jpeg',88));
 }
}
