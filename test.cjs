const html = require('node:fs').readFileSync(__dirname+'/index.html','utf8')
const source = html.split('<script>')[1].split('</script>')[0]
const location={hostname:'127.0.0.1'}
class Node {
 constructor(){this.value='18';this.children=[]}
 add(){}
 append(x){this.children.push(x)}
 replaceChildren(...xs){this.children=xs;if(xs[0] instanceof Option)this.value=xs[0].value}
 reportValidity(){return true}
 insertRow(){const r=new Node();this.append(r);return r}
 removeAttribute(){}
}
class Option{constructor(label,value){this.value=value}}
const els={},document={getElementById:id=>els[id]??=new Node(),createElement:()=>new Node()}
const localStorage={getItem:()=>null,setItem:()=>{}}
const AbortSignal={timeout:()=>null}
const fetch=async url=>({ok:true,json:async()=>url.includes('summary')?data:{events:[url.endsWith('week=1')?event:{...event,week:{number:2}}]}})

const checks = async () => {
const assert=(condition,message)=>{if(!condition)throw Error(message)}
const stats=grade([0,3,4,5],3)
assert(stats.push===1&&stats.over===2&&stats.under===1&&stats.median===3.5&&stats.mean===3&&stats.rate===2/3,'grades')
assert(grade([2],2).rate===null&&grade([],1).mean===null,'empty and push')
assert(num('')===null&&num('-2')===-2&&num('--')===null,'missing')
assert(csvRows('team,player,market,line\nNE,Drake Maye,Passing yards,177.5')[0].line===177.5,'csv')
}
const teams=['NE','BUF'].map((abbreviation,i)=>({team:{id:String(i),abbreviation}}))
const event={competitions:[{competitors:teams}],date:'2026-09-10',season:{year:2026,type:2},week:{number:1},status:{type:{completed:true,state:'post'}}}
const data={header:{competitions:[{status:event.status}]},boxscore:{teams:teams.map(t=>({...t,statistics:[{name:'totalYards',displayValue:'300'}]})),players:teams.map((t,i)=>({...t,statistics:[{name:'passing',labels:['C/ATT','YDS','INT'],athletes:[{athlete:{id:String(i),displayName:i?'Other':'Drake Maye'},stats:['23/33','178','3']}]},{name:'rushing',labels:['CAR','YDS','LONG'],athletes:[{athlete:{id:String(i),displayName:i?'Other':'Drake Maye'},stats:['2','-1','0']}]}]}))}}
const runTests = async () => {
const assert=(v,msg)=>{if(!v) throw Error(msg)}
const logSample=[45,46,47,48,49,50,51,52,53]
assert(evaluate(logSample,35.5,'over',-110,20).streak===9,'streak')
assert(!evaluate(logSample,35.5,'over',-351,20),'price cutoff')
assert(!evaluate(logSample,10.5,'over',-110,20),'floor')
assert(!evaluate(logSample.slice(0,6),35.5,'over',-110,20),'small sample')
assert(evaluate(logSample,60.5,'under',-110,20).wins===9,'under')
let stale=false
try{screen({pbcsSeason:2026,pbcsWeek:15,initialPropsResponse:{ts:1}},2026,15)}catch(err){stale=err.message.includes('Snapshot')}
assert(stale,'stale')
const rows=parseGame(data,event,1)
const v=rows[0].players['0'].values
assert(v.Completions===23&&v.Attempts===33&&v['Passing yards']===178&&v['Rushing yards']===-1&&v['Longest rush']===0&&rows[0].opp==='BUF','box score')
let rejected=false
try{parseGame({...data,header:{}},event,1)}catch{rejected=true}
assert(rejected,'incomplete game')

$('season').value=2026;$('week').value=2
await load(true)
assert(games.length===2&&roster.length===2,'schedule and history '+$('status').textContent)
$('team').value='NE';teamChange()
$('market').value='Passing yards';$('line').value='177.5';$('add').onclick()
assert(picks.length===1&&$('board').children[0].children[1].children[8].textContent==='100.0% · small sample','board')
$('clear').onclick();assert(!picks.length,'clear')

}
new Function('data','event','location','document','Node','Option','localStorage','AbortSignal','fetch',source+'\nreturn ('+checks.toString()+')().then('+runTests.toString()+')')(data,event,location,document,Node,Option,localStorage,AbortSignal,fetch).then(()=>console.log('Passed')).catch(e=>{console.error(e);process.exitCode=1})
