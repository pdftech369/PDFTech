import { degrees } from 'pdf-lib';

// Rectangles are fractions of the visible, rotated page, measured from its top left.
export function signatureRectangle(page,placement){
 const {x,y,width,height}=placement;
 if(![x,y,width,height].every(Number.isFinite)||x<0||y<0||width<=0||height<=0||x+width>1.000001||y+height>1.000001)throw new Error('A signature must fit inside its page.');
 const crop=page.getCropBox(),angle=((page.getRotation().angle%360)+360)%360;
 if(![0,90,180,270].includes(angle))throw new Error('This page rotation is not supported.');
 const vw=angle%180?crop.height:crop.width,vh=angle%180?crop.width:crop.height;
 const left=x*vw,bottom=(1-y-height)*vh,w=width*vw,h=height*vh;
 const anchor=angle===90?{x:crop.x+crop.width-bottom,y:crop.y+left}:angle===180?{x:crop.x+crop.width-left,y:crop.y+crop.height-bottom}:angle===270?{x:crop.x+bottom,y:crop.y+crop.height-left}:{x:crop.x+left,y:crop.y+bottom};
 return{...anchor,width:w,height:h,rotate:degrees(angle)};
}
export async function applySignatures(pdf,placements){
 if(!Array.isArray(placements)||!placements.length||placements.length>100)throw new Error('Place between 1 and 100 signatures on the PDF.');
 const images=new Map();
 for(const placement of placements){
  if(!Number.isInteger(placement.page)||placement.page<1||placement.page>pdf.getPageCount())throw new Error('Choose a valid page for every signature.');
  if(typeof placement.signature!=='string'||!placement.signature.startsWith('data:image/png;base64,')||placement.signature.length>2000000)throw new Error('Use a local PNG signature smaller than 1.5 MB.');
  if(!images.has(placement.signature))images.set(placement.signature,await pdf.embedPng(placement.signature));
  const page=pdf.getPage(placement.page-1);page.drawImage(images.get(placement.signature),signatureRectangle(page,placement));
 }
}
