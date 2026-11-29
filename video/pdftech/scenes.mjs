import {loadImage} from '@napi-rs/canvas';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';

const asset = path => loadImage(fileURLToPath(new URL('../../'+path, import.meta.url)));
const vector = await readFile(new URL('../../src/favicon.svg', import.meta.url), 'utf8');
const [mark, roadmap] = await Promise.all([
  loadImage(Buffer.from(vector.replace('<svg ', '<svg width=\"256\" height=\"256\" '))),
  asset('assets/roadmap/marketplace-upload.png'),
]);
const coral = '#f24943', ink = '#080b23', white = '#f5f7ff', muted = '#a9b8e1';
const markets = [['Amazon','#ffc16a','A'],['Flipkart','#68a5ff','F'],['Meesho','#ff9be2','M']];
const clamp = x => Math.max(0,Math.min(1,x));
const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
const between = (a,b,p) => a+(b-a)*p;

function box(c,x,y,w,h,r,fill,stroke) {
  c.beginPath(); c.roundRect(x,y,w,h,r);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=1.2;c.stroke();}
}
function type(c,value,x,y,size,fill=white,weight=700,align='center') {
  c.fillStyle=fill; c.textAlign=align; c.textBaseline='middle'; c.font=`${weight >= 650 ? 'bold' : 'normal'} ${size}px "Segoe UI", Arial`;
  c.fillText(value,x,y);
}
function lines(c,words,x,y,size,fill=white,space=1.07) {
  words.forEach((word,i)=>type(c,word,x,y+size*i*space,size,fill));
}
function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,2,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function glass(c,x,y,w,h,r=20) {
  const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#263b70');g.addColorStop(.44,'#131e46');g.addColorStop(1,'#10132e');
  box(c,x,y+6,w,h,r,'#080a1b','#262f54');box(c,x,y,w,h,r,g,'#697db275');
  box(c,x+12,y+2,w-24,1,0,'#b9c8ff4f');
}
function pill(c,label,x,y,w,fill='#141e3f',tone='#cbd8ff',size=15) {
  box(c,x-w/2,y-15,w,30,15,fill,'#a6b6ff38');type(c,label,x,y,size,tone,650);
}
function brand(c,x,y,s) {
  c.save();c.translate(x,y);c.scale(s,s);
  glow(c,-87,0,77,'#f2494354');c.drawImage(mark,-117,-29,58,58);
  type(c,'PDFTech',-44,0,44,white,750,'left'); type(c,'.',-44+c.measureText('PDFTech').width,0,44,coral,800,'left');c.restore();
}
function label(c,x,y,w,h,accent='#6a8cff') {
  c.save();c.translate(x,y);c.scale(w/100,h/145);
  box(c,0,0,100,145,5,'#edf1fc','#aabbdb');
  box(c,7,8,86,14,2,'#1a2543'); type(c,'SHIP LABEL',50,15,8,'#fff',750);
  box(c,8,29,31,6,2,accent);box(c,45,29,40,5,2,'#a5b0c5');
  for(let i=0;i<25;i++) { const bx=10+i*3.25;box(c,bx,43,1+i%3*.45,24,0,'#1b2540'); }
  box(c,8,73,84,32,2,'#dce4f4','#bdc8db');
  [43,36,51].forEach((v,i)=>box(c,14,79+i*7,v,3,1,'#8997b0'));
  for(let i=0;i<7;i++)for(let j=0;j<7;j++)if((i*i+j*11+i*j)%5<3)box(c,72+i*2.2,80+j*2.2,2,2,0,'#34425c');
  box(c,8,113,84,22,2,'#e3e9f6','#bac7da');
  [28,57,78].forEach(v=>box(c,v,113,1,22,0,'#bcc8db'));
  box(c,10,116,14,3,1,accent);box(c,32,116,19,3,1,'#909db4');
  box(c,10,126,73,2,1,'#b4bfd2');c.restore();
}
function floatingLabel(c,x,y,w,angle,accent,alpha=1){
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
  box(c,-w/2+5,-w*.725+8,w,w*1.45,5,'#080c24a6');label(c,-w/2,-w*.725,w,w*1.45,accent);c.restore();
}
function background(c,s,t){
  c.fillStyle=ink;c.fillRect(-s.w/2,-s.h/2,s.w,s.h);
  glow(c,-s.w*.32,-s.h*.05,s.w*.8,'#173d96a6');glow(c,s.w*.31,s.h*.16,s.w*.7,'#54258ba9');
  glow(c,0,s.h*.16,s.w*.46,'#202d8150');
  c.save(); c.lineWidth=1;
  for(let i=0;i<32;i++){
    const x=(((i*131.91)%997)/997-.5)*s.w;
    const y=(((i*83.17)%701)/701-.5)*s.h+7*Math.sin(t*2+i);
    box(c,x,y,i%5===0?2.6:1.2,i%5===0?2.6:1.2,1,i%3===0?'#ab8cff85':'#70a8ff60');
  }
  for(let i=0;i<6;i++){
    c.beginPath();c.ellipse(0,s.h*.19,100+i*s.w*.084,32+i*13,-.16,0,Math.PI*2);
    c.strokeStyle=i===3?'#6489ff59':'#6b77cc2c';c.stroke();
  }
  c.restore();
}
function marketCard(c,x,y,index,p){
  const [name,tone,initial]=markets[index];
  c.save(); c.translate(x,y+(1-p)*55);c.rotate((index-1)*.045);c.globalAlpha*=.15+.85*p;
  glow(c,0,35,135,tone+'36');glass(c,-86,-69,172,139);
  box(c,-67,-48,37,37,9,tone);type(c,initial,-48.5,-30,23,'#121b35',800);
  type(c,name,-64,17,25,white,720,'left');type(c,'Label cropper',-64,44,13,muted,550,'left');
  floatingLabel(c,65,-47,45,.22,tone);c.restore();
}
const scenes = [
  function problem(c,s,t){
    const p=smooth(t/3.8), y=s.art+20;
    // Lit work surface, laptop, physical labels and a stack of packing boxes.
    c.save();c.translate(0,y);c.transform(1,-.09,.25,1,0,0);
    const desk=c.createLinearGradient(-280,-100,240,180);desk.addColorStop(0,'#243d6b');desk.addColorStop(1,'#0e1633');
    box(c,-286,-80,545,202,32,desk,'#5570a66b');
    box(c,-116,-123,238,148,13,'#080e23','#7488ad');box(c,-107,-114,220,128,7,'#191f49');
    for(let i=0;i<3;i++){box(c,-90,-93+i*29,163-i*15,19,4,'#303c68');box(c,-84,-89+i*29,23,11,2,'#fa655e');}
    box(c,-132,26,274,37,9,'#38466b','#8292b36d');
    for(let i=0;i<10;i++)box(c,-111+i*24,34,17,3,1,'#7c8ca66c');
    box(c,145,-20,91,90,5,'#6b4d55','#b08a7c');box(c,145,-23,93,17,4,'#977366');box(c,178,-20,15,86,2,'#b58b70');
    c.restore();
    [[-220,22,-.35],[-138,104,.22],[71,96,-.22],[209,53,.24]].forEach(([x,dy,a],i)=>{
      floatingLabel(c,x+(i-1.5)*27*p,y+dy-p*(34+i*28),70+i%2*13,a+p*.22,markets[i%3][1]);
    });
    c.save(); c.globalAlpha=1-p*.9; c.translate(-146,y+53);c.rotate(-.35);
    box(c,-24,64,279,30,15,'#152952');box(c,-40,43,122,58,29,'#9b6e75');box(c,-70,48,60,14,7,'#b4878e');c.restore();
    const size=s.mode==='hero'?59:50;
    lines(c,['Still Managing Shipping','Labels Manually?'],0,s.head,size);
    markets.forEach(([name,tone],i)=>pill(c,name,(i-1)*116,s.head+size*2.08,105,'#121d3d',tone));
  },
  function intro(c,s,t){
    const y=s.art-21,p=smooth(t/.8);
    for(let i=0;i<4;i++){
      c.save();c.translate(0,y);c.rotate(-.13+i*.13);c.scale(1,.47+i*.08);
      c.beginPath();c.arc(0,0,143+i*33+8*Math.sin(t*2+i),0,Math.PI*2);c.lineWidth=1.6;
      c.strokeStyle=['#647effa6','#a786ff99','#54d9f279','#f2494360'][i];c.stroke();c.restore();
    }
    glow(c,0,y,259,'#4d65e984');
    c.save();c.globalAlpha*=p;brand(c,0,y,between(.72,1.35,p)+.018*Math.sin(t*2));c.restore();
    type(c,'Meet PDFTech',0,s.head+12,65);
    type(c,'Your Marketplace Workflow, Simplified.',0,s.head+76,s.mode==='reel'?24:29,muted,550);
  },
  function marketplace(c,s,t){
    lines(c,['Built for','Marketplace Sellers'],0,s.head,57);
    markets.forEach((_,i)=>marketCard(c,(i-1)*187,s.art+Math.cos(i*1.51+t*1.9)*12+(i===1?-22:26),i,smooth((t-.15*i)/.7)));
  },
  function processing(c,s,t){
    const y=s.art, p=smooth((t-1.0)/2.4), scan=clamp((t-.7)/1.7);
    lines(c,['Upload. Process.','Download.'],0,s.head,57);
    glass(c,-268,y-110,536,230);
    type(c,'Original PDF',-167,y-84,17,muted,630);
    type(c,'Cropped labels',137,y-84,17,muted,630);
    box(c,-221,y-59,107,147,7,'#f0f2ff','#acbcf2');
    label(c,-212,y-45,41,60,'#6689ee');label(c,-164,y-45,41,60,'#6689ee');
    box(c,-210,y+23,80,41,2,'#d3ddf0');box(c,-204,y+32,48,3,1,'#9aabd3');box(c,-204,y+45,66,3,1,'#9aabd3');
    if(scan>0){box(c,-215,y-49,94,68,4,null,'#5c63fb');box(c,-215,y-48+68*scan,94,2,1,'#507ffc');}
    glow(c,-14,y+12,94,'#426ef671');
    pill(c,'→',-15,y+12,55,'#293f79','#c9d9ff',26);
    if(p>0){
      floatingLabel(c,between(-175,82,p),between(y-12,y+16,p),between(40,70,p),-p*.10,'#6689ee',p);
      floatingLabel(c,between(-141,173,p),between(y-12,y+15,p),between(40,70,p),p*.09,'#6689ee',p);
    }
    ['Upload PDF','Detect labels','Auto-crop','Download'].forEach((a,i)=>pill(c,a,-198+i*132,y+150,123,t>i*1.04?'#2e4a88':'#141e3f',t>i*1.04?white:muted,13));
  },
  function ai(c,s,t){
    const y=s.art;
    pill(c,'COMING SOON · ROADMAP PREVIEW',0,s.head-54,342,'#4c306e','#f3dcff',14);
    lines(c,['One Upload.','Smart AI Detection.'],0,s.head,55);
    const reveal=smooth((t-2.05)/.63);
    if(reveal<1){
      c.save();c.globalAlpha*=1-reveal;glass(c,-236,y-105,472,200);
      type(c,'Scan marketplace PDFs',0,y-67,24);
      markets.forEach(([,tone],i)=>floatingLabel(c,between((i-1)*140,(i-1)*74,smooth(t/1.7)),y+15,55,(i-1)*.17,tone));
      const py=y-24+78*clamp((t-.35)/1.4);glow(c,0,py,132,'#5f82f986');box(c,-170,py,340,2,1,'#b5c7ff');c.restore();
    }
    if(reveal>0){
      c.save();c.globalAlpha*=reveal;
      glass(c,-251,y-151,502,313);c.drawImage(roadmap,0,0,680,438,-243,y-146,486,303);c.restore();
    }
  },
  function productivity(c,s,t){
    lines(c,['Less Manual Work.','More Productivity.'],0,s.head,56);
    const y=s.art,p=smooth(t/1.65);
    c.save();c.globalAlpha*=p;glass(c,-256,y-123,512,250);
    type(c,'Shipping label files',-231,y-94,22,white,690,'left');
    markets.forEach(([name,tone],i)=>{
      const row=y-51+i*53;box(c,-227,row,454,44,8,'#253865','#778fc45b');
      type(c,`${name.toLowerCase()}-labels.pdf`,-165,row+22,17,white,650,'left');
      type(c,'PDF',203,row+22,12,tone,750,'right');
    });c.restore();
    markets.forEach(([,tone],i)=>floatingLabel(c,between(-149+i*154,-199,p),between(y+Math.sin(i*3)*61,y-30+i*53,p),between(81,22,p),between((i-1)*.43,0,p),tone));
  },
  function close(c,s,t){
    const p=smooth(t/.8), y=s.mode==='reel'?-190:-145;
    floatingLabel(c,-279,y+25,107,-.28+.04*Math.sin(t*1.4),'#618aff',.43);
    floatingLabel(c,278,y+133,93,.32+.05*Math.sin(t*1.4),'#b87eff',.40);
    glow(c,0,y,280,'#4a52c27c');
    c.save();c.globalAlpha*=.3+.7*p;brand(c,0,y,between(.86,1.17,p));c.restore();
    lines(c,['Smarter Shipping.','Simpler Business.'],0,y+110,59);
    lines(c,['Everything Marketplace Sellers','Need, In One Place.'],0,y+246,24,muted,1.18);
    box(c,-131,y+310,262,49,24,coral,'#ffb0a2');type(c,'Explore PDFTech  →',0,y+334,22,'#100d20',750);
    type(c,'https://pdftech.in/',0,y+389,20,white,570);
  }
];

export const editions={
  hero:{width:1920,height:1080,ranges:[0,4,8,13,19,24,28,32],rate:24},
  reel:{width:1080,height:1920,ranges:[0,4,8,13,19,24,28,32],rate:24},
  square:{width:1080,height:1080,ranges:[0,2.5,5,8,12,15,17.5,21],rate:24},
};
export const duration = edition => edition.ranges.at(-1);

export function draw(c,mode,t){
  const edition=editions[mode];
  const {width,height,ranges}=edition;
  const factor=mode==='hero'?1.64:1.59;
  const s={mode,w:width/factor,h:height/factor,head:mode==='reel'?-320:-225,art:mode==='reel'?42:58};
  c.setTransform(factor,0,0,factor,width/2,height/2);
  const i=Math.max(0,ranges.findIndex(end=>t<end)-1);
  const local=t-ranges[i], span=ranges[i+1]-ranges[i], p=local/span;
  const end=duration(edition);
  background(c,s,mode==='hero'?Math.PI*2*t/end: t);
  c.save();c.globalAlpha=smooth(local/.30)*smooth((span-local)/.30);
  c.translate(0,(1-smooth(local/.56))*16);
  scenes[i](c,s,p*([4,4,5,6,5,4,4][i]));c.restore();
  if(i!==6){
    const top=mode==='reel'?-471:-282; c.globalAlpha=smooth(t/.30)*smooth((end-t)/.30);
    c.drawImage(mark,-s.w/2+47,top-10,20,20);
    type(c,'PDFTech',-s.w/2+74,top,15,white,720,'left'); c.globalAlpha=1;
  }
}
