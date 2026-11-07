import createModule from './engines/qpdf.js';
import { transformPdf } from './qpdf-core.js';
self.onmessage=async ({data:{data,flags}})=>{
 try{
  const bytes=await transformPdf(createModule,data,flags,()=>new URL('./engines/qpdf.wasm',import.meta.url).href);self.postMessage({bytes});
 }catch(e){self.postMessage({error:e.message||'The PDF engine could not process this file.'});}
};
