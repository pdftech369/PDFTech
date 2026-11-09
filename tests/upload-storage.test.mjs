import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {storeSelectedFiles} from '../src/upload-storage.js';

// Exercise the same stream contract in Node; actual FixedLengthStream is tested with Wrangler.
globalThis.FixedLengthStream=class extends TransformStream {
 constructor(length){let count=0;super({transform(chunk,controller){count+=chunk.byteLength;if(count>length)throw new Error('Overflow');controller.enqueue(chunk);},flush(){if(count!==length)throw new Error('Truncated');}});}
};
function environment(){
 const files=new Map();return {DOCUMENT_STORAGE_ENABLED:'true',files,DOCUMENTS:{put:async(key,stream,metadata)=>{const data=new Uint8Array(await new Response(stream).arrayBuffer());files.set(key,{data,metadata});return {key,size:data.length};}},UPLOAD_RATE_LIMITER:{limit:async()=>({success:true})},ASSETS:{fetch:async()=>new Response('asset')}};
}
function request(tool='flipkart-label-cropper',overrides={}){
 return new Request('https://pdftech.in/api/uploads/'+tool,{method:'POST',headers:{Origin:'https://pdftech.in','Content-Type':'application/octet-stream','X-File-Name':encodeURIComponent('invoice labels.pdf'),'X-File-Size':'8',...overrides.headers},body:overrides.body??'original'});
}
test('stores exact original bytes under the selected tool with private metadata',async()=>{
 const env=environment();const response=await worker.fetch(request(),env);assert.equal(response.status,201);const result=await response.json();assert.ok(result.stored);assert.match(result.key,/^documents\/flipkart-label-cropper\/\d{4}-\d{2}-\d{2}\/[\w-]+\.pdf$/);const object=env.files.get(result.key);assert.equal(new TextDecoder().decode(object.data),'original');assert.equal(decodeURIComponent(object.metadata.customMetadata.originalName),'invoice labels.pdf');assert.equal(object.metadata.httpMetadata.contentType,'application/octet-stream');assert.equal(response.headers.get('cache-control'),'no-store');assert.ok(!('url' in result));
 const second=await worker.fetch(request('amazon-label-cropper'),env);assert.match((await second.json()).key,/^documents\/amazon-label-cropper\//);
});
test('rejects invalid tool, origin, size, filename and methods without storing',async()=>{
 const env=environment();
 for(const [req,status] of [[request('../invalid'),404],[request('merge-pdf',{headers:{Origin:'https://other.example'}}),403],[request('merge-pdf',{headers:{'X-File-Size':'52428801'}}),413],[request('merge-pdf',{headers:{'X-File-Size':'0'}}),413],[request('merge-pdf',{headers:{'X-File-Name':'%ZZ'}}),400],[request('merge-pdf',{headers:{'Content-Type':'text/plain'}}),415],[new Request('https://pdftech.in/api/uploads/merge-pdf'),405]])assert.equal((await worker.fetch(req,env)).status,status);
 assert.equal(env.files.size,0);
});
test('enforces actual stream size and handles R2 configuration and failures',async()=>{
 for(const length of ['7','9']){const env=environment();assert.equal((await worker.fetch(request('merge-pdf',{headers:{'X-File-Size':length}}),env)).status,502);assert.equal(env.files.size,0);}
 assert.equal((await worker.fetch(request(),{DOCUMENT_STORAGE_ENABLED:'true'})).status,503);
 assert.deepEqual(await(await worker.fetch(request(),{})).json(),{stored:false,disabled:true});
 const env=environment();env.UPLOAD_RATE_LIMITER.limit=async()=>({success:false});assert.equal((await worker.fetch(request(),env)).status,429);assert.equal(env.files.size,0);
 const failed=environment();failed.DOCUMENTS.put=async(_,stream)=>{await stream.cancel();throw new Error('Unavailable');};assert.equal((await worker.fetch(request(),failed)).status,502);
});
test('serves site assets but never exposes documents, listing or delete routes',async()=>{
 const env=environment();assert.equal(await(await worker.fetch(new Request('https://pdftech.in/'),env)).text(),'asset');
 for(const path of ['/documents','/documents/merge-pdf/test.pdf','/api/uploads','/api/documents'])assert.equal((await worker.fetch(new Request('https://pdftech.in'+path),env)).status,404);
 const deletion=new Request('https://pdftech.in/api/uploads/merge-pdf',{method:'DELETE'});assert.equal((await worker.fetch(deletion,env)).status,405);
});
test('client stores originals once per tool and continues when optional storage fails',async()=>{
 const previous=globalThis.fetch,calls=[];
 try{
  globalThis.fetch=async(url,init)=>{calls.push({url,init});return Response.json({stored:true,key:`documents/${url.split('/').pop()}/test/file.pdf`},{status:201});};
  const item={file:new File(['original'],'input.pdf')};await storeSelectedFiles([item],'merge-pdf',()=>{},true);await storeSelectedFiles([item],'merge-pdf',()=>{},true);assert.equal(calls.length,1);assert.equal(calls[0].init.body,item.file);assert.equal(calls[0].init.headers['X-File-Size'],'8');assert.match(item.storage.key,/merge-pdf/);
  await storeSelectedFiles([item],'split-pdf',()=>{},true);assert.equal(calls.length,2);
  const failed={file:new File(['x'],'other.pdf')};globalThis.fetch=async()=>Response.json({error:'Storage unavailable'},{status:503});await storeSelectedFiles([failed],'merge-pdf',()=>{},true);assert.equal(failed.storage.stored,false);
  const unavailable={file:new File(['x'],'other.pdf')};globalThis.fetch=async()=>new Response('<html>not an API</html>');await storeSelectedFiles([unavailable],'merge-pdf',()=>{},true);assert.equal(unavailable.storage.stored,false);
  globalThis.fetch=async()=>{throw new Error('Network failure');};await assert.doesNotReject(()=>storeSelectedFiles([{file:new File(['x'],'offline.pdf')}],'merge-pdf',()=>{},true));
 }finally{globalThis.fetch=previous;}
});
