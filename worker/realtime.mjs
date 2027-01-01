// Small read-only decoder for the subset of GTFS-realtime used by HSL.
// https://gtfs.org/documentation/realtime/proto/
const utf8 = new TextDecoder();
function* fields(data) {
  let i=0;
  function num(){
    let n=0,scale=1;
    for(let k=0;k<10 && i<data.length;k++){
      const byte=data[i++];
      n+=scale*(byte&127);
      if(byte<128)return n;
      scale*=128;
    }
    throw Error("Invalid varint");
  }
  while(i<data.length){
    const tag=num(),id=tag>>>3,type=tag&7;
    if(!id)throw Error("Invalid tag");
    if(type===0)yield [id,num()];
    else if(type===2){
      const length=num(),next=i+length;
      if(next>data.length)throw Error("Truncated field");
      yield [id,data.subarray(i,next)];i=next;
    }else if(type===1)i+=8;
    else if(type===5)i+=4;
    else throw Error("Unknown wire type");
  }
}
const record=data=>Object.fromEntries(fields(data));
const str=bytes=>bytes?utf8.decode(bytes):'';
function eventTime(bytes){
  if(!bytes)return null;
  const e=record(bytes);
  return Number.isSafeInteger(e[2])?e[2]:null;
}
export function decodeUpdates(data,lines,codes){
  const changes={};
  let stamp;
  for(const [field,value] of fields(data)){
    if(field===1){stamp=record(value)[3];continue}
    if(field!==2)continue;
    const entity=record(value);
    if(entity[2]||!entity[3])continue;
    const trip=record(entity[3]);
    if(!trip[1])continue;
    const d=record(trip[1]),r=str(d[5]),day=str(d[3]),time=str(d[2]),dir=d[6];
    if(!Object.hasOwn(lines,r)||!/^\d{8}$/.test(day)||!/^\d\d?:\d\d:\d\d$/.test(time)||![0,1].includes(dir))continue;
    const [h,m]=time.split(':').map(Number);
    const key=[day,r,dir,60*h+m].join('/');
    if([3,7].includes(d[4])){changes[key]=false;continue}
    if(d[4]||changes[key]===false)continue;
    const stops={};
    for(const [k,v] of fields(entity[3])){
      if(k!==2)continue;
      const call=record(v),id=str(call[4]);
      if(!Object.hasOwn(codes,id))continue;
      if(call[5]===1)stops[id]=false;
      else if(!call[5]){
        const a=eventTime(call[2]),b=eventTime(call[3]);
        if(a||b)stops[id]=[a,b];
      }
    }
    if(Object.keys(stops).length)changes[key]=stops;
  }
  if(!Number.isSafeInteger(stamp))throw Error('Missing feed timestamp');
  return {stamp,changes};
}
let cached;
export async function latest(lines,codes){
  const now=Date.now()/1000;
  if(cached && now-cached.at<20 && now-cached.body.stamp<120)return cached.body;
  const response=await fetch('https://realtime.hsl.fi/realtime/trip-updates/v2/hsl',{
    signal:AbortSignal.timeout(7500),redirect:"error"
  });
  if(!response.ok)throw Error("HSL unavailable");
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.length>8000000)throw Error("Unexpected GTFS size");
  const body=decodeUpdates(bytes,lines,codes);
  if(now-body.stamp>120||body.stamp>now+60)throw Error("Stale feed");
  cached={body,at:now};
  return body;
}
