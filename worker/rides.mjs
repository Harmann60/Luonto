// Identity comes from the hosting gateway. Neither IDs nor emails are returned.
const corridors={salomaa:'karvia',haukka:'ponds',punarinta:'ponds',korppi:'ponds',
  maahinen:'gate',haltia:'gate',solvalla:'gate',paivatar:'gate',kalkki:'lime',knuters:'land'};
const json=(value,status=200)=>Response.json(value,{status,headers:{'cache-control':'private, no-store'}});
const problem=(code,status=400)=>json({error:code},status);
const dayValid=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const timeValid=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const groupValid=s=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s);
const localStamp=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Helsinki',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
const isMember='(r.host=?1 OR EXISTS(SELECT 1 FROM passengers WHERE ride=r.id AND rider=?1))';
const columns='r.id,r.trail,r.day,r.pickup,r.return_at,r.cents,r.capacity, r.host=?1 AS mine,'+
  isMember+' AS joined, 1+(SELECT COUNT(*) FROM passengers WHERE ride=r.id) AS taken';
export async function handleRides(req,db,now=new Date()){
  const user=req.headers.get('oai-authenticated-user-id');
  if(!user)return problem('signin',401);
  if(!db)return problem('offline',503);
  const url=new URL(req.url),q=url.searchParams;
  const sql=(s,...params)=>db.prepare(s).bind(...params);
  const [today,time]=localStamp(now).split(' ');
  const upcoming='(r.day>?2 OR (r.day=?2 AND r.pickup>?3))';
  if(req.method==='GET'){
    if(q.has('group')){
      const id=q.get('group');
      if(!groupValid(id))return problem('invalid');
      const group=await sql('SELECT '+columns+' FROM rides r WHERE '+isMember+' AND r.id=?2 AND r.day>=?3',user,id,today).first();
      if(!group)return problem('missing',404);
      const notes=await sql("SELECT n.body,n.sent,n.sender=?1 AS own,COALESCE(p.alias,'host') AS author FROM notes n JOIN rides r ON n.ride=r.id LEFT JOIN passengers p ON p.rider=n.sender AND p.ride=n.ride WHERE "+isMember+" AND r.id=?2 AND (n.sender=r.host OR p.rider IS NOT NULL) ORDER BY n.id DESC LIMIT 40",user,id).all();
      return json({group,notes:notes.results.reverse()});
    }
    if(q.has('trail')){
      const trail=q.get('trail'),day=q.get('day'),at=q.get('time');
      if(!Object.hasOwn(corridors,trail)||!dayValid(day)||day<today||!timeValid(at))return problem('invalid');
      const rows=await sql('SELECT '+columns+' FROM rides r WHERE '+upcoming+
        ' AND r.day=?4 AND r.corridor=?5 AND (1+(SELECT COUNT(*) FROM passengers WHERE ride=r.id)<r.capacity OR '+isMember+
        ') ORDER BY abs(unixepoch(r.day||char(32)||r.pickup)-unixepoch(r.day||char(32)||?6)),r.pickup LIMIT 30',
        user,today,time,day,corridors[trail],at).all();
      return json({groups:rows.results});
    }
    const rows=await sql('SELECT '+columns+' FROM rides r WHERE '+isMember+' AND day>=?2 ORDER BY day,pickup LIMIT 60',user,today).all();
    return json({groups:rows.results});
  }
  if(req.method!=='POST')return problem('method',405);
  if((req.headers.has('origin')&&req.headers.get('origin')!==url.origin)||
      !req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('x-luonto')!=='1')return problem('forbidden',403);
  if(Number(req.headers.get('content-length'))>4096)return problem('invalid');
  let b;
  try{const raw=await req.text(); if(raw.length>4096)return problem('invalid'); b=JSON.parse(raw)}catch{return problem('invalid')}
  if(!b||typeof b!=='object')return problem('invalid');
  const {action,id}=b;
  if(action==='create'){
    const {day,pickup,returnAt,capacity,cents,trail}=b;
    if(!Object.hasOwn(corridors,trail)||typeof trail!=='string'||!dayValid(day)||!timeValid(pickup)||!timeValid(returnAt)||
       pickup>=returnAt||day<today||(day===today&&pickup<=time)||Date.parse(day)-Date.parse(today)>180*86400000||
       !Number.isInteger(capacity)||capacity<2||capacity>8||!Number.isInteger(cents)||cents<1||cents>999900)return problem('invalid');
    const ride=crypto.randomUUID();
    const [,insert]=await db.batch([
      sql('DELETE FROM rides WHERE day < ?1',today),
      sql('INSERT OR IGNORE INTO rides(id,host,trail,corridor,day,pickup,return_at,cents,capacity) '+
        'SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9 WHERE (SELECT COUNT(*) FROM rides WHERE host=?2)<20',
        ride,user,trail,corridors[trail],day,pickup,returnAt,cents,capacity)
    ]);
    return insert.meta.changes?json({id:ride},201):problem('duplicate',409);
  }
  if(!groupValid(id))return problem('invalid');
  if(action==='join'){
    // The capacity test and insert are a single SQLite write, even for simultaneous requests.
    const result=await sql('INSERT OR IGNORE INTO passengers(ride,rider,alias) SELECT r.id,?1,?5 FROM rides r WHERE '+
      upcoming+' AND r.id=?4 AND r.host<>?1 AND (SELECT COUNT(*) FROM passengers WHERE ride=r.id)<r.capacity-1',
      user,today,time,id,crypto.randomUUID().slice(0,5)).run();
    return result.meta.changes?json({id}):problem('unavailable',409);
  }
  if(action==='leave'){
    const [result]=await db.batch([sql('DELETE FROM passengers WHERE ride=?1 AND rider=?2',id,user),
      sql('DELETE FROM notes WHERE ride=?1 AND sender=?2 AND EXISTS(SELECT 1 FROM rides WHERE id=?1 AND host<>?2)',id,user)]);
    return result.meta.changes?json({removed:true}):problem('missing',404);
  }
  if(action==='cancel'){
    const result=await sql('DELETE FROM rides WHERE id=?1 AND host=?2',id,user).run();
    return result.meta.changes?json({removed:true}):problem('missing',404);
  }
  if(action==='say'){
    const body=typeof b.body==='string'?b.body.trim():'';
    if(!body||body.length>280)return problem('invalid');
    const r=await sql('INSERT INTO notes(ride,sender,body,sent) SELECT r.id,?1,?4,?5 FROM rides r WHERE '+isMember+
      ' AND r.id=?2 AND r.day>=?3 AND (SELECT count(*) FROM notes WHERE ride=r.id AND sender=?1)<50',
      user,id,today,body,now.getTime()).run();
    return r.meta.changes?json({id}):problem('unavailable',409);
  }
  return problem('invalid');
}
