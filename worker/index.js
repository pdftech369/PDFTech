import { neon } from '@neondatabase/serverless';
import { tools } from '../src/tools.js';
import siteConfig from '../site.config.json' with { type:'json' };

const toolIds=new Set(tools.map(tool=>tool.id));
const maxBytes=50*1024*1024;
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});

export default {
 async fetch(request,env){
  const url=new URL(request.url);
  // Stored documents are deliberately not served through the public site.
  if(url.pathname==='/documents'||url.pathname.startsWith('/documents/'))return json({error:'Not found.'},404);
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(request);
  if(url.pathname==='/api/health/database'&&env.PDFTECH_LOCAL_DB_CHECK==='true'){
   if(request.method!=='GET')return json({error:'Use GET to check the database.'},405,{Allow:'GET'});
   if(!env.DATABASE_URL)return json({error:'Database is not configured.'},503);
   try{
    const sql=neon(env.DATABASE_URL);
    const [result]=await sql`SELECT 1 AS ready`;
    if(result?.ready===1)return json({database:'ok'});
   }catch{
    return json({error:'Database unavailable.'},503);
   }
   return json({error:'Unexpected database response.'},503);
  }
  const usage=url.pathname.match(/^\/api\/tool-usage\/([a-z0-9-]+)$/);
  if(usage&&toolIds.has(usage[1])){
   if(request.method!=='POST')return json({error:'Use POST to record tool usage.'},405,{Allow:'POST'});
   if(request.headers.get('Origin')!==url.origin||request.headers.get('Sec-Fetch-Site')!=='same-origin')return json({error:'Tool usage must originate from this website.'},403);
   if(!env.DATABASE_URL)return json({error:'Tool usage storage is unavailable.'},503);
   try{
    const sql=neon(env.DATABASE_URL);
    await sql`INSERT INTO tool_usage (tool_id, ip_address, country, region)
      VALUES (${usage[1]}, ${request.headers.get('CF-Connecting-IP')}, ${request.cf?.country??null}, ${request.cf?.region??null})`;
    return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
   }catch{
    return json({error:'Tool usage could not be recorded.'},503);
   }
  }
  const match=url.pathname.match(/^\/api\/uploads\/([a-z0-9-]+)$/);
  if(!match||!toolIds.has(match[1]))return json({error:'Unknown upload tool.'},404);
  if(request.method!=='POST')return json({error:'Use POST to upload a file.'},405,{Allow:'POST'});
  if(request.headers.get('Origin')!==url.origin||['cross-site','same-site'].includes(request.headers.get('Sec-Fetch-Site')))return json({error:'Uploads must originate from this website.'},403);
  if((env.DOCUMENT_STORAGE_ENABLED??String(siteConfig.uploadStorage))!=='true')return json({stored:false,disabled:true});
  if(!env.DOCUMENTS||!env.UPLOAD_RATE_LIMITER)return json({error:'Document storage is not configured. Start the Cloudflare Worker with its R2 and rate-limit bindings.'},503);
  const size=Number(request.headers.get('X-File-Size'));
  if(!Number.isSafeInteger(size)||size<=0||size>maxBytes)return json({error:'Choose a nonempty file up to 50 MB.'},413);
  const length=request.headers.get('Content-Length');
  if(length!==null&&Number(length)!==size)return json({error:'The upload size does not match the file size.'},400);
  if(!request.body)return json({error:'The file body is missing.'},400);
  if(request.headers.get('Content-Type')!=='application/octet-stream')return json({error:'Send the original file as binary data.'},415);
  const encodedName=request.headers.get('X-File-Name')||'';
  let filename;
  try{filename=decodeURIComponent(encodedName).replace(/[\\/\u0000-\u001f\u007f]/g,'_').trim();}catch{return json({error:'The filename is invalid.'},400);}
  if(!filename||encodedName.length>1024)return json({error:'The filename is missing or too long.'},400);
  const {success}=await env.UPLOAD_RATE_LIMITER.limit({key:request.headers.get('CF-Connecting-IP')||'local-preview'});
  if(!success)return json({error:'Too many uploads. Wait a minute and try again.'},429,{'Retry-After':'60'});
  const tool=match[1],day=new Date().toISOString().slice(0,10),extension=filename.split('.').pop();
  const suffix=/^[a-z0-9]{1,10}$/i.test(extension)?extension.toLowerCase():'bin';
  const key=`documents/${tool}/${day}/${crypto.randomUUID()}.${suffix}`;
  try{
   // FixedLengthStream bounds the upload and rejects both truncated and oversized bodies.
   // R2 accepts this stream without buffering the entire document in Worker memory.
   const {readable,writable}=new FixedLengthStream(size);
   const piping=request.body.pipeTo(writable);
   await Promise.all([env.DOCUMENTS.put(key,readable,{httpMetadata:{contentType:'application/octet-stream'},customMetadata:{originalName:encodeURIComponent(filename),tool,uploadedAt:new Date().toISOString()}}),piping]);
   return json({stored:true,key},201);
  }catch{return json({error:'The file could not be stored. Check the connection and retry.'},502);}
 }
};
