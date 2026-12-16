import {openApp,parseFeed} from './server.mjs'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const html=readFileSync('public/index.html','utf8')
const scripts=Array.from(html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g),m=>m[1]?readFileSync('public/'+m[1].split('?')[0],'utf8'):m[2])
assert.equal(scripts.length,3)
new vm.Script(scripts.join('\n'))
for(const name of ['switchView','syncGames','startStats','loadWeek','syncOdds'])assert.ok(scripts.join('').includes('function '+name+'('))
const payload={pbcsSeason:2026,pbcsWeek:15,events:[{id:1,home:'NE',visitor:'KC',status:'scheduled'}],initialPropsResponse:{ts:Math.floor(Date.now()/1000),props:[{market_id:333,event_id:1,participant:{name:'Test Player',player:{team:'NE'}},over:{consensus_line:24.5,consensus_odds:-2600},under:{consensus_line:24.5,consensus_odds:125}}]}}
const feed='var ouTrendsData = '+JSON.stringify(payload)+';</script>'
assert.deepEqual(parseFeed(feed).lines.map(x=>x.s),['Under'])
const dir=mkdtempSync(join(tmpdir(),'propdesk-'))
let hits=0
const stub=async url=>{
 hits++
 if(url.includes('bettingpros'))return new Response(feed)
 return Response.json({header:{competitions:[{status:{type:{completed:true}}}]},boxscore:{teams:[{},{}],players:[{statistics:[1]},{statistics:[1]}]}})
}
const key='summary?event=401872656'
let app=openApp(dir,stub)
await Promise.all([app.cached(key),app.cached(key),app.cached('lines')])
app.close()
app=openApp(dir,stub)
await app.cached(key)
assert.equal(hits,2)
await new Promise(r=>app.server.listen(0,'127.0.0.1',r))
const root='http://127.0.0.1:'+app.server.address().port
try{
 for(const path of ['/','/stats.js?v=9','/espn/'+key,'/lines'])assert.equal((await fetch(root+path)).status,200)
 assert.equal((await fetch(root+'/espn/invalid')).status,404)
 const info=await (await fetch(root+'/health')).json()
 assert.equal(info.finals,1);assert.equal(info.snapshots,1)
}finally{app.server.close();app.close();rmSync(dir,{recursive:true,force:true})}
console.log('Scripts, price floor, SQLite persistence and HTTP checks passed')
