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
 transit:'https://www.hsl.fi/en',
 gate:'https://haltia.com/en/hiking-in-nuuksio/haltia-gate/',
 haukka:'https://www.luontoon.fi/en/trails/haukankierros-trail-espoo-11605-en',
 loops:'https://haltia.com/en/hiking-in-nuuksio/trails/',
 sipoo:'https://www.luontoon.fi/fi/kohteet/sipoonkorven-kansallispuisto/aktiviteetit-ja-reitit/retkeily-ja-ulkoilu',
 knuters:'https://www.luontoon.fi/fi/reitit/knutersin-kierros-vantaa-191732',
 karvia:'https://www.luontoon.fi/en/destinations/kauhaneva-pohjankangas-national-park/directions/public-transport',
 salomaa:'https://www.luontoon.fi/en/trails/kauhalammin-kierros-trail-kauhajoki-36627-en',
 taxi:'https://karvia.fi/en/services/other-services/public-transport-and-taxi-services/'
};
// Only the stop names and route numbers describe published service. All times are illustrative.
const gateways = {
 gate:{park:0,via:'Espoon keskus',stop:'Haltia',line:'245A', access:10,mins:[75,65,25,95],offset:40},
 ponds:{park:0,via:'Espoon keskus',stop:'Haukkalammentie',line:'245A',access:35,mins:[80,70,30,100],offset:35},
 lime:{park:1,via:'Tikkurila',stop:'Kalkkiuunintie',line:'736',access:10,mins:[85,60,100,25],offset:25},
 land:{park:1,via:'Itäkeskus',stop:'Landbo',line:'831 / 831K',access:35,mins:[70,55,100,75],offset:15}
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
function plan(t,s){
 const transit=t.mins[s.origin], arrive=s.start+transit;
 const walk=m=>Math.ceil(m*s.pace/5)*5;
 const duration=walk(t.minutes),connector=walk(t.access);
 const begin=arrive+connector,finish=begin+duration+30;
 const stopTime=finish+connector;
 const bus=Math.ceil((stopTime+15-t.offset)/60)*60+t.offset;
 const back=bus+transit, later=back+60;
 const cost=s.origin===1||(t.gateway==='land'&&s.origin!==3)||(t.park===1&&s.origin!==3)||(t.park===0&&s.origin===3)?9.2:6.7;
 return {t,transit,arrive,duration,connector,begin,finish,stopTime,bus,back,later,cost,
          fits:(s.backup?later:back)<=s.by&&cost<=s.budget};
}
function findTrips(s){
 const matches=trails.filter(t=>(s.grade<0||s.grade===t.grade)&&(s.park<0||s.park===t.park))
  .map(t=>plan(t,s)).filter(p=>p.fits);
 const sorts=[null,(a,b)=>a.duration-b.duration,(a,b)=>b.t.km-a.t.km,(a,b)=>a.back-b.back,(a,b)=>a.cost-b.cost];
 return s.sort?matches.sort(sorts[s.sort]):matches;
}
function splitCost(total,people,oneWay=false){
 const cents=Math.round(100*total)*(oneWay?1:2);
 const low=Math.floor(cents/people), extra=cents%people;
 return {sum:cents/100,low:low/100,high:Math.ceil(cents/people)/100,extra};
}
if(typeof module!=='undefined')module.exports={plan,findTrips,trails,defaults,clock,splitCost};
