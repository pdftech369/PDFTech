import { WorkerBrowserConverter } from '@matbee/libreoffice-converter/browser';
export async function officeToPdf(item,progress){
 if(!globalThis.crossOriginIsolated)throw new Error('Office conversion needs HTTPS (or localhost) with Cross-Origin-Opener-Policy: same-origin and Cross-Origin-Embedder-Policy: require-corp. See the hosting instructions.');
 const root=new URL('./engines/office/',import.meta.url).href,urls=[];let converter;
 try{
  const manifestResponse=await fetch(root+'parts.json');if(!manifestResponse.ok)throw new Error('The Office engine manifest is missing. Rebuild the site.');const manifest=await manifestResponse.json();
  async function unpack(name,type){const parts=[];for(const part of manifest[name]||[]){if(!/^[\w.]+$/.test(part))throw new Error('Invalid Office engine part.');const response=await fetch(root+part);if(!response.ok)throw new Error('A local Office engine part is missing. Rebuild the site.');parts.push(await response.blob());}if(!parts.length)throw new Error('The Office engine is missing.');const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip')),blob=await new Response(stream).blob(),url=URL.createObjectURL(new Blob([blob],{type}));urls.push(url);return url;}
  progress(0,'Loading the local Office engine (large download)…');
  const wasm=await unpack('soffice.wasm','application/wasm'),data=await unpack('soffice.data','application/octet-stream');
  converter=new WorkerBrowserConverter({sofficeJs:root+'soffice.js',sofficeWasm:wasm,sofficeData:data,sofficeWorkerJs:root+'soffice.worker.js',browserWorkerJs:root+'browser.worker.global.js',verbose:false,onProgress:p=>progress(Math.min(.9,(p.percent||0)/100),p.message||'Converting locally…')});
  await converter.initialize();const result=await converter.convert(item.data,{outputFormat:'pdf'},item.file.name);if(!result.data?.length)throw new Error('No converted PDF was produced.');return new Uint8Array(result.data);
 }finally{
  // 2.7.2's destroy acknowledgement can remain pending; always terminate its owned worker.
  if(converter){const worker=converter.worker;let timer;try{await Promise.race([converter.destroy(),new Promise(r=>timer=setTimeout(r,1000))]);}finally{clearTimeout(timer);worker?.terminate();}}
  urls.forEach(url=>URL.revokeObjectURL(url));
 }
}
