import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {gzipSync,gunzipSync} from 'node:zlib'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const root='https://site.api.espn.com/apis/site/v2/sports/football/nfl/'
const bp='https://www.bettingpros.com/nfl/props/over-under-trends/'
const minute=60000
const board=w=>'scoreboard?dates=2026&seasontype=2&week='+w+'&limit=100'
const valid=/^(scoreboard\?dates=2026&seasontype=2&week=([1-9]|1[0-8])&limit=100|teams\/[0-9]{1,3}\/schedule\?season=2026&seasontype=2|summary\?event=[0-9]{6,12})$/
export function parseFeed(html){
 const raw=html.match(/var\s+ouTrendsData\s*=\s*(\{[\s\S]*?\})\s*;?\s*<\/script>/)
 if(!raw)throw Error('Consensus page changed')
 const f=JSON.parse(raw[1]),q=f.initialPropsResponse
 if(+f.pbcsSeason!==2026||!Array.isArray(q.props)||!Array.isArray(f.events)||!Number.isFinite(q.ts)||q.ts*1000>Date.now()+120000)throw Error('Unexpected consensus data')
 const map={100:9,102:2,103:1,104:4,105:3,107:5,333:8}
 const lines=[]
 for(const row of q.props){
  const e=f.events.find(x=>x.id===row.event_id), t=map[row.market_id],p=row.participant
  if(!e||!t||e.status!=='scheduled'||!p?.name||p.player?.injury_status||![e.home,e.visitor].includes(p.player?.team))continue
  for(const s of ['Over','Under']){
   const item=row[s.toLowerCase()],l=item?.consensus_line,o=item?.consensus_odds
   if(!Number.isFinite(l)||l<0||!Number.isInteger(o)||Math.abs(o)<100||o< -350)continue
   lines.push({h:e.home,a:e.visitor,n:p.name,t,l,o,s,club:p.player.team})
  }
 }
 return {ts:q.ts,week:+f.pbcsWeek,total:q._pagination?.total_items,checked:q.props.length,lines}
}
export function openApp(dir,request=fetch){
 mkdirSync(dir,{recursive:true})
 const db=new DatabaseSync(resolve(dir,'propdesk.sqlite'))
 db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS cache(key TEXT PRIMARY KEY, saved INTEGER, payload BLOB); CREATE TABLE IF NOT EXISTS history(ts INTEGER PRIMARY KEY, payload BLOB)')
 const get=db.prepare('SELECT * FROM cache WHERE key=?'),set=db.prepare('INSERT OR REPLACE INTO cache VALUES(?,?,?)')
 const snapshots=db.prepare('INSERT OR IGNORE INTO history VALUES(?,?)')
 const inflight=new Map()
 const read=row=>JSON.parse(gunzipSync(row.payload))
 let running=false,lastRun=null
 async function update(key,age){
  const old=get.get(key)
  if(old&&Date.now()-old.saved<age)return read(old)
  if(inflight.has(key))return inflight.get(key)
  const job=(async()=>{
   try{
    const res=await request(key==='lines'?bp:root+key,{signal:AbortSignal.timeout(14000),redirect:'error'})
    if(!res.ok)throw Error('Upstream '+res.status)
    const data=key==='lines'?parseFeed(await res.text()):await res.json()
    if(key.startsWith('summary')){
     if(!data.header?.competitions?.[0]?.status?.type?.completed||data.boxscore?.players?.length!==2||data.boxscore?.teams?.length!==2||data.boxscore.players.some(p=>!p.statistics?.length))throw Error('Incomplete final')
     for(const k of Object.keys(data))if(!['boxscore','header'].includes(k))delete data[k]
    }else if(key!=='lines'&&!data.events?.length)throw Error('Empty schedule')
    const blob=gzipSync(JSON.stringify(data))
    if(key==='lines')snapshots.run(data.ts,blob)
    set.run(key,Date.now(),blob)
    return data
   }catch(err){
    if(old)return {...read(old),cachedAt:old.saved}
    throw err
   }
  })()
  inflight.set(key,job)
  try{return await job}finally{inflight.delete(key)}
 }
 function cached(key){return update(key,key==='lines'?10*minute:key.startsWith('summary')?1440*minute:30*minute)}
 async function sync(){
  if(running)return
  running=true
  let errors=0,found=0
  try{
   for(let w=18;w>0;w--){
    try{
     const schedule=await cached(board(w))
     if(schedule.cachedAt)errors++
     const ids=schedule.events.filter(e=>e.status?.type?.completed&&+e.season?.year===2026&&+e.week?.number===w&&+e.season.type===2&&/^\d{6,12}$/.test(e.id)).map(e=>e.id)
     found+=ids.length
     for(let i=0;i<ids.length;i+=3)await Promise.all(ids.slice(i,i+3).map(async id=>{
      try{if((await cached('summary?event='+id)).cachedAt)errors++}catch{errors++}
     }))
    }catch{errors++}
   }
  }finally{running=false;lastRun={at:Date.now(),found,errors};console.log('ESPN sync',lastRun)}
 }
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Referrer-Policy','no-referrer')
  const send=(data,code=200)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
  if(req.method!=='GET')return send({},405)
  try{
   const url=req.url
   if(url==='/'||url==='/stats.js?v=9'||url==='/stats.js'){
    res.setHeader('Content-Type',url==='/'?'text/html; charset=utf-8':'text/javascript; charset=utf-8')
    return res.end(readFileSync(new URL(url==='/'?'public/index.html':'public/stats.js',import.meta.url)))
   }
   if(url==='/health')return send({running,lastRun,...db.prepare("SELECT COUNT(*) AS finals FROM cache WHERE key LIKE 'summary%'").get(),...db.prepare('SELECT COUNT(*) AS snapshots FROM history').get()})
   if(url==='/lines')return send(await cached('lines'))
   if(url.startsWith('/espn/')&&valid.test(url.slice(6)))return send(await cached(url.slice(6)))
   return send({},404)
  }catch(err){console.warn(err.message);send({error:'Feed unavailable'},503)}
 })
 return {server,sync,cached,close:()=>db.close()}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const app=openApp(process.env.DATA_DIR||'./data')
 app.server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('Propdesk ready'))
 const quotes=()=>app.cached('lines').catch(e=>console.warn(e.message))
 quotes();app.sync()
 setInterval(quotes,15*minute)
 setInterval(app.sync,60*minute)
}
