// Offline, no native binaries, saved game, npm packages or network needed.
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const raw=f=>read(new URL(f,import.meta.url),'utf8')
const json=f=>JSON.parse(raw(f))
const sha=b=>createHash('sha256').update(b).digest('hex')
const xyz=r=>[+r.x,+r.y,+r.z]
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const close=(a,b,t=2e-7)=>assert(Math.abs(a-b)<=t,[a,b,t])
const same=(a,b,t=2e-7)=>close(dist(a,b),0,t)
const walkRegion=([x,y,z])=>Math.hypot(x,z*1.06)+4*Math.sin(x*.08)+3*Math.cos(z*.12)<82?'mirror':'meadow'
const chunk=([x,y,z])=>Math.floor(x/32)+','+Math.floor(z/32)
const compress=values=>values.filter((v,i)=>!i||values[i-1]!==v)
const table=f=>{
 const src=raw(f),[head,...lines]=src.trimEnd().split('\n').map(s=>s.split('\t'))
 assert.equal(new Set(head).size,head.length)
 return {hash:sha(src),rows:lines.map(a=>{
  assert.equal(a.length,head.length)
  return Object.fromEntries(head.map((h,j)=>[h,a[j]]))
 })}
}
const empty='100000010000',berth='100000010010',moving='100000001000',seated='100000001101'
const owner='m02.silver-foothills',station=owner+'.foot'
const expectedRuns={'55':[81.00395234690369,1837,2,89.355219713956],'57':[79.48771019572304,1811,3,87.86405046683238]}
const cargo=(start,end,j)=>{
 const f=Math.min(1,j/60/.52),a=f*f*(3-2*f)
 return start.map((n,i)=>n+(end[i]-n)*a+(i===1?.20*Math.sin(a*Math.PI):0))
}
// Invert the touch gain in controls.ts, then reapply moveStick + simulate
// with a fixed north-facing camera. This checks the range, not a browser event.
function stickRadius(u){
 const m=Math.hypot(...u)
 if(!m)return 0
 assert(m<=1)
 const t=(Math.sqrt(.74**2+1.04*m)-.74)/.52
 const radius=.12+.88*t
 assert(radius>.12&&radius<=1)
 const [x,y]=u.map(n=>n*radius/m)
 const v=Math.min(1,(Math.hypot(x,y)-.12)/.88)
 const k=v*(.74+.26*v)/Math.hypot(x,y)
 same([x*k,y*k],u,1e-12)
 return radius
}
function inspect(id,q,rows){
 const [s,total,transient,reference]=expectedRuns[id],o=q.observation,g=q.stats,events=Object.fromEntries(q.events.map(e=>[e.event,e]))
 const dir='../m02-'+id+'-69/',trip=json(dir+(id==='55'?'native.json':'cue.json'))
 const on=json(dir+'build.json').on,rawStop=trip.events.find(e=>e.name==='returned')
 assert.equal(rawStop.phase,'walk');assert.equal(rawStop.station,'');assert(rawStop.collider&&rawStop.v===0)
 assert.equal(rawStop.n,o.returnedAt);same(rawStop.pose,o.returned);same(trip.back,o.returned)
 close(rawStop.s,s);close(o.s,s)
 assert(g.source===on.source&&g.source===trip.stats.source&&g.web===on.web&&g.files===850&&g.flags===36)
 assert.equal(o.id,id);assert.equal(o.stock[0][0],owner);assert.deepEqual(o.stock[0],[owner,3.6,0,0])
 // 57's prior public evidence rounds numbers to 9 decimals. Runtime requires exact identity.
 for(const [j,v] of trip.others.entries()){
  assert.equal(v[0],o.stock[j+1][0]);same(v.slice(1),o.stock[j+1].slice(1),5.01e-10)
 }
 assert.deepEqual(g.owners,o.stock.map(a=>a[0]));assert(g.guard.bufferCount===2&&g.guard.vehicles===5&&g.guard.lifts===2&&!g.guard.fallbacks)
 assert.equal(g.bodies,1414);assert.equal(g.colliders,21794)
 assert(q.web==='NOT RUN'&&q.android==='NOT RUN'&&q.hardwareFPS==='NOT RUN')
 assert.equal(g.legacy,6);assert.equal(g.saves,8);assert.equal(g.solves,g.ticks);assert.equal(g.ticks,total);assert.equal(q.steps,total)
 assert.equal(rows.length,total-6);assert.equal(g.settle.length,6);assert.equal(o.layer,'L0');assert.equal(o.region,'windstars.base.site.mirror')
 for(const [index,[step,x,y,z,grounded,enabled,air,busy,active]] of g.settle.entries()){
  assert.equal(step,index+1)
  assert(grounded===+(index>=transient)&&air===+(index<transient)&&enabled===1&&!busy&&!active)
  assert(dist([x,y,z],o.returned)<.07)
 }
 same(g.settle[5].slice(1,4),g.origin);close(dist(o.returned,g.origin),o.coldError,1e-10)
 assert(o.coldError<.00005)
 if(id==='55'){
  const prev=json('../m02-55-69/cold.json')
  same(prev.initial,g.origin);close(prev.distance,o.coldError);assert.equal(prev.stockAt,o.stock[0][1])
 }
 assert.equal(o.stops.length,4)
 for(const st of o.stops){
   close(dist(st.deck,g.origin),st.distance)
   assert.equal(st.hasStock,st.id===station)
   close(Math.hypot(st.rail[0]-st.deck[0],st.rail[2]-st.deck[2]),2.02)
 }
 const deck=o.stops[0].deck
 assert.equal(o.stops[0].s,3.6);assert.equal(o.stops[0].id,station)
 assert.equal(o.stops.slice().sort((a,b)=>a.distance-b.distance)[0].title,'镜月北岸站')
 assert(o.marker.title==='银月南麓站'&&!o.marker.travel&&o.marker.layer==='L0'&&o.north==='-Z')
 assert.equal(o.marker.id,'atlas/rail/'+owner+'/'+station)
 same([o.marker.x,o.marker.z],[o.stops[0].rail[0],o.stops[0].rail[2]])
 same(o.shell,[o.marker.x,o.stops[0].rail[1]+.63,o.marker.z])
 same(o.stops[0].deck,[-39.017463767587934,5.9805,-69.82076650547553])
 assert.deepEqual(q.path.at(-1),[deck[0],deck[2]])
 const start=events['off-site-F-refused'],offer=events['first-offer'],end=events.berth,aboard=events.aboard,dismount=events.alighted
 assert.equal(events.cold.n,6);assert.equal(start.n,12);assert(!start.owner&&!start.canBoard&&!start.mounted)
 same(start.xyz,q.start)
 assert.equal(end.n,q.walkEnd);assert.equal(end.n-offer.n,16);assert.equal(aboard.n-end.n,40)
 assert.equal(dismount.n-aboard.n,32);assert.equal(events.settled.n-dismount.n,16);assert.equal(events.settled.n,total)
 assert(end.owner===owner&&end.station===station&&end.notice==='银月南麓站 · 矿车已停稳'&&end.canBoard)
 assert(aboard.owner===owner&&aboard.station===station&&aboard.mounted&&aboard.canExit&&!aboard.canBoard)
 assert(!dismount.mounted&&dismount.canBoard&&events.settled.canBoard&&events.settled.owner===owner)
 same(aboard.xyz,o.seat);same(q.platformFinal,events.settled.xyz)
 close(dist(o.seat,aboard.xyz),q.seatError);assert(dist(q.platformFinal,deck)<.02)
 same(o.seat,[-38.09967551114502,6.4795,-68.01232388367757])
 same(dismount.xyz,[deck[0],deck[1]+.015,deck[2]])
 for(const e of q.events){
  assert(e.stock===3.6&&e.speed===0&&e.legacyChecks===6)
  assert.equal(e.region,'windstars.base.site.'+walkRegion(e.xyz))
  const [x,y,z]=e.xyz,dx=o.marker.x-x,dz=o.marker.z-z,d=Math.round(Math.hypot(dx,dz))
  const bearing=['东','东南','南','西南','西','西北','北','东北'][(8+Math.round(Math.atan2(dz,dx)*4/Math.PI))%8]
  assert.equal(e.bearing,'◆ 银月南麓站 · '+(d<3?'附近':bearing)+' · 直线 '+d+' m')
  if(e.n>6)same(e.xyz,xyz(rows[e.n-7]))
 }
 assert.deepEqual(q.checkpoints.map(c=>c.writes),[1,2,3,4,5,8])
 assert(q.checkpoints.every(c=>c.restoredGap<.1&&c.region==='windstars.base.site.'+rows[c.n-7].region))
 assert.deepEqual(q.checkpoints.map(c=>c.n),[1,2,3,5,7].map(j=>events['leg-'+j].n).concat(total))
 let prev=g.origin,len=0,flat=0,max=0,contacts=0,maxStick=0
 const walk=rows.filter(r=>+r.leg>=0&&+r.leg<=10)
 assert.equal(walk.length,end.n-12)
 assert.deepEqual(['H','P','D'].map(k=>walk.filter(r=>r.support===k).length),[id==='55'?1645:1619,23,69])
 assert.deepEqual(compress(rows.map(r=>+r.leg)),Array.from({length:16},(_,i)=>i-1))
 assert.deepEqual(compress(walk.map(r=>r.support)),['H','P','D'])
 assert.deepEqual(compress(walk.map(r=>r.region)),['mirror','meadow','mirror','meadow'])
 assert.deepEqual(compress(walk.map(r=>r.chunk)),['1,-3','0,-3','-1,-3','-2,-3'])
 assert.deepEqual(Object.keys(q.terrain),compress(walk.map(r=>r.chunk)))
 for(const [j,r] of rows.entries()){
  const n=j+7,pos=xyz(r),leg=+r.leg,u=[+r.inX,+r.inZ],step=dist(pos,prev)
  assert.equal(+r.step,n);assert.equal(+r.solves,n);assert(+r.s===3.6&&+r.v===0&&+r.buffers===2&&+r.fallbacks===0)
  assert(+r.active>0&&+r.active<7784&&+r.colliders>=21000&&+r.colliders<=22500)
  assert.equal(r.streamed,chunk(prev));assert.equal(r.chunk,chunk(pos));assert.equal(r.region,walkRegion(pos))
  assert.equal(+r.owner,+(n>=offer.n))
  const wantedLeg=n<=12 ? -1 : n<=offer.n ? q.path.findIndex((v,k)=>n<=events['leg-'+k].n)
    : n<=end.n ? 10 : n<=end.n+32 ? 11 : n<=aboard.n ? 12 : n<=dismount.n ? 13 : 14
  assert.equal(leg,wantedLeg)
  maxStick=Math.max(maxStick,stickRadius(u))
  assert.equal(r.action,n===7?'F':n===end.n+1?'board':n===aboard.n+1?'KeyF':'-')
  const expected=n<=end.n||n>=dismount.n?'walk':n<end.n+32?'board':n<=aboard.n?'ride':'exit'
  assert.equal(r.phase,expected)
  assert.equal(r.flags,expected==='walk'?(n<offer.n?empty:berth):expected==='ride'?seated:moving)
  const writes=q.checkpoints.slice(0,5).filter(c=>c.n<n).length+Number(n>end.n)+Number(n>=dismount.n)
  assert.equal(+r.writes,writes)
  if(expected==='walk'){
   assert(['H','P','D'].includes(r.support)&&+r.normalY>=.84&&+r.normalY<=1.00001)
   assert(+r.gap>0&&+r.gap<.10&&r.wet==='0'&&r.overlap==='0')
   if(n>=offer.n)assert(r.support==='D'&&dist(pos,deck)<=1.36)
   if(n!==dismount.n){assert(step<.085&&/^\d+$/.test(r.contacts));contacts+=+r.contacts}
   else assert.equal(r.contacts,'')
  }else{
   assert.equal(r.support,'-');assert.equal(r.gap,'');assert.equal(r.normalY,'')
   assert(r.contacts===''&&r.wet===''&&r.overlap==='')
   assert(step<.19)
   if(expected==='board')same(pos,cargo(end.xyz,o.seat,n-end.n))
   if(expected==='ride')same(pos,o.seat)
   if(expected==='exit')same(pos,cargo(o.seat,dismount.xyz,n-aboard.n))
  }
  if(n>12&&n<=end.n){
   assert(leg>=0&&leg<=10)
   len+=step;flat+=Math.hypot(pos[0]-prev[0],pos[2]-prev[2]);max=Math.max(max,step)
  }
  if(leg>=0&&leg<10){
    const a=leg?events['leg-'+(leg-1)].xyz:q.start,[x,z]=q.path[leg],dx=x-a[0],dz=z-a[2],L=Math.hypot(dx,dz)
    assert(n<=events['leg-'+leg].n&&n>(leg?events['leg-'+(leg-1)].n:12))
    const advance=Math.min(L,((prev[0]-a[0])*dx+(prev[2]-a[2])*dz)/L+.65)
    const ax=a[0]+dx*advance/L-prev[0],az=a[2]+dz*advance/L-prev[2]
    const gain=Math.min(leg<6?.79:.62,2*Math.hypot(x-prev[0],z-prev[2]))/Math.hypot(ax,az)
    same(u,[ax*gain,az*gain],2e-6)
  }else same(u,[0,0])
  prev=pos
 }
 close(len,q.walkLength);close(flat,q.flatLength);close(len,reference);assert.equal(contacts,q.contactCount)
 const minNormal=Math.min(...walk.map(r=>+r.normalY)),maxGap=Math.max(...walk.map(r=>+r.gap))
 assert(maxStick<.848)
 return {id,total,settleAir:transient,maxStick:+maxStick.toFixed(6),walk:walk.length,length:+len.toFixed(6),maxDelta:+max.toFixed(6),minNormal,maxGap,offer:offer.n}
}
let bad=0
const controls=[]
for(const id of ['55','57']){
 const q=json('return-'+id+'.json'),t=table('return-'+id+'.tsv'),rows=t.rows
 assert.equal(t.hash,q.trace)
 assert.equal(sha(raw('return-'+id+'.json')),id==='55'?'66181b3a1cbb795b1531c04932e264ebc9641bbcf3ab50e2a78d24c0356b5b30':'6bbc90faa47e4d631efe632e7ab26d23175034aca8663e51c0d1254940c28cd4')
 console.log(inspect(id,q,rows))
 const o=q.observation
 controls.push(q)
 // In-memory counterexamples deliberately bypass file hashes. Each invariant must also fail independently.
 const replace=(step,fields)=>{
  const copy=rows.slice()
  copy[step-7]={...copy[step-7],...fields}
  assert.throws(()=>inspect(id,q,copy))
  bad++
 }
 const b=q.walkEnd
 for(const alteration of [
  {x:'14.5'},{leg:'10'},{contacts:'-'},{step:'251'},{solves:'249'},{inX:'2'},{region:'mirror'},{chunk:'-2,-3'},
  {flags:'010000010000'},{support:'-'},{normalY:'.44'},{gap:'.20'},{wet:'1'},{overlap:'1'},
  {buffers:'1'},{fallbacks:'1'},{owner:'1'},{s:String(o.s)},{v:'.001'},{writes:'1'}
 ])replace(250,alteration)
 replace(7,{action:'-'})
 replace(b,{support:'H'})
 replace(b+1,{action:'-'})
 replace(b+8,{x:String(o.seat[0])})
 replace(b+8,{wet:'0'})
 replace(b+32,{flags:moving})
 replace(b+41,{action:'-'})
 replace(b+72,{support:'-'})
 for(const fn of [c=>c.observation.marker.x+=.25,c=>c.observation.shell[0]+=.001,c=>c.web='passed',c=>c.stats.legacy=5,c=>c.stats.settle[0][4]=1,c=>c.observation.stock[0][1]=o.s,c=>c.events.at(-1).canBoard=false]){
  const c=structuredClone(q);fn(c)
  assert.throws(()=>inspect(id,c,rows));bad++
 }
}
const [a,b]=controls
assert.notEqual(a.stats.source,b.stats.source);assert.notEqual(a.observation.seedHash,b.observation.seedHash)
assert.deepEqual(a.path,b.path);assert.deepEqual(a.terrain,b.terrain)
assert.deepEqual(a.observation.platform,b.observation.platform)
same(a.platformFinal,b.platformFinal)

// Retain the empty-station and side-entry observations as negative controls.
const diagnostic=json('controls.json'),near=table('near.tsv'),side=table('side.tsv')
const environment=json('landmarks.json')
assert.equal(near.hash,'341b5879fb99a7b092472c3bf69c55e2ade4cbc0206fb50ef290cf21a17055cd')
assert.equal(side.hash,'d7f7acd46d9be3ea96df807a1c5a04386edf9f2a6bf5586ab81041ede48a212a')
assert.equal(sha(raw('controls.json')),'643459953d5e1d3092d23ec9b7656b03990142548434a9ca46c0382df05bea43')
assert.equal(sha(raw('landmarks.json')),'4fc7c7016abc245206ad62818ac17ac68ac13f4b0c55e9a7b8b0817450f3f0e5')
assert.equal(sha(raw('route.svg')),'7b20923bef37cd268cf12fca53d549a8fb5ce27e25b2d24ed024e7c915b46f2a')
assert.equal(environment.grid.readings,183*69)
assert.equal(environment.grid.wet,1356)
const {closest,crestHolds,side:cut,apron}=diagnostic
for(const test of [closest,cut,apron]){
 const g=test.stats
 assert.equal(g.source,a.stats.source);assert.equal(g.web,a.stats.web)
 same(g.origin,a.stats.origin);assert.equal(g.ticks,g.solves)
 assert.equal(g.legacy,6);assert.equal(g.guard.bufferCount,2);assert.equal(g.guard.fallbacks,0)
}
for(const pos of [closest.start,closest.end]){
 assert.deepEqual(pos.stock,a.observation.stock)
 assert(!pos.chosen&&!pos.board&&pos.canBoard==='false'&&!pos.panels.length)
}
same(closest.deck,a.observation.stops[2].deck)
close(dist(closest.end.xyz,closest.deck),closest.end.gap)
assert(closest.end.grounded&&!closest.end.stationUse&&closest.end.gap<.09)
assert(near.rows.length===closest.walk&&closest.walk===202&&closest.stats.ticks===closest.walk+6+15)
assert.deepEqual(crestHolds.map(x=>x.n),[273,211,210,295])
assert(crestHolds.every(e=>e.air&&!e.grounded&&!e.overlap&&dist(e.xyz,[37.52,3.74,-64.305])<.03))
for(const [rows,start] of [[near.rows,7],[side.rows,1530]]){
 for(const [i,r] of rows.entries()){
  assert.equal(+r.step,start+i);assert(+r.air + +r.grounded===1&&!+r.wet&&!+r.climb&&!+r.busy)
  assert.equal(r.region,'windstars.base.site.'+walkRegion(xyz(r)))
 }
}
assert.equal(near.rows.filter(r=>+r.air).length,102);assert.equal(closest.air,102)
const gaps=side.rows.filter(r=>+r.air)
assert.equal(gaps.length,8);assert.equal(cut.air,8)
for(const [r,value] of [[gaps[0],diagnostic.firstGap],[gaps.at(-1),diagnostic.lastGap]])same([+r.step,+r.leg,...xyz(r)],value)
assert.equal(+side.rows.at(-1).step,cut.reached.n)
same(xyz(side.rows.at(-1)),cut.reached.p)
assert(cut.length<a.walkLength&&a.walkLength<apron.length)
assert(cut.grounded+cut.air===cut.walk&&apron.walk===apron.grounded&&!apron.air)
assert.deepEqual(apron.path.slice(0,-1),a.path.slice(0,-1))
for(const v of [cut,apron]){
 assert(v.reached.board==='true'&&v.reached.active===owner&&v.exit.board==='true')
 same(v.board.p,a.observation.seat);same(v.exit.p,a.platformFinal)
}
console.log('Controls passed. Empty nearest stop, four crest holds, eight airborne shortcut steps.')
console.log('Route checks passed. Invalid in-memory records rejected:',bad)
