import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleRides} from './worker/rides.mjs';
import {decodeUpdates} from './worker/realtime.mjs';
import {openDb} from './scripts/db.mjs';
const trip={action:'create',day:'2027-01-04',pickup:'10:15',returnAt:'15:30',capacity:2,cents:6500,trail:'korppi'};
function api(t) {
 const db=openDb();
 t.after(()=>db.close());
 return async (user,input='',headers={})=>{
   const write=typeof input==='object';
   const request=new Request('https://luonto.test/api/rides'+(write?'':input),{
     method:write?'POST':'GET',
     headers:{...(user?{'oai-authenticated-user-id':user}:{}),'x-luonto':'1','content-type':'application/json',...headers},
     body:write?JSON.stringify(input):undefined});
   const r=await handleRides(request,db,new Date('2027-01-01T13:45:00Z'));
   return {status:r.status,...await r.json()};
 };
}
test('Find compatible routes by day, ordered by proximity to pickup',async t=>{
 const call=api(t);
 const a=await call('a',trip),b=await call('b',{...trip,pickup:'11:00'});
 assert.equal(a.status,201);
 assert.equal((await call('a',trip)).status,409);
 await call('c',{...trip,trail:'kalkki'});
 await call('d',{...trip,day:'2027-01-05'});
 const matches=await call('viewer','?trail=haukka&day=2027-01-04&time=10:50');
 assert.deepEqual(matches.groups.map(g=>g.id),[b.id,a.id]);
 assert(!('host' in matches.groups[0]));
 assert.equal((await call('viewer')).groups.length,0);
});
test('One remaining seat, private messages, leaving and cancelling',async t=>{
 const call=api(t),{id}=await call('owner',trip);
 const url='?group='+id;
 assert.equal((await call('owner',{action:'join',id})).status,409);
 const users=['bob','mary'];
 const r=await Promise.all(users.map(u=>call(u,{action:'join',id})));
 assert.deepEqual(r.map(a=>a.status).sort(),[200,409]);
 const joined=users[r.findIndex(a=>a.status===200)];
 assert.equal((await call(joined,{action:'join',id})).status,409);
 assert.equal((await call('owner',url)).group.taken,2);
 assert.equal((await call('outsider',url)).status,404);
 assert.equal((await call('outsider',{action:'say',id,body:'hello'})).status,409);
 assert.equal((await call(joined,{action:'say',id,body:'At the bus stop'})).status,200);
 assert.equal((await call('owner',url)).notes[0].body,'At the bus stop');
 assert.equal((await call(joined,{action:'cancel',id})).status,404);
 assert.equal((await call(joined,{action:'leave',id})).status,200);
 assert.equal((await call(joined,url)).status,404);
 assert.equal((await call('owner',url)).notes.length,0);
 assert.equal((await call('someone',{action:'join',id})).status,200);
 assert.equal((await call('owner',{action:'cancel',id})).status,200);
 assert.equal((await call('someone',url)).status,404);
 assert.equal((await call('someone')).groups.length,0);
});
test('Reject anonymous, cross-site, expired, inconsistent and malformed posts',async t=>{
 const call=api(t);
 assert.equal((await call(null,trip)).status,401);
 assert.equal((await call('owner',trip,{origin:'https://other.test'})).status,403);
 for(const c of [{capacity:1},{capacity:20},{day:'2027-02-30'},{pickup:'23:59'},{cents:0},{trail:'unknown'},{day:'2027-01-01'},{day:'2028-04-01'}]){
   assert.equal((await call('owner',{...trip,...c})).status,400);
 }
});
test('GTFS-RT trip and direction keys, absolute predictions, skipped stops, cancellation',()=>{
 const v=x=>x<128?[x]:[(x&127)|128,...v(Math.floor(x/128))];
 const f=(id,x)=>{if(typeof x==='string')x=[...Buffer.from(x)];return Array.isArray(x)?[...v(id*8+2),...v(x.length),...x]:[...v(id*8),...v(x)]};
 const header=f(1,[...f(1,'2.0'),...f(3,1798820000)]);
 const entry=status=>f(2,[...f(1,'id'),...f(3,[
   ...f(1,[...f(2,'16:45:00'),...f(3,'20270101'),...f(4,status),...f(5,'2245'),...f(6,1)]),
   ...f(2,[...f(4,'2644231'),...f(3,f(2,1798820423))]),...f(2,[...f(4,'2644263'),...f(5,1)])
 ])]);
 const decode=status=>decodeUpdates(Uint8Array.from([...header,...entry(status)]),{'2245':'245'},{'2644231':'E6939','2644263':'E6955'}).changes['20270101/2245/1/1005'];
 assert.deepEqual(decode(0),{'2644231':[null,1798820423],'2644263':false});
 assert.equal(decode(3),false);
 assert.throws(()=>decodeUpdates(Uint8Array.from([10,128]),{},{}));
});
