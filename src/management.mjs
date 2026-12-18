import {randomUUID} from 'node:crypto'
import {hash,kinds} from './store.mjs'
export const version=row=>hash(JSON.stringify([row.id,row.body,row.ts,row.state,row.expires])).slice(0,24)
const item=row=>({...row,version:version(row),effective:row.state==='active'&&(!row.expires||row.expires>Date.now())})
function check(value,status){if(!value)throw Object.assign(Error(),{http:status})}
export async function readBody(req){
 check(/^application\/json(?:;|$)/i.test(req.headers['content-type']||''),415)
 let n=0;const parts=[]
 for await(const buf of req){n+=buf.length;check(n<=8192,413);parts.push(buf)}
 try{const body=JSON.parse(Buffer.concat(parts).toString());if(body&&typeof body==='object'&&!Array.isArray(body)&&!Object.hasOwn(body,'__proto__'))return body}catch{}
 check(false,400)
}
export function management({s,profiles,status,config,changed,recalls=()=>[]}){
 const {db}=s
 db.exec('CREATE TABLE IF NOT EXISTS revisions (old_id TEXT PRIMARY KEY,new_id TEXT,action TEXT,at INTEGER)')
 const byId=id=>db.prepare('SELECT * FROM notes WHERE id=?').get(id)
 return async function dispatch(path,req,send){
  const get=req.method==='GET',post=req.method==='POST'
  if(path==='/status'){check(get,405);return send(200,status())}
  if(path==='/profiles'){
   check(get,405);return send(200,{profiles:profiles.read(),preview:profiles.snapshot('',config().budget,false),budget:config().budget,unit:'utf8-bytes'})
  }
  if(path==='/catalog'){
   check(get,405);return send(200,profiles.catalog())
  }
  if(path==='/recalls'){
   check(get,405);const items=recalls()
   return send(200,{total:items.length,limit:50,items})
  }
  if(path==='/suggestions'){
   check(get,405);const u=new URL(req.url,'http://local').searchParams
   const state=u.get('state')||'pending',basis=u.get('basis'),limit=Number(u.get('limit')||50)
   check(['pending','superseded','accepted','dismissed','all'].includes(state)&&(!basis||['similar','sameTopic'].includes(basis))&&Number.isInteger(limit)&&limit>0&&limit<=100,400)
   const items=s.listSuggestions({state,basis,limit})
   return send(200,{total:items.length,limit,items})
  }
  if(path==='/notes'){
   check(get,405);const u=new URL(req.url,'http://local').searchParams
   const kind=u.get('kind'),state=u.get('state')||'active',q=(u.get('q')||'').trim(),offset=Number(u.get('offset')||0),limit=Number(u.get('limit')||30)
   check((!kind||kinds.includes(kind))&&['active','pending','disputed','revoked','expired','superseded','all'].includes(state)&&Number.isSafeInteger(offset)&&offset>=0&&Number.isInteger(limit)&&limit>0&&limit<=100&&q.length<=160,400)
   const parts=['1'],args=[]
   if(state==='expired'){parts.push("(state='expired' OR (state='active' AND expires>0 AND expires<=?))");args.push(Date.now())}
   else if(state!=='all'){parts.push('state=?');args.push(state);if(state==='active'){parts.push('(expires=0 OR expires>?)');args.push(Date.now())}}
   if(kind){parts.push('kind=?');args.push(kind)}
   if(q){parts.push('instr(lower(topic||body||id),lower(?))>0');args.push(q)}
   const where=' FROM notes WHERE '+parts.join(' AND ')
   const total=db.prepare('SELECT count(*) total'+where).get(...args).total
   const items=db.prepare('SELECT *'+where+' ORDER BY ts DESC,id LIMIT ? OFFSET ?').all(...args,limit,offset).map(item)
   return send(200,{total,offset,limit,items})
  }
  const match=/^\/notes\/([0-9a-f]{24})(?:\/(correct|revoke|resolve))?$/.exec(path)
  check(match,404);const [,id,action]=match
  check(action?post:get,405)
  const body=post?await readBody(req):null
  const row=byId(id);check(row,404)
  if(get){
   const quote=db.prepare('SELECT quote FROM citations WHERE id=?').get(id)?.quote??null
   const history=db.prepare('SELECT r.*,e.src,e.quote,e.event_ts FROM revisions r LEFT JOIN lifecycle_evidence e ON e.old_id=r.old_id WHERE r.old_id=? OR r.new_id=? ORDER BY r.at DESC').all(id,id)
   return send(200,{item:item(row),quote,history})
  }
  check(body.expectedVersion===version(row),409)
  const at=Date.now();let next=null
  if(action==='resolve'){
   check(['accept','reject'].includes(body.decision),400);check(row.state==='disputed',409)
   const accept=body.decision==='accept'
   if(accept)check(!db.prepare('SELECT 1 FROM blocks WHERE topic=?').get(row.topic)&&(!row.expires||row.expires>at),409)
   check(db.prepare("UPDATE notes SET state=? WHERE id=? AND state='disputed'").run(accept?'active':'revoked',id).changes,409)
  }else{
   check(row.state==='active',409)
   if(action==='correct')check(typeof body.body==='string'&&body.body.trim()&&body.body.trim()!==row.body&&body.body.length<=450,400)
   try{next=s.replace(id,action==='correct'?body.body:'',{id:'owner:'+randomUUID(),time:at})}catch{check(false,409)}
  }
  changed();return send(200,{item:item(byId(id)),replacement:next?item(byId(next)):null})
 }
}
