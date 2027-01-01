"use strict";
const $=id=>document.getElementById(id);
let lang=0, scene=0, timer, state={...defaults}, draft={...state}, current=null, backTo='', previousFocus;
const read=(k,def)=>{try{return JSON.parse(localStorage.getItem('lt-v1-'+k))??def}catch{return def}};
const write=(k,val)=>{try{localStorage.setItem('lt-v1-'+k,JSON.stringify(val));return true}catch{return false}};
lang=Number(read('lang',0))||0;
const saved=read('trips',{}), plans=read('rides',[]);
const L=(en,fi,sv)=>[en,fi,sv][lang]??en;
const eur=n=>new Intl.NumberFormat(['en-IE','fi-FI','sv-FI'][lang],{style:'currency',currency:'EUR',minimumFractionDigits:n%1?2:0,maximumFractionDigits:2}).format(n);
const km=n=>String(n).replace('.',lang?',':'.')+' km';
const dur=m=>[m>=60?Math.floor(m/60)+' '+L('h','t','h'):'',m%60?m%60+' min':''].filter(Boolean).join(' ');
const gradeNames=()=>[L('Easy','Helppo','Lätt'),L('Moderate','Keskivaativa','Medelsvår'),L('Demanding','Vaativa','Krävande')];
const area=i=>parks[i]+' '+L('National Park','kansallispuisto','nationalpark');
const rideName=()=>L('Shared rides','Kimppakyydit','Samåkning');
const saveName=()=>L('Saved','Tallennetut','Sparat');
const guideName=()=>L('How it works','Näin se toimii','Så fungerar det');
const sample=()=>L('Summer preview · Sample times and estimated fares','Kesäesimerkki · Arvioidut aikataulut ja hinnat','Sommarvy · Exempeltider och uppskattade priser');
const svgPaths={
 bookmark:'<path d="M6 4a1 1 0 011-1h10a1 1 0 011 1v17l-6-4-6 4z"/>',
 globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/>',
 pin:'<path d="M20 10c0 5.6-8 12-8 12s-8-6.4-8-12a8 8 0 1116 0Z"/><circle cx="12" cy="10" r="2.75"/>',
 down:'<path d="m6 9 6 6 6-6"/>',prev:'<path d="m14.5 6-6 6 6 6"/>',next:'<path d="m9.5 6 6 6-6 6"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.7 2.2"/>',
 sunset:'<path d="M3 17h18m-14 4h10M6 17a6 6 0 0112 0M12 3v5m-2-2 2 2 2-2M3 9l1.8 1.8M21 9l-1.8 1.8"/>',
 wallet:'<path d="M20 9V7H5a2 2 0 01-.5-3.9L17 2.5V7M3 5v14a2 2 0 002 2h15v-4"/><path d="M21 11h-5a3 3 0 000 6h5z"/><circle fill="currentColor" stroke="none" cx="16.5" cy="14" r="1"/>',
 route:'<circle cx="6" cy="6" r="2.6"/><circle cx="18" cy="18" r="2.6"/><path d="M8.6 6H17a3 3 0 010 6H7a3 3 0 000 6h8.4"/>',
 hill:'<path d="m2 19 8-14 4 7 3-5 6 12H2Zm12-7 4 7M7 11h6"/>',
 bus:'<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 13h16M7 19v2m10-2v2M4 7h16m-12 9h.1m7.9 0h.1"/>',
 sliders:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V4a1 1 0 00-1-1H4a1 1 0 00-1 1v11a1 1 0 001 1h1"/>',
 people:'<circle cx="9" cy="8" r="3.6"/><path d="M2 20v-2a5 5 0 015-4h4a5 5 0 015 4v2M16 4a4 4 0 010 8m2 2q4 1 4 6"/>',
 check:'<path d="m4 12 5 5 11-11"/>',trash:'<path d="M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7"/>'
};
const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${svgPaths[id]}</svg>`;
const logo=`<svg viewBox="0 0 44 42" aria-hidden="true" fill="currentColor"><path d="M22 0 10 16h6L5 29q8-5 17-3t17 0L28 16h6z"/><path d="M2 33q9-6 20-3t20-2v4q-9 5-20 2T2 37zM8 39q5-4 15-2t14 0q-4 6-16 4T8 39"/></svg>Luonto`;
document.querySelectorAll('.brand').forEach(b=>b.innerHTML=logo);
function button(action,label,cls='',aria=''){
 return `<button type="button" class="${cls}" data-action="${action}"${aria?` aria-label="${aria}"`:''}>${label}</button>`;
}
const link=(href,title)=>`<a href="${href}" rel="noreferrer" target="_blank">${title}</a>`;
const seq=(from,n,step=1)=>Array.from({length:n},(_,i)=>from+step*i);
const options=(values,sel,label=x=>x)=>values.map(x=>`<option value="${x}" ${x===sel?'selected':''}>${label(x)}</option>`).join('');
const byId=id=>trails.find(t=>t.id===id);
const listNav=()=>button('explore',L('Explore','Tutustu','Utforska'))+button('rides',rideName())+button('guide',guideName());
function utilities(){
 const n=Object.keys(saved).length+plans.length;
 $('utilities').innerHTML=button('saved',icon('bookmark')+`<span>${saveName()}${n?' ('+n+')':''}</span>`,'saved',saveName()+' '+n)+`<div class="sep"></div>
 <label class="language">${icon('globe')}${['EN','FI','SV'][lang]}${icon('down')}
 <select id="lang" aria-label="${L('Language','Kieli','Språk')}">${options([0,1,2],lang,x=>['English','Suomi','Svenska'][x])}</select></label>`+button('menu',icon('menu'),'menu',L('Menu','Valikko','Meny'));
}
function gallery(){
 document.querySelectorAll('.scenes img').forEach((node,i)=>node.classList.toggle('onscreen',i===scene));
 $('gallery').innerHTML=`<span class="loc" aria-live="polite">${icon('pin')}${area(scene)}</span>`+button('prev',icon('prev'),'round',L('Previous photo','Edellinen kuva','Föregående bild'))+button('next',icon('next'),'round',L('Next photo','Seuraava kuva','Nästa bild'));
}
function renderPage(){
 document.documentElement.lang=['en','fi','sv'][lang];
 $('navigation').innerHTML=listNav();
 utilities();gallery();
 $('headline').innerHTML=L('Finland, <em>on foot.</em>','Suomi <em>jalan.</em>','Finland <em>till fots.</em>');
 $('subtitle').textContent=L('Find a car-free hike that fits your day and your budget.','Löydä aikatauluusi ja budjettiisi sopiva retki ilman autoa.','Hitta en vandring utan bil som passar din tid och budget.');
 renderForm();resultList();
 $('rideCall').innerHTML=`<div class="ridepic"><img loading="lazy" alt="" src="assets/ride.jpg"></div><div><h2>${L('Share the last 11 km.','Jaa viimeiset 11 km.','Dela de sista 11 km.')}</h2><p>${L('The bus gets you to Karvia. Split a ride to Salomaa with friends for a walk across the bog on the Kauhalammin kierros trail.','Bussi vie Karviaan. Jaa kyyti Salomaalle ystävien kanssa ja lähde Kauhalammin kierroksen pitkospuille.','Ta bussen till Karvia och dela skjuts med vänner till Salomaa. Där väntar spängerna på Kauhalammin kierros.')}</p>${button('rides',icon('people')+L('Plan a shared ride','Suunnittele kimppakyyti','Planera samåkning'),'primary')}</div>`;
 $('footer').innerHTML=button('guide',guideName())+button('credits',L('Sources & photography','Lähteet ja kuvat','Källor och bilder'))+button('top',L('Back to top','Takaisin alkuun','Till toppen'));
}
function renderForm(){
 const field=(key,label,img,choices,format)=>`<label class="field">${icon(img)}<span><small>${label}</small><b><span>${format(draft[key])}</span>${icon('down')}</b></span><select name="${key}" aria-label="${label}">${options(choices,draft[key],format)}</select></label>`;
 $('planner').innerHTML=field('origin',L('Starting from','Lähtöpaikka','Startplats'),'pin',[0,1,2,3],i=>origins[i][lang])+
 field('start',L('Leave at','Lähtöaika','Avresa'),'clock',seq(420,17,30),clock)+
 field('by',L('Back by','Takaisin klo','Tillbaka senast'),'sunset',seq(660,23,30),clock)+
 field('budget',L('Budget','Budjetti','Budget'),'wallet',[5,7,10,15,20,25,40,50,100],eur)+
 `<button class="primary" type="submit">${icon('search')}${L('Find trails','Hae reitit','Sök leder')}</button>`;
}
function bookmark(t){
 const on=!!saved[t.id];
 return `<button type="button" class="bookmark ${on?'on':''}" data-action="save:${t.id}" aria-pressed="${on}" aria-label="${on?L('Remove','Poista','Ta bort'):L('Save','Tallenna','Spara')} ${t.name}">${icon('bookmark')}</button>`;
}
const stats=t=>`<span class="stats"><span>${icon('route')}${km(t.km)}</span><span>${icon('clock')}${dur(plan(t,activeSettings()).duration)}</span><span>${icon('hill')}${gradeNames()[t.grade]}</span></span>`;
const place=t=>`<span class="place">${icon('pin')}${area(t.park)}</span>`;
const activeSettings=()=>current?.settings||state;
function resultList(){
 const matches=findTrips(state);
 const n=[state.grade!==-1,state.park!==-1,state.pace!==1,state.sort!==0].filter(Boolean).length;
 $('toolbar').innerHTML=`<div class="bar"><h2 id="resultTitle">${L('Trails for your day','Retket päivääsi','Leder för din dag')}</h2><div class="tools"><label class="toggle"><input id="backup" type="checkbox" role="switch" ${state.backup?'checked':''}>${L('Allow for a missed bus','Varaudu myöhästymiseen','Marginal för missad buss')}</label>${button('filters',icon('sliders')+L('Filters','Suodattimet','Filter')+(n?' ('+n+')':''),'chip')}</div></div>`;
 $('message').innerHTML=`${matches.length} ${L(matches.length===1?'trail':'trails',matches.length===1?'reitti':'reittiä',matches.length===1?'led':'leder')} · ${button('guide',L('Summer demo · Estimated prices and times','Kesädemo · Arvioidut hinnat ja ajat','Sommardemo · Uppskattade priser och tider'))}`;
 $('grid').innerHTML=matches.map(({t,back,cost})=>`<article class="trail" data-id="${t.id}"><button type="button" class="tile" data-action="detail:${t.id}"><span class="photo"><img src="assets/${t.id}.jpg" alt=""></span>${place(t)}<span class="name">${t.name}</span>${stats(t)}<span class="tripCost">${icon('bus')}${L('Back at','Paluu','Tillbaka')} ${clock(back)} <b>~${eur(cost)}</b></span></button>${bookmark(t)}</article>`).join('')||
 `<div class="empty"><h3>${L('No trail fits this plan','Sopivia reittejä ei löytynyt','Ingen led passar planen')}</h3><p>${state.budget<6.7?L('Try a transport budget of €7 or more.','Kokeile vähintään 7 € matkabudjettia.','Prova en resebudget på minst 7 €.'):L('Try an earlier start, a later return or fewer filters.','Kokeile aikaisempaa lähtöä, myöhempää paluuta tai vähemmän suodattimia.','Prova en tidigare start, en senare hemresa eller färre filter.')}</p>${button('reset',L('Reset trip','Palauta oletukset','Återställ resa'),'primary')}</div>`;
}
function showResults(){
 const top=$('planner').getBoundingClientRect().top+scrollY-24;
 window.scrollTo({top});
}
function toast(msg){
 clearTimeout(timer);$('toast').textContent=msg;$('toast').classList.add('show');
 timer=setTimeout(()=>$('toast').classList.remove('show'),2400);
}
function panel(html,cover='',extra=''){
 $('panelInner').innerHTML=`<div class="closebox">${button('close',icon('close'),'close',L('Close','Sulje','Stäng'))}</div>${cover?`<div class="cover"><img src="assets/${cover}.jpg" alt="">${extra}</div>`:''}<div class="inside">${html}</div>`;
 if(!$('panel').open){previousFocus=document.activeElement;$('panel').showModal()}
 $('panel').scrollTop=0;
 $('panel').querySelector('.close').focus({preventScroll:true});
}
const heading=s=>`<h2 id="panelHeading">${s}</h2>`;
const choice=(id,label,vs,selected,format)=>`<label class="selector"><span>${label}</span><div class="smallChoice"><span>${format(selected)}</span>${icon('down')}<select id="${id}" aria-label="${label}">${options(vs,selected,format)}</select></div></label>`;
function filters(){
 const all=L('All','Kaikki','Alla');
 const sorts=[L('Recommended','Suositellut','Rekommenderade'),L('Shortest walk','Lyhin kävelyaika','Kortast gångtid'),L('Longest trail','Pisin reitti','Längst led'),L('Earliest return','Aikaisin paluu','Tidigast tillbaka'),L('Lowest fare','Edullisin matka','Lägsta pris')];
 panel(heading(L('Trail filters','Reittisuodattimet','Filtrera leder'))+choice('park',L('Park','Puisto','Park'),[-1,0,1],state.park,i=>i===-1?all:parks[i])+choice('grade',L('Trail difficulty','Vaativuus','Svårighet'),[-1,0,1,2],state.grade,i=>i<0?all:gradeNames()[i])+choice('pace',L('Walking time','Kävelyaika','Gångtid'),[1,1.25,1.5],state.pace,i=>i===1?L('Standard pace','Tavallinen vauhti','Normal takt'):'+'+Math.round(100*(i-1))+'%')+choice('sort',L('Sort by','Järjestys','Sortering'),[0,1,2,3,4],state.sort,i=>sorts[i])+`<div class="actions">${button('clear',L('Clear filters','Tyhjennä','Rensa'),'secondary')}${button('apply',L('Show trails','Näytä reitit','Visa leder'),'primary')}</div>`);
}

const photoCredits={"nuuksio":"https://kauppa.retkipaikka.fi/fi_FI/palvelut/nuuksion-kansallispuiston-palvelut","sipoonkorpi":"https://www.luontoon.fi/se/cuozahagat/sipoonkorven-kansallispuisto","kauhaneva":"https://www.luontoon.fi/en/articles/history-of-kauhaneva-pohjankangas-national-park","haukka":"https://www.komoot.com/smarttour/e1106367774/haukankierros-trail-nuuksio-national-park","kalkki":"https://www.havumetsavyohyke.com/blog/sipoonkorpi-kansallispuisto","maahinen":"https://www.visitfinland.com/en/product/1ff53ef6-0457-4532-902c-f8932701cdd2/best-of-nuuksio-in-one-hour/","punarinta":"https://www.hagerlund.net/en/hiking-trails-of-helsinki-region/punarinnankierros-nuuksio-route","solvalla":"https://www.hagerlund.net/en/hiking-trails-of-helsinki-region/maahisenkierros-nuuksio","paivatar":"https://www.luontoon.fi/fi/reitit/paivattarenpolku-espoo-109095","knuters":"https://www.luontoon.fi/fi/kohteet/sipoonkorven-kansallispuisto/palvelut/yrityksille-ja-ryhmille","salomaa":"https://www.visitfinland.com/en/product/d402ad09-98a5-400b-b2e0-c4421e1b50a8/kauhaneva-pohjankangas-national-park/","korppi":"https://www.oneman-onemap.com/en/2018/09/23/through-nuuksio-national-park-on-the-korpinkierros-trail/","haltia":"https://www.visitfinland.com/en/product/ea1c9fd7-23cf-441f-9c86-8f132ebe27c8/nuuksio-view-point-hike/","ride":"https://www.luontoon.fi/fi/reitit/kauhalammin-kierros-kauhajoki-36627"};
function describe(t,settings){
 const p=plan(t,settings),origin=origins[settings.origin][lang];
 const row=(time,name,note)=>[clock(time),name,note];
 const road=`${t.via} · ${L('Bus','Bussi','Buss')} ${t.line}`;
 const minToWalk=dur(p.connector);
 const path=[
 row(settings.start,origin,road),
 row(p.arrive,t.stop,`${minToWalk} ${L('on foot to the trail','kävelyä polulle','till fots till leden')}`),
 row(p.begin,t.name,`${km(t.km)} · ${dur(p.duration)} + ${L('30 min break','30 min tauko','30 min paus')}`),
 row(p.finish,L('Finish the hike','Vaellus päättyy','Vandringen slutar'),`${minToWalk} ${L('back to the stop','takaisin pysäkille','till hållplatsen')}`),
 row(p.bus,`${t.stop} · ${t.line}`,`${L('At the stop by','Pysäkillä klo','Vid hållplatsen kl.')} ${clock(p.stopTime)} · ${dur(p.bus-p.stopTime)} ${L('to spare','pelivaraa','marginal')}`),
 row(p.back,origin,`${dur(settings.by-p.back)} ${L('before your deadline','ennen takarajaa','före din sluttid')}`)];
 const later=L('Next bus','Seuraava bussi','Nästa buss')+' '+clock(p.bus+60)+' · '+L('back at','paluu','tillbaka')+' '+clock(p.later);
 const status=p.later<=settings.by?L('A second bus fits your day.','Myös seuraava bussi sopii.','Du hinner även med nästa buss.'):L('The next bus would be too late.','Seuraava bussi olisi liian myöhäinen.','Nästa buss kommer för sent.');
 const fare=L('Estimated return fare','Arvioitu meno-paluuhinta','Uppskattat pris tur och retur')+' '+eur(p.cost);
 const advice=L('Check HSL departures and trail conditions before you leave.','Tarkista HSL:n aikataulut ja reitin kunto ennen lähtöä.','Kontrollera HSL:s avgångar och ledens skick före avfärd.');
 return {p,path,later,status,fare,advice};
}
function detail(t,settings,from=''){
 current={t,settings:{...settings}};
 backTo=from;
 const {p,path,later,status,fare,advice}=describe(t,settings);
 panel(`${place(t)}${heading(t.name)}${stats(t)}<p>${t.desc[lang]}</p>
 <div class="notice"><b>${sample()}</b>${fare} · ${L('per person','henkilöltä','per person')}</div>
 <ol class="timeline">${path.map(([time,n,desc])=>`<li><time>${time}</time><div>${n}<small>${desc}</small></div></li>`).join('')}</ol>
 <div class="notice ${p.later>settings.by?'warn':''}"><b>${status}</b>${later}</div>
 <div class="subtle">${advice}</div>
 <div class="linkrow">${link(urls.transit,L('HSL journey planner','HSL Reittiopas','HSL Reseplaneraren'))}${link(urls[t.url],L('Trail guide','Reittiopas','Ledbeskrivning'))}${link(urls.access,L('Bus stops','Bussipysäkit','Hållplatser'))}</div>
 <div class="actions">${button('offline',L('Save offline','Tallenna tiedostoon','Spara offline'),'primary')}${button('ride:'+t.id,icon('people')+rideName(),'secondary')}</div>
 ${from?`<div class="actions">${button('saved',saveName(),'secondary')}</div>`:''}`,t.id,bookmark(t));
}
function download(){
 const {t,settings}=current;
 const {path,later,status,fare,advice}=describe(t,settings);
 const content=['Luonto  /  '+t.name,area(t.park),sample(),advice,'',t.desc[lang],fare,'',...path.map(parts=>parts.join('   ')),'',status,later,'',urls[t.url],urls.transit,urls.access].join(String.fromCharCode(10));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));a.download='Luonto-'+t.name+'.txt';
 $('panelInner').appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function save(id){
 const removing=!!saved[id];
 if(removing)delete saved[id];else saved[id]={...activeSettings()};
 const success=write('trips',saved);
 utilities();
 document.querySelectorAll('[data-action="save:'+id+'"]').forEach(b=>{
   const focus=document.activeElement===b;
   const parent=b.parentNode;
   b.outerHTML=bookmark(byId(id));
   if(focus)parent.querySelector('.bookmark').focus({preventScroll:true});
 });
 const text=success?(removing?L('Removed from saved trips','Poistettu tallennetuista','Borttagen'):L('Trip saved on this device','Retki tallennettu laitteelle','Resan sparad på enheten')):L('Only available until you close this page','Tallennus vain tälle sivulle','Sparad tills sidan stängs');
 if(!$('panel').open)toast(text);
 else {
  let feedback=$('feedback');
  if(!feedback){feedback=document.createElement('div');feedback.id='feedback';feedback.className='subtle';feedback.setAttribute('role','status');$('panelHeading').after(feedback)}
  feedback.textContent=text;
 }
}
function savedList(){
 current=null;
 const trips=Object.entries(saved).filter(([id])=>byId(id));
 const item=(img,title,sub,action,remove)=>`<div class="mini"><button data-action="${action}"><img src="assets/${img}.jpg" alt=""><span><b>${title}</b><span class="subtle">${sub}</span></span></button>${button(remove,icon('trash'),'',L('Remove','Poista','Ta bort')+' '+title)}</div>`;
 panel(heading(L('Saved trips','Tallennetut retket','Sparade resor'))+`<p>${L('Stored in this browser on this device.','Tallennettu tämän laitteen selaimeen.','Sparas i den här webbläsaren på den här enheten.')}</p>`+
 trips.map(([id,s])=>item(id,byId(id).name,origins[s.origin][lang]+' · '+clock(s.start)+' – '+clock(plan(byId(id),s).back),'stored:'+id,'delete:'+id)).join('')+
 (plans.length?`<h3 class="box">${rideName()}</h3>`:'')+plans.map((r,i)=>item(r.id,rideTitle(r.id),r.date+' · '+r.time+' · '+r.people+' '+L('people','henkilöä','personer'),'openRide:'+i,'drop:'+i)).join('')+
 (!plans.length&&!trips.length?`<div class="none">${icon('bookmark')}<p>${L('Use the bookmark on a trail to keep its itinerary here.','Tallenna retkisuunnitelma reitin kirjanmerkillä.','Tryck på bokmärket på en led för att spara resplanen här.')}</p>${button('explore',L('Browse trails','Selaa reittejä','Bläddra bland leder'),'primary')}</div>`:''));
}
function guide(){
 panel(heading(guideName())+`<div class="notice">${sample()}</div>
 <h3>${L('Work backwards from home','Aloita paluuajasta','Börja med hemresan')}</h3>
 <p>${L('Choose where and when to leave, a return deadline and a transport budget per person. Each plan includes the walk to and from the trail, a 30-minute break and at least 15 minutes at the return stop.','Valitse lähtöpaikka ja -aika, paluuaika ja matkakulut henkilöä kohden. Mukana ovat kävelyt pysäkiltä reitille ja takaisin, 30 minuutin tauko ja vähintään 15 minuuttia pysäkillä.','Välj startplats, avresa, senaste hemkomst och resebudget per person. Vi räknar med promenaderna till och från leden, en paus på 30 minuter och minst 15 minuter vid hållplatsen.')}</p>
 <h3>${L('Keep a second option','Varaa toinen vaihtoehto','Ha ett alternativ')}</h3>
 <p>${L('Turn on the missed-bus option to see only trips that still fit if you take a bus an hour later. Trail cards show the hike itself. Open a card for the full journey.','Varaa aikaa seuraavalle bussille. Tällöin näet vain retket, joilta ehdit kotiin myös tuntia myöhemmällä bussilla. Avaa reittikortti nähdäksesi koko matkan.','Välj marginal för en missad buss för att bara se resor där en timme senare buss också fungerar. Kortet visar själva leden. Öppna det för att se hela resan.')}</p>
 <h3>${L('Before travelling','Ennen lähtöä','Före resan')}</h3>
 <p>${L('This is a summer planning demo. Trails and stops are real. Departure times, connections, walking times and difficulty levels are estimates. Prices assume two adult HSL app tickets in two or three zones. Check dates, zones, weather and park notices separately.','Tämä on kesäretken suunnitteludemo. Reitit ja pysäkit ovat todellisia. Aikataulut, yhteydet, kävelyajat ja vaativuus ovat arvioita. Hinnat perustuvat kahteen HSL-sovelluksen aikuisten kahden tai kolmen vyöhykkeen lippuun. Tarkista ajankohdat, vyöhykkeet, sää ja puistojen tiedotteet.','Detta är en demo för sommarutflykter. Lederna och hållplatserna finns. Tider, förbindelser, gångtider och svårigheter är uppskattningar. Priset bygger på två vuxenbiljetter för två eller tre zoner i HSL-appen. Kontrollera datum, zoner, väder och parkmeddelanden.')}</p>
 <div class="linkrow">${link(urls.transit,'HSL')}${link(urls.fares,L('Fares','Lippujen hinnat','Biljettpriser'))}${link('https://www.luontoon.fi/en','Luontoon.fi')}</div>`);
}
function credits(){
 panel(heading(L('Sources & photography','Lähteet ja kuvat','Källor och bilder'))+
 `<p>${L('This independent preview uses regional photography. Check the original pages for current routes and access.','Itsenäinen esittely käyttää alueen kuvia. Tarkista ajantasaiset reitit alkuperäisiltä sivuilta.','Denna fristående förhandsvisning använder bilder från området. Kontrollera aktuella leder på originalsidorna.')}</p>
 <div class="linkrow">${[ ['access','HSL'],['fares','HSL 2027'],['gate','Haltia'],['loops','Nuuksio'],['sipoo','Sipoonkorpi'],['karvia','Karvia'],['salomaa','Kauhalammin kierros'],['taxi','Karvia.fi'] ].map(([k,n])=>link(urls[k],n)).join('')}</div>
 <details class="box"><summary>${L('Photo credits','Kuvalähteet','Bildkällor')}</summary>${Object.entries(photoCredits).map(([id,url])=>`<div class="linkrow">${link(url,(byId(id)?.name||({ride:'Karvia',salomaa:'Salomaa',nuuksio:'Nuuksio',kauhaneva:'Kauhaneva',sipoonkorpi:'Sipoonkorpi'})[id])+' · '+new URL(url).hostname.replace('www.',''))}</div>`).join('')}</details>
 <div class="linkrow">${link('assets/dm-sans-license.txt','DM Sans')}${link('assets/fraunces-license.txt','Fraunces')}</div>`);
}

const rideIds=['salomaa',...trails.map(t=>t.id)];
const rideTitle=id=>id==='salomaa'?'Karvia – Salomaa':({gate:'Espoon keskus – Haltia',ponds:'Espoon keskus – Haukkalampi',lime:'Tikkurila – Sotunki',land:'Itäkeskus – Knuters'})[byId(id).gateway];
const rideTrail=id=>id==='salomaa'?'Kauhalammin kierros':byId(id).name;
let editing=-1;
function openRide(id='salomaa',index=-1){
 editing=index;
 const now=new Date(), day=new Date(Math.max(now.getTime(),Date.UTC(now.getUTCFullYear(),5,1)));
 day.setUTCDate(day.getUTCDate()+((13-day.getUTCDay())%7));
 const v=plans[index]||{id,date:day.toISOString().slice(0,10),time:'10:00',returnAt:'15:30',people:4,price:60};
 const entry=(key,title,type,value,props='')=>`<label class="selector"><span>${title}</span><input class="editor" id="ride-${key}" type="${type}" value="${value}" required ${props}></label>`;
 panel(heading(rideName())+`<div class="subtle">${L('Plan a taxi with friends. Prices are examples until you enter a quote. No booking or public listing.','Suunnittele yhteinen taksimatka. Syötä oma hintatarjous esimerkkihinnan tilalle. Ei varausta tai julkaisua.','Planera en taxiresa med vänner. Ersätt exempelpriset med en offert. Ingen bokning eller publicering.')}</div>
 <form id="rideForm">${choice('ride-id',L('Trail','Reitti','Led'),rideIds,v.id,rideTrail)}
 <div id="ridePath"></div>
 ${entry('date',L('Trip date','Retkipäivä','Datum'),'date',v.date)}
 <div class="pair">${entry('time',L('Pickup','Nouto','Hämtning'),'time',v.time)}${entry('returnAt',L('Return pickup','Paluunouto','Returhämtning'),'time',v.returnAt)}</div>
 <div class="pair">${entry('price',L('One-way taxi (€)','Taksi yhteen suuntaan (€)','Taxi enkel resa (€)'),'number',v.price,'min="0.01" max="9999" step="0.01"')}${choice('ride-people',L('People, incl. you','Henkilöt, sinä mukana','Antal inkl. dig'),seq(1,8),v.people,i=>i)}</div>
 <div id="rideTotal" aria-live="polite"></div>
 <div class="actions"><button type="submit" class="primary">${icon('copy')}${L('Copy invitation','Kopioi kutsu','Kopiera inbjudan')}</button>${button('keepRide',L('Save plan','Tallenna','Spara plan'),'secondary')}</div>
 <div id="copyMessage" aria-live="polite" class="subtle"></div></form>`,v.id);
 rideTotal();
}
function rideFields(){
 const val=k=>$('ride-'+k).value;
 return {id:val('id'),date:val('date'),time:val('time'),returnAt:val('returnAt'),price:Number(val('price')),people:Number(val('people'))};
}
function rideTotal(){
 const r=rideFields(),karvia=r.id==='salomaa';
 $('copyMessage').textContent='';
 $('panelInner').querySelector('.cover img').src='assets/'+r.id+'.jpg';
 $('ridePath').innerHTML=`<div class="notice"><b>${rideTitle(r.id)}</b>${karvia?'11 km · '+link(urls.taxi,L('Local taxis','Paikalliset taksit','Lokala taxibilar'))+' · ':''}${link(karvia?urls.salomaa:urls[byId(r.id).url],L('Trail guide','Reittitiedot','Ledbeskrivning'))}</div>`;
 const err=r.returnAt&&r.time&&r.time>=r.returnAt?L('Choose a later return pickup.','Valitse myöhäisempi paluunouto.','Välj en senare returhämtning.'):'';
 $('ride-returnAt').setCustomValidity(err);
 if(err||!$('rideForm').checkValidity()){
  $('rideTotal').innerHTML=`<div class="notice warn">${err||L('Check the trip details.','Tarkista matkan tiedot.','Kontrollera uppgifterna.')}</div>`;
  return;
 }
 const {low,high,sum,extra}=splitCost(r.price,r.people);
 const fare=extra?eur(low)+' – '+eur(high):eur(high);
 $('rideTotal').innerHTML=`<div class="amount">${L('Round trip per person','Meno-paluu henkilöltä','Tur och retur per person')}<b>${fare}</b></div><div class="subtle">${L('Return total','Yhteensä','Totalt')} ${eur(sum)} · ${extra?extra+' × '+eur(high)+' + '+(r.people-extra)+' × '+eur(low):r.people+' × '+eur(high)}</div>`;
 return [L('Shared taxi idea','Kimppataksisuunnitelma','Förslag på delad taxi')+' · '+rideTrail(r.id),rideTitle(r.id),r.date+' · '+r.time+' / '+L('Return pickup','Paluunouto','Returhämtning')+' '+r.returnAt,r.people+' '+L('people','henkilöä','personer')+' · '+fare+' '+L('each, return','henkilöltä, meno-paluu','per person, tur och retur'),L('Estimate only. Ride not booked.','Hinta-arvio. Kyytiä ei ole varattu.','Uppskattat pris. Ingen resa bokad.'),karvia?urls.salomaa:urls[byId(r.id).url]].join(String.fromCharCode(10));
}
async function copyRide(){
 const content=rideTotal();
 if(!content){$('rideForm').reportValidity();return}
 const msg=$('copyMessage');
 try{await navigator.clipboard.writeText(content);msg.textContent=L('Copied. Send it to your group.','Kopioitu. Lähetä kutsu ryhmällesi.','Kopierat. Skicka till gruppen.')}
 catch{
  const edit=document.createElement('textarea');
  edit.readOnly=true;edit.rows=7;edit.className='editor invite';edit.value=content;
  edit.setAttribute('aria-label',L('Invitation','Kutsu','Inbjudan'));msg.appendChild(edit);edit.select();
 }
}
function runSearch(){
 const by=$('planner').elements.by;
 by.setCustomValidity(draft.by<=draft.start?L('Choose a return after departure.','Valitse lähtöä myöhempi paluuaika.','Välj en senare hemresa.'):'' );
 if(!$('planner').reportValidity())return;
 state={...draft};resultList();showResults();
}
function closePanel(){
 $('panel').close();
 current=null;
 if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
}
function doAction(buttonNode){
 const [act,key]=buttonNode.dataset.action.split(':');
 switch(act){
  case 'menu':panel(heading(L('Menu','Valikko','Meny'))+`<div id="menuList">${listNav()}${button('saved',saveName())}</div>`);break;
  case 'top':window.scrollTo({top:0});break;
  case 'explore':closePanel();showResults();break;
  case 'prev':case 'next':
   scene=(scene+(act==='prev'?2:1))%3;gallery();$('gallery').querySelector('[data-action="'+act+'"]').focus({preventScroll:true});break;
  case 'saved':savedList();break;
  case 'stored':detail(byId(key),saved[key],'saved');break;
  case 'save':save(key);break;
  case 'delete':delete saved[key];write('trips',saved);utilities();resultList();savedList();break;
  case 'guide':guide();break;
  case 'credits':credits();break;
  case 'filters':filters();break;
  case 'openRide':openRide(plans[key].id,Number(key));break;
  case 'rides':case 'ride':openRide(key);break;
  case 'drop':plans.splice(Number(key),1);write('rides',plans);utilities();savedList();break;
  case 'keepRide':{
    if(!rideTotal()){$('rideForm').reportValidity();break}
    if(editing===-1)plans.push(rideFields());else plans[editing]=rideFields();
    const ok=write('rides',plans);utilities();savedList();
    if(!ok)$('panelHeading').nextElementSibling.textContent=L('Available for this session only.','Vain tämän istunnon ajan.','Endast i den här sessionen.');
    break;
  }
  case 'detail':detail(byId(key),state);break;
  case 'offline':download();break;
  case 'reset':draft={...defaults};state={...defaults};renderForm();resultList();break;
  case 'clear':case 'apply':
   for(const id of ['park','grade','pace','sort'])draft[id]=act==='clear'?defaults[id]:Number($(id).value);
   closePanel();runSearch();break;
  case 'close':closePanel();break;
 }
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-action]');
 if(action)doAction(action);
 else if(e.target===$('panel')){const b=$('panel').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePanel()}
});
$('panel').addEventListener('close',()=>{if(!$('panel').open)current=null});
document.addEventListener('change',e=>{
 const target=e.target;
 if(target.id==='lang'){
   lang=Number(target.value);write('lang',lang);renderPage();return;
 }
 if(target.id==='backup'){
   draft.backup=target.checked;
   if(draft.by>draft.start)state={...draft};else state.backup=draft.backup;
   resultList();$('backup').focus({preventScroll:true});return;
 }
 if(target.tagName==='SELECT'){
  const label=target.previousElementSibling?.previousElementSibling;
  if(target.closest('#planner')){
   draft[target.name]=Number(target.value);
   $('planner').elements.by.setCustomValidity('');
   target.closest('label').querySelector('b span').textContent=target.selectedOptions[0].textContent;
   if(draft.by>draft.start){state={...draft};resultList()}
   else {$('message').textContent=L('Choose a later return.','Valitse myöhempi paluuaika.','Välj en senare hemresa.');$('grid').replaceChildren()}
  }else if(label)label.textContent=target.selectedOptions[0].textContent;
 }
 if(target.closest('#rideForm'))rideTotal();
});
document.addEventListener('input',e=>{if(e.target.closest('#rideForm'))rideTotal()});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='planner')runSearch();
 if(e.target.id==='rideForm')copyRide();
});
renderPage();
