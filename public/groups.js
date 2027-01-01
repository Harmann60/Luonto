// Groups use the signed-in Site identity. The private calculator never posts a ride on its own.
let rideDraft=null;
const safeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const mineLabel=()=>L('My groups','Omat ryhmät','Mina grupper');
const rideBack=()=>button('returnRide',L('Edit ride','Muokkaa kyytiä','Ändra resan'),'secondary');
const groupHelp=()=>L('Groups are visible to people with access to Luonto. Only members see meeting notes. Arrange the taxi separately.','Ryhmät näkyvät Luonton käyttäjille. Vain jäsenet näkevät viestit. Tilaa taksi erikseen.','Grupperna syns för dem som har tillgång till Luonto. Bara medlemmar ser meddelanden. Boka taxi separat.');
function groupError(code){
 return ({
  signin:L('Sign in to use groups.','Kirjaudu sisään käyttääksesi ryhmiä.','Logga in för att använda grupper.'),
  invalid:L('Choose a future pickup within 180 days and a group size of 2 to 8.','Valitse tuleva nouto 180 päivän sisällä ja 2–8 henkilöä.','Välj en framtida hämtning inom 180 dagar och 2–8 personer.'),
  unavailable:L('This group is full, closed or at its message limit. Refresh to check.','Ryhmä on täynnä, suljettu tai viestiraja on saavutettu. Päivitä näkymä.','Gruppen är full, stängd eller har nått meddelandegränsen. Uppdatera vyn.'),
  missing:L('Group no longer available.','Ryhmä ei ole enää saatavilla.','Gruppen är inte längre tillgänglig.'),
  duplicate:L('Check My groups for an existing ride or cancel an unused one.','Tarkista omat ryhmät tai peru tarpeeton kyyti.','Kolla Mina grupper eller avboka en oanvänd resa.')
 })[code]||L('Groups are unavailable. You can still save a private plan.','Ryhmät eivät ole käytettävissä. Voit silti tallentaa oman suunnitelmasi.','Grupper är inte tillgängliga. Du kan fortfarande spara en privat plan.');
}
async function ridesApi(query='',data){
 const r=await fetch('/api/rides'+query,{cache:'no-store',signal:AbortSignal.timeout(12000),...(data?{method:'POST',headers:{'Content-Type':'application/json','X-Luonto':'1'},body:JSON.stringify(data)}:{})});
 const result=await r.json();
 if(!r.ok)throw Error(result.error);
 return result;
}
function groupSummary(g){
 const fare=splitCost(g.cents/100,g.taken);
 const each=fare.extra?eur(fare.low)+' – '+eur(fare.high):eur(fare.high);
 return `<b>${g.pickup} / ${g.return_at} · ${fmtDay(g.day)}</b>
 <div>${rideTitle(g.trail)} · ${rideTrail(g.trail)}</div>
 <div class="subtle">${g.taken}/${g.capacity} ${L('seats taken','paikkaa varattu','platser tagna')} · ${eur(fare.sum)} ${L('return total','yhteensä','totalt')} · ${each} ${L('each now','nyt / hlö','per person nu')}</div>`;
}
function groupCard(g){
 const after=splitCost(g.cents/100,g.taken+1);
 return `<div class="groupCard">${groupSummary(g)}
 <div class="actions">${g.joined?button('group:'+g.id,L('Open group','Avaa ryhmä','Öppna grupp'),'secondary'):button('join:'+g.id,L('Join for about ','Liity, noin ','Gå med för ca ')+eur(after.high),'primary')}</div></div>`;
}
async function groupPage(title,query,paint,back){
 panel(heading(title)+`<div id="groupBody" aria-live="polite"><p>${L('Checking groups…','Haetaan ryhmiä…','Söker grupper…')}</p></div><div class="actions">${back}</div>`);
 const dest=$('groupBody');
 try{
   const result=await ridesApi(query);
   if(dest.isConnected)dest.innerHTML=paint(result);
 }catch(e){dest.textContent=groupError(e.message)}
}
function rideMatches(r){
 rideDraft=r;
 const query=new URLSearchParams({trail:r.id,day:r.date,time:r.time});
 groupPage(rideTitle(r.id),'?'+query,({groups})=>{
   const ready=r.people>=2&&r.date+' '+r.time>finClock.format(new Date()).slice(0,16)&&Date.parse(r.date)-Date.parse(finNow().day)<=180*86400000;
   return `<p>${fmtDay(r.date)} · ${L('Nearest pickup times first','Lähimmät noutoajat ensin','Närmaste hämtningstider först')}</p>${groups.map(groupCard).join('')||`<p>${L('No open groups for this route and date.','Tälle reitille ja päivälle ei ole avoimia ryhmiä.','Inga öppna grupper för rutten och dagen.')}</p>`}
   <div class="notice">${groupHelp()}</div>
   <div class="box"><h3>${L('Start a group','Perusta ryhmä','Starta en grupp')}</h3>${rideTrail(r.id)} · ${r.time} / ${r.returnAt} · ${r.people} ${L('seats','paikkaa','platser')}
   <p>${L('Check the return quote before posting.','Tarkista meno-paluuhinta ennen julkaisua.','Kontrollera priset tur och retur innan du publicerar.')} <b>${eur(splitCost(r.price,r.people).sum)}</b></p>
   ${ready?button('create',L('Post to Luonto','Julkaise ryhmä','Publicera grupp'),'primary'):groupError('invalid')}</div>`
 },rideBack()+button('mine',mineLabel(),'secondary'));
}
function myGroups(){
 groupPage(mineLabel(),'',({groups})=>groups.map(groupCard).join('')||`<p>${L('Your upcoming groups will appear here.','Tulevat ryhmäsi näkyvät täällä.','Dina kommande grupper visas här.')}</p>`,button('rides',rideName(),'secondary'));
}
function showGroup(id){
 groupPage(rideName(),'?group='+id,({group:g,notes})=>`<div class="notice">${groupSummary(g)}</div><p>${groupHelp()}</p>
 <div class="notes"><h3>${L('Meeting notes','Ryhmäviestit','Meddelanden')}</h3>
 ${notes.map(n=>`<div class="note"><b>${n.own?L('You','Sinä','Du'):n.author==='host'?L('Host','Järjestäjä','Värd'):L('Rider','Matkustaja','Resenär')+' '+safeText(n.author)} · ${finClock.format(new Date(n.sent)).slice(5,16)}</b><div>${safeText(n.body)}</div></div>`).join('')||`<p>${L('Agree on a meeting place here.','Sopikaa tapaamispaikka täällä.','Bestäm en mötesplats här.')}</p>`}</div>
 <form id="noteForm" data-group="${id}"><label class="selector"><span>${L('Message to the group · avoid personal details','Viesti ryhmälle · vältä henkilötietoja','Meddelande till gruppen · undvik personuppgifter')}</span><textarea class="editor" name="note" maxlength="280" required rows="2"></textarea></label>
 <div class="actions"><button type="submit" class="primary">${L('Send','Lähetä','Skicka')}</button>${button('group:'+id,L('Refresh','Päivitä','Uppdatera'),'secondary')}</div></form>
 <details class="box"><summary>${g.mine?L('Cancel group','Peru ryhmä','Ställ in gruppen'):L('Leave group','Poistu ryhmästä','Lämna gruppen')}</summary><p>${g.mine?L('This removes the group and all notes.','Ryhmä ja viestit poistetaan.','Gruppen och alla meddelanden raderas.'):L('Your seat and notes will be removed.','Paikkasi ja viestisi poistetaan.','Din plats och dina meddelanden tas bort.')}</p>
 ${button((g.mine?'cancel:':'leave:')+id,L('Confirm','Vahvista','Bekräfta'),'secondary')}</details>`,button('mine',mineLabel(),'secondary'));
 const dest=$('groupBody');
 const obs=new MutationObserver(()=>{const el=dest.querySelector('.notes');if(el)el.scrollTop=el.scrollHeight;obs.disconnect()});
 obs.observe(dest,{childList:true});
}
async function groupChange(action,id,btn){
 const dest=$('groupBody');
 if(!btn||btn.disabled||!dest)return;
 const data={action,id};
 if(action==='create'){
   const r=rideDraft;
   Object.assign(data,{day:r.date,trail:r.id,pickup:r.time,returnAt:r.returnAt,capacity:r.people,cents:Math.round(r.price*100)});
 }
 if(action==='say'){
   data.body=$('noteForm').elements.note.value.trim();
   if(!data.body)return;
 }
 btn.disabled=true;
 try{
   const result=await ridesApi('',data);
   if(!dest.isConnected||!$('panel').open)return;
   if(result.removed)myGroups();else showGroup(result.id);
 }catch(e){
   btn.disabled=false;
   dest.querySelector('.errorMsg')?.remove();
   const msg=document.createElement('p');msg.className='errorMsg notice warn';msg.textContent=groupError(e.message);
   btn.after(msg);msg.scrollIntoView({block:'nearest'});
 }
}
