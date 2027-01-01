import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {openDb} from './db.mjs';
import './build.mjs';
const src=readFileSync('dist/server/index.js','base64');
const worker=(await import('data:text/javascript;base64,'+src)).default;
const DB=openDb('.luonto.sqlite');
const option=flag=>process.argv.includes(flag)?process.argv[process.argv.indexOf(flag)+1]:undefined;
createServer(async(req,res)=>{
  try{
    const origin=req.headers.origin||'http://'+req.headers.host;
    const url=new URL(req.url,'http://'+req.headers.host);
    // Use a random local cookie as a stand-in for each signed-in browser in development.
    const cookie=req.headers.cookie?.match(/(?:^|; )luonto_dev=([\da-f-]{36})/);
    const user=cookie?.[1]||crypto.randomUUID();
    if(!cookie)res.setHeader('Set-Cookie','luonto_dev='+user+'; HttpOnly; Path=/; SameSite=Strict');
    const headers=new Headers(req.headers);
    headers.set('oai-authenticated-user-id',user);
    if(new URL(origin).host===url.host||new URL(origin).host===req.headers['x-forwarded-host'])headers.set('origin',url.origin);
    const body=['HEAD','GET'].includes(req.method)?{}:{body:req,duplex:'half'};
    const response=await worker.fetch(new Request(url,{method:req.method,headers,...body}),{DB});
    res.writeHead(response.status,Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch(e){console.error(e.message);res.writeHead(500);res.end()}
}).listen(Number(option('--port')||process.env.PORT||8080),option('--host')||'127.0.0.1');
