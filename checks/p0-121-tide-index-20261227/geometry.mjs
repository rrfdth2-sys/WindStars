// Re-evaluate 63 corridor geometry and stream decisions at logged positions.
// This is offline accounting, not another run of the game or new permissions.
import {pair,c,g,corridor,railFrame,T,digest} from './kit.mjs'
import {readFileSync as read,readdirSync as ls} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[3]),q=await corridor()
const lines=ls(dir).filter(x=>/^steps-\d+\.local\.jsonl$/.test(x)).sort().map(k=>read(join(dir,k),'utf8')).join('')
assert.equal(digest(lines),'16d263e4d784e48d35e7be65374320449200db82f633084b972ed1992cb94c4f')
const a=[null,...lines.trim().split('\n').map(s=>JSON.parse(s).tide)]
const joinM=q.switchM,half=c.deckLengthM/2,upper=q.upperStartM,seam=upper-half,from=q.lowerHomeM,stop=a[10319].train[0]
function at(s){
 if(s<joinM)return pair.lowerSource.at(pair.lowerSource.lengthM-s)
 if(s<seam-half)return pair.bottom.lane.at(s-joinM)
 if(s<=upper)return {position:g.center.map((x,i)=>x+(s-seam)*g.forward[i]),tangent:g.forward}
 const d=s-upper
 if(d<=pair.surface.lane.lengthM)return pair.surface.lane.at(d)
 return q.high.line.routes.main.at(d-pair.surface.lane.lengthM)
}
const cell=v=>[Math.floor(v[0]/32),Math.floor(v[2]/32)]
const actor=cell(a[48].p)
const members=grids=>{
 const keys=new Set()
 for(const g of grids)if(g)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)keys.add([g[0]+i,g[1]+j].join())
 return keys
}
let current=null,changes=[],maxError=0
function change(n,why,next){
 if(String(current)===String(next))return
 const old=members([actor,current]),live=members([actor,next])
 changes.push({n,age:n-48,why,from:current,to:next,added:live.difference(old).size,dropped:old.difference(live).size})
 current=next
}
function sweep(n,why,lo,hi){
 const count=Math.ceil((hi-lo)/.25)
 for(let i=0;i<count;i++)change(n,why,cell(at(lo+(hi-lo)*i/count).position))
 change(n,why+'-end',null)
 return count
}
const click=sweep(49,'click',from,joinM-2.45)
for(let n=49;n<=10319;n++){
 const [x,y,z]=at(a[n].train[0]).position,t=a[n].cart
 maxError=Math.max(maxError,Math.hypot(x-t[0],z-t[2]))
 assert.deepEqual(cell(a[n].p),actor)
 let calls=a[n].query-a[n-1].query
 if(n===49)calls-=click
 if(a[n].call.block==='lower'&&a[n-1].call.block==='points')calls-=sweep(n,'prove-low',a[n-1].train[0],seam)
 if(a[n].call.block==='upper'&&a[n-1].call.block==='lift')calls-=sweep(n,'prove-high',a[n-1].train[0],stop)
 assert(calls>=0)
 if(calls>0)change(n,'probe',cell(at(a[n-1].train[0]).position))
 if(!a[n].calling)change(n,'release',null)
 assert.equal(a[n].window,!!current,'window at '+n)
}
assert(maxError<.000008)
const frame=railFrame(at(stop)),seat=new T.Vector3(-.18,.999,0).applyQuaternion(frame.q).add(frame.p)
assert(seat.distanceTo(new T.Vector3(...a[10364].p))<.00001)
const cartCell=cell(frame.p.toArray()),seatCell=cell(seat.toArray())
assert.notDeepEqual(cartCell,seatCell)
assert(q.live()&&q.join.id==='m02.ridge-tide.ridge-join')
const old=members([cartCell]),live=members([seatCell])
const result={scope:'Offline source model, not captured stacks. Both actual protected windows retained.',stepsChecked:10319-48,maxPlanarDifferenceM:maxError,actor,joinM,seam,upper,from,stop,changes,
 seated:{cartX:frame.p.x,seatX:seat.x,cartCell,seatCell,old:old.size,next:live.size,shared:old.intersection(live).size,changedEachWay:old.difference(live).size}}
console.log(JSON.stringify(result,null,2))
