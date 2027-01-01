const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync,existsSync}=require('node:fs');
const {trails,defaults,plan,findTrips,splitCost,updateFeed,departures,finNow,schedule}=require('./public/planner.js');
const before={day:schedule.first,mins:0};
const day=new Date(Date.parse(schedule.first)+2*86400000).toISOString().slice(0,10);
const example={...defaults,date:day};
test('Real transfers and missed buses across all four origins and nine trails',()=>{
 const intervals=new Set(),routes=new Set();
 for(let origin=0;origin<4;origin++)for(let start=420;start<=900;start+=30)
 for(let by=660;by<=1320;by+=30)for(let pace of [1,1.25,1.5])
 for(let backup of [true,false])for(let budget of [5,7,10]){
  const s={...example,origin,start,by,pace,backup,budget};
  for(const p of findTrips(s,before)){
   routes.add(origin+p.t.id);
   assert(p.out[0].dep>=start);
   assert(p.arrive+2*p.connector+p.duration+30===p.stopTime);
   assert(p.stopTime+15<=p.bus);
   assert(p.back<=by&&p.cost<=budget);
   if(backup)assert(p.spare&&p.later<=by);
   if(p.spare){
     assert(p.spare[0].dep>p.bus);
     intervals.add(p.spare[0].dep-p.bus);
   }
   for(const journey of [p.out,p.home,p.spare||[]]){
     for(let i=1;i<journey.length;i++){
       assert(journey[i].dep>=journey[i-1].arr+10);
       assert.equal(journey[i].from,journey[i-1].to);
     }
   }
  }
 }
 assert.equal(routes.size,36);
 assert([...intervals].some(i=>i!==60));
});
test('Never use an invented service day or a departure in the past',()=>{
 assert.deepEqual(findTrips({...example,date:'2099-01-01'},before),[]);
 assert.deepEqual(findTrips(example,{day,mins:1300}),[]);
 assert.deepEqual(findTrips({...example,date:'2021-01-01'},before),[]);
 assert.deepEqual(finNow(new Date('2027-01-01T22:01:00Z')),{day:'2027-01-02',mins:1});
 assert.deepEqual(finNow(new Date('2027-06-01T21:01:00Z')),{day:'2027-06-02',mins:1});
});
test('Day-specific service and fare, park, difficulty and duration filters',()=>{
 const trips=findTrips(example,before);
 assert(trips.length);
 assert(findTrips({...example,park:1},before).every(p=>p.t.park===1));
 assert(findTrips({...example,grade:0},before).every(p=>p.t.grade===0));
 assert.equal(findTrips({...example,sort:1},before)[0].t.name,'Päivättärenpolku');
 assert.equal(findTrips({...example,origin:1,budget:7},before).length,0);
 const counts=Array.from({length:7},(_,i)=>departures('ep',new Date(Date.parse(day)+i*86400000).toISOString().slice(0,10)).length);
 assert(new Set(counts).size>1);
});
test('A cancellation removes a journey, expired realtime never overrides scheduled data',()=>{
 const p=plan(trails[0],example,before);
 const changes={[p.home[0].key]:false};
 updateFeed({stamp:Date.now()/1000,changes});
 assert(!departures('pe',day).some(l=>l.key===p.home[0].key));
 updateFeed({stamp:Date.now()/1000-180,changes});
 assert(departures('pe',day).some(l=>l.key===p.home[0].key));
 updateFeed(null);
});
test('Groups always split two taxi rides exactly to the cent',()=>{
 assert.equal(splitCost(60,6).high,20);
 for(let i=1;i<=8;i++)for(let fare of [0.01,60,92.15,84.01,9999]){
  const s=splitCost(fare,i);
  assert.equal(Math.round(100*(s.extra*s.high+(i-s.extra)*s.low)),Math.round(200*fare));
 }
});
test('All illustrations and fonts are packaged',()=>{
 for(const t of trails)assert(existsSync(`public/assets/${t.id}.jpg`));
 for(const [name] of readFileSync('CREDITS.md','utf8').matchAll(/[a-z]+\.jpg/g))assert(existsSync('public/assets/'+name));
 for(const [,url] of readFileSync('public/style.css','utf8').matchAll(/url\(([^)]+)\)/g))assert(existsSync('public/'+url));
});
