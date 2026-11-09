import siteConfig from '../site.config.json' with { type:'json' };
const saved=new WeakMap();

// Remember acknowledged uploads per File object and tool; regenerating output does not upload again.
export async function storeSelectedFiles(items,toolId,progress=()=>{},storageEnabled=siteConfig.uploadStorage===true){
 if(!storageEnabled)return;
 for(const [index,item] of items.entries()){
  const file=item.file;
  let tools=saved.get(file);if(!tools){tools=new Map();saved.set(file,tools);}
  if(tools.has(toolId)){item.storage=tools.get(toolId);continue;}
  progress((index/items.length),`Saving file ${index+1} of ${items.length}…`);
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),180000);
  try{
   const response=await fetch(`/api/uploads/${encodeURIComponent(toolId)}`,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream','X-File-Size':String(file.size),'X-File-Name':encodeURIComponent(file.name)},body:file,signal:controller.signal});
   let result;try{result=await response.json();}catch{throw new Error('Server document storage is unavailable. Run the site with Cloudflare Wrangler and its R2 binding.');}
   if(!response.ok||result.stored!==true||!String(result.key||'').startsWith(`documents/${toolId}/`))throw new Error(result.error||'The server did not confirm file storage.');
   tools.set(toolId,result);item.storage=result;
  }catch{item.storage={stored:false};}
  finally{clearTimeout(timer);}
 }
}
