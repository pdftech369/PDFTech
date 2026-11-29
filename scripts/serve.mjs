import { createServer } from 'node:http';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
const root=resolve('dist');
const redirects=new Map(readFileSync(resolve(root,'_redirects'),'utf8').trim().split('\n').map(rule=>rule.split(' ')));
const port=Number(process.env.PORT||8000);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.wasm':'application/wasm','.json':'application/json','.gz':'application/octet-stream','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({error:'R2 uploads require Cloudflare Wrangler. Run npm run dev:cloudflare after installing Wrangler.'}));return;}
 const redirect=redirects.get(url.pathname);
 if(redirect){res.writeHead(301,{Location:redirect+url.search}).end();return;}
 if(/^\/dist(?:\/index.html)?\/?$/.test(url.pathname)){res.writeHead(301,{Location:'/'+url.search}).end();return;}
 const alias=url.pathname.match(/^\/([a-z0-9-]+(?:\/[a-z0-9-]+)?)(?:\/index\.html|\/)$/);
 if(alias&&existsSync(resolve(root,alias[1],'index.html'))){res.writeHead(301,{Location:'/'+alias[1]+url.search}).end();return;}
 res.setHeader('Cross-Origin-Opener-Policy','same-origin');res.setHeader('Cross-Origin-Embedder-Policy','require-corp');res.setHeader('X-Content-Type-Options','nosniff');
 try{const path=resolve(root,'.'+decodeURIComponent(url.pathname));if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403).end();return;}const file=statSync(path).isDirectory()?resolve(path,'index.html'):path;res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.setHeader('Cache-Control','public, max-age=0, must-revalidate');if(req.method==='HEAD')res.end();else res.end(readFileSync(file));}catch{res.setHeader('Content-Type','text/html; charset=utf-8');res.writeHead(404);res.end(readFileSync(resolve(root,'404.html')));}
});
server.listen(port,'127.0.0.1',()=>console.log(`PDFTech: http://127.0.0.1:${server.address().port}`));
