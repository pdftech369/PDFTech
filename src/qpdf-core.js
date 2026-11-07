export async function transformPdf(createModule,data,flags,locateFile){
 const q=await createModule({locateFile,noInitialRun:true,print:()=>{},printErr:()=>{}});
 try{
  q.FS.writeFile('/input.pdf',data);
  let status;try{status=q.callMain(['/input.pdf',...flags,'/output.pdf']);}catch(e){if(e.status!==0&&e.status!==3)throw new Error('The PDF could not be processed. Check the password or try an undamaged file.');}
  if(status!==undefined&&status!==0&&status!==3)throw new Error('The PDF could not be processed. Check the password or input file.');
  const bytes=q.FS.readFile('/output.pdf');if(!bytes.length)throw new Error('The PDF engine returned an empty file.');return bytes.slice();
 }finally{for(const path of ['/input.pdf','/output.pdf'])try{q.FS.unlink(path);}catch{}}
}
