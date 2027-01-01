import fs from 'node:fs';
import {extname} from 'node:path';
import hsl from '../public/hsl.js';
const types={'.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff':'font/woff'};
const files={};
for(const name of fs.readdirSync('public',{recursive:true}).sort()){
  const path='public/'+name;
  if(fs.statSync(path).isDirectory())continue;
  const type=types[extname(path)];
  if(!type)throw Error('Unexpected file '+name);
  files['/'+name.replaceAll('\\','/')]=[type,fs.readFileSync(path,'base64')];
}
const src=name=>fs.readFileSync('worker/'+name+'.mjs','utf8');
const module=[src('realtime'),src('rides'),src('index')
  .replace('/*public*/{}',()=>JSON.stringify(files))
  .replace('/*transit*/{}',JSON.stringify({lines:hsl.lines,codes:hsl.codes}))].join('\n');
fs.mkdirSync('dist/server',{recursive:true});
fs.mkdirSync('dist/.openai',{recursive:true});
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.writeFileSync('dist/server/index.js',module);
console.log(Object.keys(files).length,'resources built');
