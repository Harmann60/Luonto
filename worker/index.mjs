// scripts/build.mjs embeds the public directory and the two server modules.
const FILES=/*public*/{};
const TRANSIT=/*transit*/{};
export default {
  async fetch(req,env){
    const url=new URL(req.url);
    const path=url.pathname==='/'?'/index.html':url.pathname;
    if(path==='/api/rides'){
      try{return await handleRides(req,env.DB)}catch(err){
        console.error('ride storage error',err.name);return problem('offline',503);
      }
    }
    if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405});
    if(path==='/api/updates'){
      try{return json(await latest(TRANSIT.lines,TRANSIT.codes))}
      catch{return problem('feed',503)}
    }
    if(!Object.hasOwn(FILES,path))return new Response('Not found',{status:404});
    const [type,data]=FILES[path];
    return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(data),x=>x.charCodeAt(0)),{headers:{
      'content-type':type,'x-content-type-options':'nosniff','referrer-policy':'no-referrer',
      'cache-control':path.startsWith('/assets/')?'private, max-age=86400':'private, no-cache',
      'content-security-policy':"default-src 'self'; script-src 'self'; style-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'"
    }});
  }
};
