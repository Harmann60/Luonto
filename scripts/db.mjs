// Minimal SQLite adapter for local development and tests. Hosted requests use D1.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function openDb(path=':memory:'){
  const db=new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS _migrations (tag TEXT PRIMARY KEY);');
  for(const {tag} of JSON.parse(readFileSync('drizzle/meta/_journal.json')).entries){
    if(db.prepare('SELECT tag FROM _migrations WHERE tag=?').get(tag))continue;
    db.exec('BEGIN;');
    db.exec(readFileSync('drizzle/'+tag+'.sql','utf8'));
    db.prepare('INSERT INTO _migrations VALUES(?)').run(tag);
    db.exec('COMMIT;');
  }
  return {
    prepare(query){
      const s=db.prepare(query);
      return {bind(...values){
        const params=Object.fromEntries(values.map((x,i)=>['?'+(i+1),x]));
        return {first:()=>s.get(params), all:()=>({results:s.all(params)}),run:()=>({meta:s.run(params)})};
      }};
    },
    batch(statements){
      db.exec('BEGIN;');
      try{const results=statements.map(s=>s.run());db.exec('COMMIT;');return results}
      catch(err){db.exec('ROLLBACK;');throw err}
    },
    close:()=>db.close()
  };
}
