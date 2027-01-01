"use strict";
const origins = [
  ['Aalto University','Aalto-yliopisto','Aalto-universitetet'],
  ['Helsinki Central','Helsingin päärautatieasema','Helsingfors centralstation'],
  ['Espoo Centre','Espoon keskus','Esbo centrum'],
  ['Tikkurila','Tikkurila','Dickursby']
];
const parks = ['Nuuksio','Sipoonkorpi','Kauhaneva–Pohjankangas'];
const views = ['nuuksio','sipoonkorpi','kauhaneva'];
const urls = {
 access:'https://www.hsl.fi/en/travelling/outdoor-attractions-by-public-transport',
 fares:'https://www.hsl.fi/en/tickets-and-fares/single-tickets/single-ticket-prices-in-the-hsl-area',
 transit:'https://reittiopas.hsl.fi/',
 gate:'https://haltia.com/en/hiking-in-nuuksio/haltia-gate/',
 haukka:'https://www.luontoon.fi/en/trails/haukankierros-trail-espoo-11605-en',
 loops:'https://haltia.com/en/hiking-in-nuuksio/trails/',
 sipoo:'https://www.luontoon.fi/fi/kohteet/sipoonkorven-kansallispuisto/aktiviteetit-ja-reitit/retkeily-ja-ulkoilu',
 knuters:'https://www.luontoon.fi/fi/reitit/knutersin-kierros-vantaa-191732',
 karvia:'https://www.luontoon.fi/en/destinations/kauhaneva-pohjankangas-national-park/directions/public-transport',
 salomaa:'https://www.luontoon.fi/en/trails/kauhalammin-kierros-trail-kauhajoki-36627-en',
 taxi:'https://karvia.fi/en/services/other-services/public-transport-and-taxi-services/'
};
const gateways = {
 gate:{park:0,stop:'Haltia',access:10,paths:['aleg','heg','eg','theg']},
 ponds:{park:0,stop:'Haukkalammentie',access:35,paths:['alep','hep','ep','thep']},
 lime:{park:1,stop:'Kalkkiuunintie',access:10,paths:['ahtk','htk','ehtk','tk']},
 land:{park:1,stop:'Landbo',access:35,paths:['aib','hib','ehib','thib']}
};
const trails = [
 ['haukka','Haukankierros','ponds',3.9,120,2,'haukka',
 'Climb the rock steps through old forest for a view into the Myllypuro valley.',
 'Nouse vanhan metsän kallioportaita ihailemaan Myllypuron laaksoa.',
 'Följ trapporna genom gammelskogen till utsikten över Myllypurodalen.'],
 ['kalkki','Kalkinpolttajanpolku','lime',4.9,150,2,'sipoo',
 'A hilly woodland circuit past old lime kilns and up to the rocks at Högberget.',
 'Mäkinen metsäpolku kulkee vanhojen kalkkiuunien ohi Högbergetin kallioille.',
 'En kuperad skogsstig förbi gamla kalkugnar och upp på Högbergets klippor.'],
 ['maahinen','Maahisenkierros','gate',2.1,45,1,'gate',
 'Take the gravel loop from Solvalla to the lookout above Lake Pitkäjärvi. Expect some steep slopes.',
 'Kulje Solvallasta sorapolkua Pitkäjärven näköalatasanteelle. Reitillä on jyrkkiä mäkiä.',
 'Ta grusslingan från Solvalla till utsiktsplatsen över sjön Pitkäjärvi. Vissa backar är branta.'],
 ['haltia','Haukkalampi','gate',7,240,2,'gate',
 'Walk from Haltia to Haukkalampi and back along the same steep forest path. Allow two hours each way.',
 'Kulje Haltiasta Haukkalammelle ja takaisin samaa jyrkkää metsäpolkua. Varaa kaksi tuntia suuntaansa.',
 'Gå från Haltia till Haukkalampi och tillbaka längs samma branta skogsstig. Räkna med två timmar per riktning.'],
 ['punarinta','Punarinnankierros','ponds',2.4,60,0,'loops',
 'Watch for floating peat islands on Mustalampi on this short loop through the pines.',
 'Etsi Mustalammen kelluvat turvelautat lyhyellä kierroksella mäntyjen lomassa.',
 'Spana efter flytande torvöar på Mustalampi längs den korta slingan bland tallar.'],
 ['knuters','Knutersin kierros','land',4,120,1,'knuters',
 'Follow a rolling woodland loop. The walk from Landbo adds about two kilometres each way.',
 'Seuraa kumpuilevaa metsäpolkua. Landbosta on lisäksi noin kaksi kilometriä kävelyä suuntaansa.',
 'Följ skogsslingan över kullarna. Från Landbo tillkommer ungefär två kilometer till fots per riktning.'],
 ['solvalla','Solvalla','gate',6.7,150,1,'gate',
 'The green markers lead from gentle rocky woodland to steeper climbs on the southern loop.',
 'Vihreät merkit johdattavat kallioisesta metsästä etelälenkin jyrkempiin nousuihin.',
 'Följ de gröna markeringarna från bergig skog till brantare backar på den södra slingan.'],
 ['paivatar','Päivättärenpolku','gate',1.4,30,1,'gate',
 'Look for pink squares and pine cone symbols on this short nature trail near Haltia.',
 'Seuraa vaaleanpunaisia neliöitä ja käpymerkkejä Haltian lyhyellä luontopolulla.',
 'Leta efter rosa fyrkanter och kottar längs den korta naturstigen nära Haltia.'],
 ['korppi','Korpinkierros','ponds',7.2,240,1,'loops',
 'A longer loop past the ponds at Holma-Saarijärvi and Kolmoislammet. The plan uses the longer variant.',
 'Pidempi kierros kulkee Holma-Saarijärven ja Kolmoislampien kautta. Suunnitelma käyttää pisintä vaihtoehtoa.',
 'En längre slinga förbi Holma-Saarijärvi och Kolmoislammet. Planen utgår från den längre varianten.']
].map(([id,name,gateway,km,minutes,grade,url,...desc])=>({id,name,gateway,km,minutes,grade,url,desc,...gateways[gateway]}));
const defaults = {origin:0,start:600,by:1080,budget:25,backup:false,pace:1,grade:-1,park:-1,sort:0};
const clock=m=>[Math.floor(m/60),m%60].map(x=>String(x).padStart(2,'0')).join(':');
const schedule=typeof module!=='undefined'?require('./hsl.js'):HSL;
const finClock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Helsinki',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function finNow(date=new Date()){
 const [day,time]=finClock.format(date).split(' ');
 const [h,m,sec]=time.split(':').map(Number);
 return {day,mins:h*60+m+(sec>0?1:0)};
}
const plusDay=day=>new Date(Date.parse(day)+86400000).toISOString().slice(0,10);
const nowFin=finNow();
defaults.date=nowFin.mins>defaults.start?plusDay(nowFin.day):nowFin.day;
const station={a:'Aalto-yliopisto',h:'Helsinki',e:'Espoon asema',l:'Leppävaara',i:'Itäkeskus',t:'Tikkurila',k:'Kalkkiuunintie',p:'Haukkalammentie',g:'Haltia',b:'Landbo'};
const change={l:10,h:14,e:10,i:10,t:10};
const inRange=day=>day>=schedule.first&&day<=schedule.last;
const walking=(mins,s)=>Math.ceil(mins*s.pace/5)*5;
let feed=null,dayCache=new Map();
function updateFeed(data){
 feed=data;dayCache.clear();
}
function fresh(now=Date.now()){
 return !!feed&&now/1000-feed.stamp<=120&&now/1000-feed.stamp>=-60;
}
function departures(pair,date){
 const slot=(Date.parse(date)-Date.parse(schedule.first))/86400000;
 if(!Number.isInteger(slot)||!inRange(date))return [];
 const useLive=fresh();
 const cacheKey=date+pair+useLive;
 if(dayCache.has(cacheKey))return dayCache.get(cacheKey);
 const list=[];
 const prefix=date.replaceAll('-','')+'/';
 for(const [dep,arr,route,dir,first,from,to,service] of schedule.board[pair]){
   if(schedule.patterns[service][slot]!=='1')continue;
   const key=prefix+route+'/'+dir+'/'+first;
   const rt=useLive?feed.changes[key]:null;
   if(rt===false||rt?.[from]===false||rt?.[to]===false)continue;
   const dt=rt?.[from]?.[1],at=rt?.[to]?.[0];
   const predict=(time,up)=>{
    if(!time)return;
    const local=finClock.format(new Date(time*1000));
    if(!local.startsWith(date))return;
    const [h,m,s]=local.slice(11).split(':').map(Number);
    return h*60+m+Number(up&&s>0);
   };
   const d=predict(dt,false),a=predict(at,true);
   const leave=d??dep,reach=a??(arr+Math.max(0,leave-dep));
   if(reach<=leave)continue;
   list.push({dep:leave,arr:reach,liveDep:d!=null,liveArr:a!=null,
     line:schedule.lines[route],from:station[pair[0]],to:station[pair[1]],code:schedule.codes[from],key});
 }
 list.sort((a,b)=>a.dep-b.dep||a.arr-b.arr);
 if(dayCache.size>120)dayCache.clear();
 dayCache.set(cacheKey,list);
 return list;
}
// Each corridor has fixed transfer points. Take the earliest reachable arrival,
// then work back from the final bus to avoid unnecessary time at interchanges.
function connect(path,date,after,trim=false){
 const legs=[];
 for(let i=0;i<path.length-1;i++){
   const choices=departures(path.slice(i,i+2),date);
   const ready=i?legs[i-1].arr+change[path[i]]:after;
   let best;
   for(const bus of choices){
     if(bus.dep<ready)continue;
     if(best&&bus.dep>=best.arr)break;
     if(!best||bus.arr<best.arr)best=bus;
   }
   if(!best)return null;
   legs.push(best);
 }
 if(trim)for(let i=legs.length-2;i>=0;i--){
   const deadline=legs[i+1].dep-change[path[i+1]];
   const options=departures(path.slice(i,i+2),date);
   for(let j=options.length-1;j>=0;j--){
     const leg=options[j];
     if(leg.dep<legs[i].dep)break;
     if(leg.arr<=deadline){legs[i]=leg;break}
   }
 }
 return legs;
}
function plan(t,s,now=finNow()){
 const route=t.paths[s.origin], date=s.date;
 if(!inRange(date)||date<now.day)return null;
 const start=date===now.day?Math.max(now.mins,s.start):s.start;
 const out=connect(route,date,start,true);
 if(!out)return null;
 const arrive=out.at(-1).arr,duration=walking(t.minutes,s),connector=walking(t.access,s);
 const begin=arrive+connector,finish=begin+duration+30,stopTime=finish+connector;
 const reverse=route.split('').reverse().join('');
 const home=connect(reverse,date,stopTime+15);
 if(!home)return null;
 const bus=home[0].dep,back=home.at(-1).arr;
 const spare=connect(reverse,date,bus+1);
 const later=spare?.at(-1).arr??Infinity;
 const cost=route.includes('h')||route==='aib'?9.2:6.7;
 return {t,out,home,spare,arrive,duration,connector,begin,finish,stopTime,bus,back,later,cost,
   fits:(s.backup?later:back)<=s.by&&cost<=s.budget};
}
function findTrips(s,now=finNow()){
 const matches=trails.filter(t=>(s.grade<0||s.grade===t.grade)&&(s.park<0||s.park===t.park))
  .map(t=>plan(t,s,now)).filter(p=>p?.fits);
 const sorts=[null,(a,b)=>a.duration-b.duration,(a,b)=>b.t.km-a.t.km,(a,b)=>a.back-b.back,(a,b)=>a.cost-b.cost];
 return s.sort?matches.sort(sorts[s.sort]):matches;
}
function splitCost(total,people,oneWay=false){
 const cents=Math.round(100*total)*(oneWay?1:2);
 const low=Math.floor(cents/people), extra=cents%people;
 return {sum:cents/100,low:low/100,high:Math.ceil(cents/people)/100,extra};
}
if(typeof module!=='undefined')module.exports={plan,findTrips,trails,defaults,clock,splitCost,updateFeed,departures,finNow,schedule,change};
