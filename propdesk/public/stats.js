const bye26={5:'CAR KC',6:'CIN DET MIA MIN',7:'BUF JAX LAC WSH',8:'HOU NO NYG SF',9:'PIT TEN',10:'CHI DEN PHI TB',11:'ATL CLE GB LAR NE SEA',13:'BAL IND LV NYJ',14:'ARI DAL'}
function onBye(club,w){return (bye26[w]||'').split(' ').includes(club)}
let clashes=0
const names=[...types,'Rush attempts'],sequence=(a,b,d=1)=>Array.from({length:Math.floor((b-a)/d)+1},(_,i)=>a+i*d)
const levels=[sequence(1,3),sequence(125,350,25),sequence(1,4),sequence(10,150,10),sequence(1,12),sequence(10,150,10),sequence(10,60,5),sequence(5,50,5),sequence(15,50,5),sequence(10,40,5),sequence(5,30,5)]
let feed=[],view=[],page=0,focusId='',basket=get('statPicks26'),statsToken=0,calendar={},boxes=[],unavailable=[],statsOpen=true,feedStatus='',working=false
names.forEach((n,i)=>$('metric').add(new Option(n,i)))
function switchView(open){
statsOpen=open;$('explorer').hidden=!open;$('bookView').hidden=open;$('statsTab').className=open?'dark':'';$('bookTab').className=open?'':'dark';$('watch').hidden=open
if(open){filterStats()}else render()
}
function chooseMetric(){let i=$('metric').value,d=$('targetStat');d.replaceChildren(new Option('All levels',''));d.disabled=i==='';if(i!=='')[...new Set([...levels[i],...feed.filter(r=>r.t==i&&r.quote).map(r=>r.h)])].sort((a,b)=>a-b).forEach(n=>d.add(new Option(n+'+',n)));filterStats()}
function resetStats(){$('scopeMode').value='screen';$('volume').value='60';for(let k of ['findStat','metric','statGame'])$(k).value='';$('minRun').value=$('minPct').value=0;$('minGames').value=1;$('bestOnly').checked=true;chooseMetric()}
function reduceBox(b){
let output=[]
for(let team of b.players||[]){
let club=norm(team.team.abbreviation),players=new Map()
for(let group of team.statistics||[]){
let keys={passing:[1,2,8,9],rushing:[5,7,10,0],receiving:[3,4,6,0]}[group.name]
if(!keys||!group.labels)continue
for(let a of group.athletes||[]){
let id=a.athlete?.id,n=a.athlete?.displayName
if(!n||!id||!a.stats||a.didNotPlay)continue
let p=players.get(id)||{id,n,club,x:{}}
for(let t of keys){
let x=t===10?Number(a.stats[group.labels.findIndex(l=>['CAR','ATT','RUSH'].includes(l))]??NaN):valueFrom(group,t,a)
if(!Number.isFinite(x))continue
p.x[t]=t===0?(p.x[t]||0)+x:x}
players.set(id,p)
}}
output.push(...players.values())
}
if(new Set(output.map(p=>p.club)).size!==2)throw Error('Partial game')
return output
}
async function workers(list,fn,count=4){let next=0;await Promise.all(Array.from({length:count},async()=>{while(next<list.length){let i=next++;await fn(list[i])}}))}
function seasonEvents(events,w){
return events.filter(e=>+e.season?.year===2026&&+e.season.type===2&&+e.week?.number===w&&e.status?.type?.completed===true&&Date.parse(e.date)<Date.now()).map(e=>({w,id:e.id,teams:e.competitions[0].competitors.map(t=>norm(t.team.abbreviation)),date:e.date}))
}
async function startStats(fresh=false){
let token=++statsToken,W=+week.value
calendar={};boxes=[];unavailable=[];working=true;feedStatus='Checking completed weeks…';$('draftInfo').textContent='';focusId=''
$('statGame').replaceChildren(new Option('All games',''))
for(let g of games)if(Date.parse(g.date)>Date.now())$('statGame').add(new Option(g.a+' @ '+g.h,g.h))
buildStats()
await workers(sequence(1,W-1).reverse(),async w=>{
if(token!==statsToken)return
try{let data=await json(base+'scoreboard?dates=2026&seasontype=2&week='+w+'&limit=100')
if(token!==statsToken)return
let ev=seasonEvents(data.events,w)
if(!ev.length)throw Error()
calendar[w]=ev
}catch{if(token===statsToken)unavailable.push(w)}
})
if(token!==statsToken)return
let all=Object.values(calendar).flat().sort((a,b)=>b.w-a.w),done=0,last=0
await workers(all,async e=>{
if(token!==statsToken)return
try{let key='box26v1.'+e.id,entry
try{entry=JSON.parse(localStorage.getItem(key))}catch{}
let rows=entry?.rows
if(fresh||!rows||Date.now()-entry.time>3600000){
try{let data=await json(base+'summary?event='+e.id);if(data.cachedAt)e.stale=true;rows=reduceBox(data.boxscore);try{put(key,{time:data.cachedAt||Date.now(),rows})}catch{}}catch{if(!rows)throw Error();e.stale=true}}
if(token!==statsToken)return
boxes.push({...e,rows})
}catch{}
if(token!==statsToken)return
done++;feedStatus='ESPN · '+done+' of '+all.length+' games checked';$('coverage').textContent=feedStatus;$('meter').firstElementChild.style.width=100*done/all.length+'%'
if(Date.now()-last>1400&&done>=8){last=Date.now();buildStats()}
})
if(token!==statsToken)return
working=false;feedStatus=boxes.length+' of '+all.length+' identified ESPN box scores loaded'+(unavailable.length?' · '+unavailable.length+' weeks unavailable':'')+(boxes.some(e=>e.stale)?' · includes cached results':'')
buildStats()
}
function sourceSeries(W){
clashes=0;let db=new Map(),teams=new Map(),events=Object.values(calendar).flat().sort((a,b)=>a.w-b.w)
for(let b of [...boxes].sort((a,b)=>a.w-b.w)){
for(let p of b.rows){
if(onBye(p.club,b.w)||!b.teams.includes(p.club)){clashes++;continue}
let uid=p.id+':'+clean(p.n);teams.set(uid,p.club)
for(let [key,x] of Object.entries(p.x)){
let t=+key,k=uid+'-'+t
if(!db.has(k))db.set(k,{n:p.n,t,id:uid,values:new Map()})
db.get(k).values.set(b.w,{w:b.w,x,team:p.club,opp:b.teams.find(c=>c!==p.club),event:b.id})
}}}
let result=[]
for(let r of db.values()){
let club=teams.get(r.id),g=games.find(g=>[g.a,g.h].includes(club)&&Date.parse(g.date)>Date.now())
if(!g)continue
let weeks=new Set([...sequence(1,Math.min(W-1,Math.max(0,...events.map(e=>e.w),...unavailable.filter(w=>w<=14)))).filter(w=>!onBye(club,w)),...r.values.keys()])
result.push({...r,g,club,source:'ESPN',rows:[...weeks].sort((a,b)=>b-a).map(w=>r.values.get(w)||{w,x:null})})
}
return result
}
const floors=[1,175,1,20,3,30,10,10,20,15,10]
function qualify(r){
let floor=Math.max(floors[r.t],Math.ceil(r.median*Number($('volume').value)/100))
return r.h>=floor&&validPrice(r.quote)&&Date.parse(r.g.date)>Date.now()
}
function refreshQuotes(){
let prices=new Map()
for(let g of games)for(let p of props(g))if(p.s==='Over'&&Number.isInteger(p.l+.5))prices.set(JSON.stringify([week.value,g.h,clean(p.n),p.t,p.l+.5]),p)
const templates=new Map(),keys=new Set()
for(let r of feed){
 r.quote=prices.get(r.key);if(r.quote?.club&&norm(r.quote.club)!==r.club)r.quote=null
 keys.add(r.key)
 templates.set(JSON.stringify([r.g.h,clean(r.player),r.t]),r)
}
let changed=false
for(const [key,p] of prices){
 if(keys.has(key))continue
 const r=templates.get(JSON.stringify([p.g.h,clean(p.n),p.t]))
 if(!r||r.binary||p.l<0||(p.club&&norm(p.club)!==r.club))continue
 feed.push({...calculate({...r,n:r.player},p.l+.5),quote:p})
 changed=true
}
if(changed)feed.sort(compareStat)
}
function calculate(r,h){
let values=r.rows.filter(a=>Number.isFinite(a.x)),n=values.length,wins=values.filter(a=>a.x>=h).length,run=0
if(!n)return
for(let a of r.rows){if(a.x===null||a.x<h)break;run++}
let sorted=values.map(a=>a.x).sort((a,b)=>a-b),median=(sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2
return {...r,median,player:r.n,h,n,wins,run:run>=2?run:0,avg:average(values.map(a=>a.x-h)),rate:wins/n,key:JSON.stringify([week.value,r.g.h,clean(r.n),r.t,h])}
}
function compareStat(a,b){return b.run-a.run||b.rate-a.rate||b.n-a.n||a.player.localeCompare(b.player)||a.t-b.t||b.h-a.h}
function buildStats(){
let series=sourceSeries(+week.value)
feed=series.flatMap(r=>(r.binary?[1]:levels[r.t]).map(h=>calculate(r,h))).filter(Boolean).sort(compareStat);refreshQuotes()
$('scopeTitle').textContent='2026 REGULAR SEASON   /   WEEK '+week.value
$('counts').textContent=new Set(series.map(r=>r.n)).size+' players · '+feed.length.toLocaleString()+' thresholds'
$('coverage').textContent=feedStatus+(clashes?' · '+clashes+' conflicting player rows excluded':'')+(series.some(r=>r.slug)?' · Partial LineSmart logs included':'')
$('gaps').textContent=(unavailable.length?'Missing weeks '+unavailable.slice().sort((a,b)=>a-b).join(', ')+'. ':'')+'Missing box scores '+Object.values(calendar).flat().filter(e=>!boxes.some(b=>b.id===e.id)).length+'. Recent fallback logs are labeled and may omit byes. Thresholds are research criteria. Sportsbook availability varies.'
if(!working)$('meter').firstElementChild.style.width=100*boxes.length/Math.max(1,Object.values(calendar).flat().length)+'%'
filterStats(false)
}
function filterStats(reset=true){
refreshQuotes();if(reset)page=0
let seen=new Set(),term=$('findStat').value.toLowerCase(),t=$('metric').value,h=$('targetStat').value,g=$('statGame').value
let mode=$('scopeMode').value
$('volume').disabled=mode==='all'
$('rules').textContent='Candidates must clear both the stat floor and the selected share of the player’s median from reported games, rounded up to an available level. Only exact Over prices of −350 or better qualify. For example, 25+ requires Over 24.5. Research mode cannot add unqualified picks. Floors · '+names.map((n,i)=>n+' '+floors[i]+'+').join(' · ')
view=feed.filter(r=>{
if(mode!=='all'&&!qualify(r))return false
if(Date.parse(r.g.date)<=Date.now()||t!==''&&r.t!=t||h&&r.h!=h||g&&r.g.h!==g||r.n<+$('minGames').value||r.rate*100<+$('minPct').value||r.run<+$('minRun').value||!(r.nm||r.player||'').toLowerCase().includes(term)&&!(r.club||r.g.a+' '+r.g.h).toLowerCase().includes(term))return false
let k=r.g.h+r.player+r.t
if($('bestOnly').checked&&seen.has(k))return false
seen.add(k);return true})
let pages=Math.max(1,Math.ceil(view.length/40));page=Math.min(pages-1,Math.max(0,page))
$('found').textContent=view.length+' matches';$('pageInfo').textContent=(page+1)+' / '+pages;$('prevPage').disabled=!page;$('nextPage').disabled=page+1===pages
if(!view.slice(page*40,page*40+40).some(r=>r.key===focusId))focusId=view[page*40]?.key||''
let pageRows=view.slice(page*40,page*40+40)
$('statList').innerHTML='<div class="statrow label"><div>PLAYER</div><div>CRITERIA</div><div>LAST 6</div><div>HIT %</div><div>RUN ↓</div><div>PICKS</div></div>'+pageRows.map((r,i)=>{
let index=i+page*40,picked=basket[week.value]?.includes(r.key)
return '<div class="statrow '+(focusId===r.key?'chosen':'')+'" tabindex=0 onkeydown="if(event.target===this&&event.key===\'Enter\')this.click()" onclick="inspectStat('+index+')"><div><b>'+esc(r.player)+'</b><small>'+r.g.a+' @ '+r.g.h+' · '+(r.slug?r.club+' · Partial':r.club)+'</small></div><div><b>'+r.h+'+ '+names[r.t]+'</b><small style="color:#18604c">'+(r.quote?'Listed '+od(r.quote):'No eligible quote')+'</small><small>Avg margin '+signed(r.avg)+'</small></div><div class=strip>'+r.rows.slice(0,6).reverse().map(a=>'<i class="'+(a.x===null?'uncertain':a.x>=r.h?'yes':'no')+'" title="Week '+a.w+' · '+(a.x??'Missing')+'">'+(a.x===null?'?':a.x>=r.h?'✓':'×')+'</i>').join('')+'</div><div><b>'+percentage(r)+'</b><small>'+r.wins+'/'+r.n+'</small></div><b class="run '+(r.run?'on':'')+'">'+(r.run||'')+'</b><button '+(qualify(r)?'':'disabled ' )+'class="quick '+(picked?'added':'')+'" onclick="event.stopPropagation();pickStat('+index+',this)">'+(!qualify(r)?'Research only':picked?'✓ Added':'+ Prop')+'</button></div>'
}).join('')+(view.length?'':'<p class=pad>'+(working?'Checking game logs…':!games.length?'Schedule unavailable. Refresh the week.':!feed.length?'No earlier box scores loaded. Try refreshing ESPN or check priced props.':'No matches. Select Research only to see low levels and unpriced stats, or broaden your filters.')+'</p>')
inspectStat(view.findIndex(r=>r.key===focusId),false);showBasket()
}
function contextStats(r){
if(!r.club)return ''
let opp=r.g.a===r.club?r.g.h:r.g.a
let compare=club=>boxes.filter(b=>b.teams.includes(club)&&!onBye(club,b.w)&&!b.teams.some(c=>onBye(c,b.w))).map(b=>{
let vals=b.rows.filter(p=>p.club===(club===opp?b.teams.find(c=>c!==club):club)&&Number.isFinite(p.x[r.t])).map(p=>p.x[r.t])
return !vals.length?null:[6,7].includes(r.t)?Math.max(...vals):vals.reduce((a,b)=>a+b,0)
}).filter(Number.isFinite)
let label=c=>{let a=compare(c);return a.length?average(a).toFixed(1)+' ('+a.length+' games)':'Unavailable'}
return '<p><b>Team comparison</b><br><small>'+names[r.t]+' · '+([6,7].includes(r.t)?'mean of game highs':'team totals per game')+'<br>'+r.club+' offense · '+label(r.club)+'<br>'+opp+' allowed · '+label(opp)+'</small></p>'
}
function inspectStat(i,move=true){
let r=view[i],el=$('inspector')
if(!r){el.innerHTML='<div class=pad>Select a player to inspect results.</div>';return}
focusId=r.key
if(move)document.querySelectorAll('#statList .statrow:not(.label)').forEach((node,j)=>node.classList.toggle('chosen',page*40+j===i))
let valid=r.rows.filter(a=>a.x!==null),mean=average(valid.map(a=>a.x)),sd=Math.sqrt(average(valid.map(a=>(a.x-mean)**2)))
let priceMatch=props(r.g).find(p=>p.t===r.t&&clean(p.n)===clean(r.player)&&p.l===r.h-.5&&p.s==='Over')
el.innerHTML='<div class=hero><div class=tag>'+r.g.a+' @ '+r.g.h+' · '+fmt(r.g.date)+' ET</div><h2>'+esc(r.player)+'</h2>'+r.h+'+ '+names[r.t]+'</div><div class=pad><small>'+r.source+(r.slug?' · <a target=_blank href="https://linesmart.app/nfl/props/'+r.slug+'/">Source</a>':'')+'</small><div class=metrics><div>Hit rate<b>'+percentage(r)+'</b></div><div>Mean<b>'+mean.toFixed(1)+'</b></div><div>Std. dev.<b>'+sd.toFixed(1)+'</b></div></div><p><b>Screening criteria</b><br><small>Median '+r.median+' · Stat floor '+floors[r.t]+'+ · Player floor '+Math.ceil(r.median*Number($('volume').value)/100)+'+<br>'+(qualify(r)?'Meets price and stat filters':'Outside candidate criteria')+' · '+(r.quote?'Listed '+od(r.quote):'Availability unknown')+'</small></p><p>'+r.wins+' of '+r.n+' reported games reached '+r.h+'. '+(r.run?r.run+' straight. ':'')+(r.rows.length-r.n)+' gaps in this log. '+(r.binary?'Scoring indicator only. ':'')+'Margin = result minus '+r.h+'.</p><div class=logline><b>Week</b><b>Club / opp.</b><b>Stat</b><b>Margin</b></div>'+r.rows.map(a=>'<div class=logline><span>'+(a.event?'<a target=_blank href="https://www.espn.com/nfl/boxscore/_/gameId/'+a.event+'">W'+a.w+'</a>':'W'+a.w)+'</span><span>'+(a.opp?a.team+' / '+a.opp:'—')+'</span><span>'+(a.x??'—')+'</span><b style="color:'+(a.x===null?'#697874':a.x>=r.h?'#12724d':'#b54732')+'">'+(a.x===null?'N/A':signed(a.x-r.h))+'</b></div>').join('')+'<p><b>Other thresholds</b></p><div class=flex>'+feed.filter(a=>a.player===r.player&&a.t===r.t&&a.g.h===r.g.h&&($('scopeMode').value==='all'||qualify(a))).sort((a,b)=>a.h-b.h).map(a=>'<button class="'+(a.h===r.h?'dark':'')+'" onclick="setThreshold('+i+','+a.h+')">'+a.h+'+ · '+percentage(a)+'</button>').join('')+'</div><p>'+(priceMatch?'Listed '+od(priceMatch)+' · '+esc(priceMatch.src):'No matched price')+'</p>'+(r.t<types.length?'<button onclick="priceStat('+i+')">Enter sportsbook price</button>':'')+contextStats(r)+'<p><b>Kickoff conditions</b></p><div id=statWeather>Checking forecast…</div></div>'
if(move&&innerWidth<=1080)el.scrollIntoView({block:'start'})
forecast(r,++statForecast,true)
}
let statForecast=0
function setThreshold(i,h){let r=view[i];$('metric').value=r.t;$('bestOnly').checked=false;$('minRun').value=$('minPct').value=0;chooseMetric();$('targetStat').value=h;let wanted=feed.find(a=>a.player===r.player&&a.t===r.t&&a.h===h&&a.g.h===r.g.h).key;filterStats();focusId=wanted;page=Math.floor(view.findIndex(a=>a.key===focusId)/40);filterStats(false)}
function priceStat(i){let r=view[i];add();match.value=r.g.h;player.value=r.player;type.selectedIndex=r.t;side.value='Over';line.value=r.h-.5;american.value=''}
function pickStat(i,b){refreshQuotes();if(!qualify(view[i]))return filterStats(false);let y=b.getBoundingClientRect().top,k=view[i].key,a=basket[week.value]??=[];if(a.includes(k))a.splice(a.indexOf(k),1);else a.push(k);put('statPicks26',basket);filterStats(false);let next=document.querySelectorAll('#statList .quick')[i%40];if(next)window.scrollBy(0,next.getBoundingClientRect().top-y)}
function myStats(){refreshQuotes();return (basket[week.value]||[]).map(k=>feed.find(r=>r.key===k)).filter(r=>r&&qualify(r))}
function showBasket(){
let a=myStats()
$('shortTitle').textContent='My stat picks · '+a.length
$('shortList').innerHTML=a.map((r,i)=>'<div class=ticketRow><b>'+esc(r.player)+'</b><div>'+r.h+'+ '+names[r.t]+' · '+percentage(r)+' · '+(r.quote?od(r.quote):'Unpriced')+'<small> · '+r.g.a+' @ '+r.g.h+'</small></div><button class=right onclick="dropStat('+i+')">Remove</button></div>').join('')+'<small>Exact price required · −350 or better. Suggestions always apply the candidate floors and take up to three different games from filtered results with 4+ observations, 2+ straight and 70%+ hits. Check availability and injuries.</small>'
}
function dropStat(i){let r=myStats()[i];basket[week.value]=basket[week.value].filter(k=>k!==r.key);put('statPicks26',basket);filterStats(false)}
function draftStats(){refreshQuotes();let seen=new Set(),a=view.filter(r=>qualify(r)&&r.n>=4&&r.rate>=.7&&r.run>=2&&!seen.has(r.g.h)&&seen.add(r.g.h)).slice(0,3)
if(a.length<2){$('draftInfo').textContent='Fewer than two eligible matchups in this view.';return}
if(myStats().length&&!confirm('Replace this week’s stat picks?'))return
basket[week.value]=a.map(r=>r.key);put('statPicks26',basket);$('draftInfo').textContent='Draft based on current filters. Historical rates are descriptive.';filterStats(false)}
async function copyStats(){let s=myStats().map(r=>r.player+' · '+r.g.a+' @ '+r.g.h+' · '+r.h+'+ '+names[r.t]+' · '+r.wins+'/'+r.n+' · '+(r.quote?od(r.quote):'Unpriced')).join('\n');if(!s)return;try{await navigator.clipboard.writeText(s);$('draftInfo').textContent='Copied'}catch{prompt('Copy these picks',s)}}
function syncGames(){
let d=$('statGame'),v=d.value;d.replaceChildren(new Option('All games',''))
for(let g of games)if(Date.parse(g.date)>Date.now())d.add(new Option(g.a+' @ '+g.h,g.h))
d.value=v;buildStats()
}
