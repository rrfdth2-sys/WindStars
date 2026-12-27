import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const raw=f=>read(new URL(f,import.meta.url),'utf8')
const json=f=>JSON.parse(raw(f))
const hash=f=>createHash('sha256').update(raw(f)).digest('hex')
const tsv=f=>raw(f).trim().split('\n').slice(1).map(s=>s.split('\t'))
const dist=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]))
const close=(a,b,e=2e-7)=>assert(Math.abs(a-b)<e,[a,b])
const {on,off,patch}=json('build.json'),original=json('../m02-55-69/build.json')
assert.equal(patch,hash('window.patch'))
assert.deepEqual(off,original.off)
assert(on.privateGround&&on.flags===36&&on.files===100&&on.static===70&&on.runtime===17&&on.unchanged53&&on.launcherVerified)
assert.deepEqual(Object.keys(on.changedSource).filter(k=>on.changedSource[k]!==original.on.changedSource[k]).sort(),
   ['src/cartography/m02-dry-step.ts','src/cartography/m02-world-ride.ts'])
assert.equal(on.baseSource,off.source)
assert.equal(on.reference,off.web)
assert.notEqual(on.web,original.on.web)
assert.notEqual(on.source,original.on.source)
assert.deepEqual(json('moving.json').records,json('../m02-55-69/moving.json').records)
assert.equal(json('moving.json').source,on.changedSource['src/cartography/m02-dry-step.ts'])
export function site(p){
 assert(p.carFree&&p.cart&&p.seam>=1.70&&p.s>=78.32&&p.s<=81.04)
 assert(p.lat===3.15&&p.along===.02&&p.side===-1&&p.center==='1,-3'&&p.goal.id===p.center)
 assert.equal(p.stream.length,9)
 assert.equal(new Set(p.stream).size,9)
 assert.deepEqual(p.trackNormal,[0,1,0])
 const within=([x,,z],radius)=>x>32+radius&&x<64-radius&&z>-96+radius&&z< -64-radius
 assert(within(p.rail,0)&&within(p.goal.ground,.30))
 for(let i=0;i<3;i++)for(let j=-4;j<=-2;j++)assert(p.stream.includes(i+','+j))
 assert(!p.goal.reason&&p.goal.layer==='L0'&&p.goal.region==='windstars.base.site.mirror')
 const e=p.goal.exact
 assert(e.normalY>=.84&&p.goal.rise<=.09&&e.tiles>0&&p.goal.clear&&p.goal.rays===33&&!p.goal.wet)
 close(Math.max(e.max-p.goal.ground[1],p.goal.ground[1]-e.min),p.goal.rise)
 assert(p.nominalReach<=1.36&&p.saveCheck.deviation<=.045&&p.saveCheck.region===p.goal.region&&p.saveCheck.layer==='L0')
 const trail=p.corridors[2]
 assert(trail.n===16&&trail.casts===32&&!trail.failed&&trail.rise<=.09)
 for(const m of [p.exit,p.board])assert(m.minimum>=.01&&m.motion&&![m.scene,m.body,m.rim,m.far].some(a=>a.length))
 const landing=p.goal.ground.map((n,i)=>n+(i===1?.015:0))
 const left=p.rim.map((n,i)=>(n-p.rail[i]-(i===1?1.01:0))/.58)
 const ahead=[-left[2],0,left[0]]
 close(Math.hypot(...left),1)
 close(dist(ahead,[.7852208849285017,0,.6192157635849567]),0)
 const witness=[36.34271389116726,3.495489304128208,-66.67440593043933]
 const anchor=witness.map((x,i)=>x+ahead[i]*(p.s-81.00395234690369))
 assert(dist(landing,anchor)<=.30)
 close(Math.hypot(p.goal.ground[0]-anchor[0],p.goal.ground[2]-anchor[2]),0)
 close(Math.hypot(1.13,.02,p.goal.ground[1]-p.rail[1]-.5),p.nominalReach)
 assert(Math.hypot(1.13,.02,landing[1]-p.rail[1]-.5)<=1.36)
 close(dist(trail.dir,ahead.map((a,i)=>(a+left[i])/Math.SQRT2)),0)
 assert(within(trail.end,.30))
 close(Math.hypot(...[0,2].map(i=>landing[i]+3.20*trail.dir[i]-trail.end[i])),0)
 close(dist(p.seat,p.rail.map((n,i)=>n+(i===1?.999:0)-.18*ahead[i])),0)
 close(Math.hypot(landing[0]-p.rail[0]-3.15*left[0]-.02*ahead[0],landing[2]-p.rail[2]-3.15*left[2]-.02*ahead[2]),0)
 close(Math.hypot(trail.end[0]-landing[0],trail.end[2]-landing[2]),3.2)
 return landing
}
// Piecewise exact distance of the vertical capsule to each level rim over each observed segment.
export function clearance(p,a,b){
 const [lx,,lz]=p.rim.map((x,i)=>(x-p.rail[i])/.58)
 const local=(q,sign)=>{
    const [x,y,z]=q.map((n,i)=>n-p.rail[i])
    return [-x*lz+z*lx,y+.897-1.01,x*lx+z*lz-sign*.58]
 }
 const half=[1.18,.545+.032,.05]
 let best=Infinity
 for(const sign of [-1,1]){
   const start=local(a,sign),d=local(b,sign).map((x,i)=>x-start[i])
   const times=[0,1]
   for(let i=0;i<3;i++)if(d[i])for(const side of [-1,1]){
      const t=(side*half[i]-start[i])/d[i]
      if(t>0&&t<1)times.push(t)
   }
   times.sort((a,b)=>a-b)
   const gap=t=>Math.hypot(...start.map((x,i)=>Math.max(0,Math.abs(x+t*d[i])-half[i])))-.287
   for(let j=1;j<times.length;j++){
     const lo=times[j-1],hi=times[j],m=(lo+hi)*.5
     let slope=0,c=0
     for(let i=0;i<3;i++){
       const u=start[i]+d[i]*m
       if(Math.abs(u)<=half[i])continue
       slope+=(start[i]-Math.sign(u)*half[i])*d[i];c+=d[i]*d[i]
     }
     best=Math.min(best,gap(lo),gap(hi),gap(c?Math.min(hi,Math.max(lo,-slope/c)):lo))
   }
 }
 return best
}
export function audit(label,r=json(label+'.json')){
 const {stats,probe:p,steps}=r
 assert.equal(stats.source,on.source);assert.equal(stats.web,on.web)
 assert(steps===stats.ticks&&steps===stats.solves&&stats.legacy===6&&stats.files===850&&stats.flags===36)
 assert(r.status==='NATIVE_COMPLETED'&&r.peak<=3.1&&r.guards.every(Boolean)&&r.vertices===91612&&r.bones===65)
 assert(stats.guard.bufferCount===2&&stats.guard.vehicles===5&&stats.guard.lifts===2&&!stats.guard.fallbacks)
 assert.deepEqual(r.guards,Array(8).fill(true))
 assert.deepEqual(stats.owners,['m02.silver-foothills','m02.jade-mirror.intertie.passage','m02.ridge-tide'])
 assert.deepEqual(r.others.map(q=>q[0]),stats.owners.slice(1))
 assert(r.others.every(q=>q[2]===0&&q[3]===0))
 const tables=[label+'-poses.tsv',label+'-walk.tsv']
 if(label==='legacy')tables.push('legacy-near56.tsv','legacy-lower.tsv')
 assert.deepEqual(Object.keys(r.tables),tables)
 for(const [name,h] of Object.entries(r.tables))assert.equal(hash(name),h)
 const events=Object.fromEntries(r.events.map(x=>[x.name,x]))
 const s=p.s
 assert.equal(Object.keys(events).length,r.events.length)
 assert(r.events.every((q,i)=>q.n<=steps&&(!i||q.n>=r.events[i-1].n)))
 assert(events['refuse-adjacent'].n===steps&&events['refuse-adjacent'].s===r.adjacent.s)
 assert(events['refuse-adjacent'].center===r.adjacent.center&&events['refuse-adjacent'].footChunk===r.adjacent.goal.id)
 close(dist(site(p),r.landing),0)
 assert(r.shoulder.lat===2.02&&r.shoulder.goal.reason==='owner'&&r.shoulder.s===s)
 assert(events.station.station==='m02.silver-foothills.foot'&&events.boarded.rev===1)
 assert(events['refuse-moving'].v>0&&events['refuse-moving'].phase==='ride')
 for(const name of ['refused-near','refused-foothills','refused-wet','refuse-adjacent']){
   const e=events[name];assert(e.v===0&&e.arm==='brake'&&!e.station&&e.phase==='ride'&&!e.collider)
 }
 const parked=events['parked-north'],loaded=events['board-end']
 assert(parked.notice.includes('点下车检查')&&events['refused-wet'].notice.includes('暂不可下车'))
 assert(r.events.filter(q=>q.n>=parked.n&&q.n<=loaded.n).every(q=>q.s===s&&q.v===0&&!q.block))
 for(const [key,rev,foot,pos] of [
    ['parked-north',1,false,p.seat],['refused-wet',1,false,p.seat],['withdraw-end',2,false,p.seat],
    ['exit-end',3,true,r.landing],['returned',3,true,r.back],['board-end',4,false,p.seat]]){
   const e=events[key]
   assert(e.owner===stats.owners[0]&&e.arm==='brake'&&e.reason==='BRAKE'&&e.command==='PARK'&&!e.station)
   assert(e.rev===rev&&e.collider===foot&&e.phase===(foot?'walk':'ride'))
   close(dist(e.pose,pos),0)
 }
 assert(events['withdraw-end'].n-events['refused-wet'].n===48&&events['exit-end'].n-events['withdraw-end'].n===67)
 assert(events.returned.n-events['exit-end'].n===286&&loaded.n-events.returned.n===62)
 assert(loaded.phase==='ride'&&events.departed.v<-.1&&r.adjacent.s<78.32&&r.adjacent.center!==r.adjacent.goal.id)
 assert(events.returned.miss<.18&&events.returned.canBoard==='true'&&!events.returned.station)
 assert.deepEqual(r.recovery.map(x=>x.label),['landed','exploring','return'])
 assert(r.recovery.length===3&&r.recovery.every(q=>q.layer==='L0'&&q.region===p.goal.region&&q.deviation<.045))
 if(label==='cue'){
   assert(s<80.76&&events['slow-notice'].notice.includes('请减速'))
   const cue=events['brake-cue'],press=events['braking-north']
   assert(cue.notice.includes('建议制动')&&cue.v>3&&press.n===cue.n+18&&press.command==='COAST'&&press.v>3)
   close(press.prediction,s)
   assert(steps===2876)
 }
 const rows=tsv(label+'-poses.tsv')
 assert(rows.length===172)
 const metrics={}
 for(const [move,len,revision] of [['withdraw',48,2],['exit',62,3],['board',62,4]]){
   const phase=rows.filter(q=>q[0]===move)
   const first=events[move+'-end'].n-len+1
   assert.equal(phase.length,len)
   let previous=move==='board'?r.back:p.seat,root=null,minGap=Infinity,capGap=Infinity,maxDelta=0,maxRoot=0
   for(let j=1;j<=len;j++){
     const [_,tick,k,state,rev,busy,collider,grounded,...numbers]=phase[j-1]
     assert(+tick===first+j-1&&+k===j&&+rev===revision&&+grounded===1)
     const end=move==='exit'&&j===len
     assert(+busy===+!end&&+collider===+end)
     assert.equal(state,end?'walk':j===len?'ride':move==='board'?'board':'exit')
     const [x,y,z,delta,rx,ry,rz,gap,rim,side]=numbers.map(Number)
     const i=move==='board'?62-j:move==='withdraw'?Math.min(j,48-j):j
     const t=Math.min(1,Math.max(0,(i-16)/36)),actual=[x,y,z],foot=move==='board'?r.back:r.landing
     close(dist(actual,p.seat.map((n,m)=>n+(foot[m]-n)*t+(m===1?1.6*t*(1-t):0))),0)
     close(dist(previous,actual),delta)
     assert(delta<.13&&gap>0&&!rim&&!side)
     minGap=Math.min(gap,minGap);maxDelta=Math.max(delta,maxDelta)
     capGap=Math.min(capGap,clearance(p,previous,actual))
     if(root)maxRoot=Math.max(maxRoot,dist(root,[rx,ry,rz]))
     previous=actual;root=[rx,ry,rz]
   }
   assert(capGap>=.010)
   if(move==='exit')close(capGap,p.exit.minimum,.0001)
   metrics[move]={minGap,capGap,maxDelta,maxRoot}
 }
 const walk=tsv(label+'-walk.tsv').map(q=>q.map(Number))
 let last=r.landing,max=0
 for(const [j,[tick,x,y,z,d,ground,cap,busy,board,air]] of walk.entries()){
    assert(tick===events['exit-end'].n+j+1&&ground&&cap&&!busy&&!air)
    const pos=[x,y,z]
    assert(dist(last,pos)<.1);close(dist(pos,r.landing),d);last=pos
    if(tick===events['explore-refuse-far'].n){
       assert(!board&&d>2.94)
       close(d,r.far)
       close(dist(pos,events['explore-refuse-far'].pose),0)
    }
    max=Math.max(d,max)
 }
 close(dist(last,r.back),0)
 assert(walk.length===286&&events['explore-refuse-far'].n>events['exit-end'].n&&events['explore-refuse-far'].n<events.returned.n)
 assert(walk.at(-1)[0]===events.returned.n&&walk.at(-1)[8]&&r.far>2.94)
 close(events.returned.miss,dist(last,r.landing))
 return {s,steps,walk:walk.length,max,miss:events.returned.miss,metrics}
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href)console.log('PASS',audit(process.argv[2]??'cue'))
