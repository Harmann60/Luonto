const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,existsSync}=require('node:fs');
const {trails,defaults,plan,findTrips,splitCost,clock}=require('./dist/planner.js');
test('The Aalto example loses one hike when a backup is required',()=>{
 const basic=findTrips(defaults),backup=findTrips({...defaults,backup:true});
 assert.equal(basic.length,8);
 assert.deepEqual(basic.filter(i=>!backup.some(j=>j.t===i.t)).map(i=>i.t.name),['Haukkalampi']);
 const first=basic[0];
 assert.equal(clock(first.back),'16:55');
 assert.equal(first.stopTime-first.arrive,2*35+120+30);
});
test('Check all departure slots, return deadlines and walking paces',()=>{
 for(let origin=0;origin<4;origin++)for(let start=420;start<=900;start+=30)
 for(let by=660;by<=1320;by+=30)for(let pace of [1,1.25,1.5])
 for(let backup of [true,false])for(let budget of [5,7,10]){
  const s={...defaults,origin,start,by,pace,backup,budget};
  const trips=findTrips(s);
  for(const t of trails){
   const r=plan(t,s);
   assert(r.stopTime+15<=r.bus);
   assert(r.bus-60<r.stopTime+15);
   assert.equal(r.bus%60,t.offset);
   assert.equal(r.back,r.bus+t.mins[origin]);
   assert.equal(r.later,r.back+60);
   assert.equal(trips.some(i=>i.t===t),r.cost<=budget && r.back+(backup?60:0)<=by);
  }
 }
});
test('Park, difficulty, duration and fare controls',()=>{
 assert.equal(findTrips({...defaults,park:1}).length,2);
 assert.deepEqual(findTrips({...defaults,grade:0}).map(p=>p.t.name),['Punarinnankierros']);
 assert.equal(findTrips({...defaults,sort:1})[0].t.name,'Päivättärenpolku');
 assert.equal(findTrips({...defaults,origin:1,budget:7}).length,0);
});
test('Groups always split two taxi rides exactly to the cent',()=>{
 assert.equal(splitCost(60,6).high,20);
 for(let i=1;i<=8;i++)for(let fare of [0.01,60,92.15,84.01,9999]){
  const s=splitCost(fare,i);
  assert.equal(Math.round(100*(s.extra*s.high+(i-s.extra)*s.low)),Math.round(200*fare));
 }
});
test('All illustrations and fonts are packaged',()=>{
 for(const t of trails)assert(existsSync(`dist/assets/${t.id}.jpg`));
 for(const [name] of readFileSync('CREDITS.md','utf8').matchAll(/[a-z]+\.jpg/g))assert(existsSync('dist/assets/'+name));
 for(const [,url] of readFileSync('dist/style.css','utf8').matchAll(/url\(([^)]+)\)/g))assert(existsSync('dist/'+url));
});
