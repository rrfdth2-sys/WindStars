// Compare the new private build to archived 55 (native) and 56 (touch).
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {audit,site,clearance} from './verify-native.mjs'
const raw=f=>read(new URL(f,import.meta.url),'utf8')
const json=f=>JSON.parse(raw(f))
const table=f=>raw(f).trimEnd().split('\n').slice(1).map(row=>row.split('\t'))
const dist=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]))
const near=(a,b,eps=1e-7)=>assert(Math.abs(a-b)<=eps,[a,b])
const r=json('legacy.json'),old=json('../m02-55-69/native.json'),web=json('../m02-56-69/touch.json')
const info=audit('legacy',r)
assert.equal(r.steps,3394)
assert.deepEqual(r.others.map(q=>q[0]),old.others.map(q=>q[0]))
assert(web.status==='PASS'&&web.web===json('../m02-55-69/build.json').on.web&&web.viewport.width===844&&web.viewport.height===390)
const e=Object.fromEntries(r.events.map(q=>[q.name,q]))
const ref=old.events.find(q=>q.name==='parked-north')
const t=web.events.find(q=>q.name==='stable0')
assert.equal(e['parked-north'].n,ref.n);near(info.s,ref.s)
assert.equal(e['reverse-dwell'].command,'DWELL')
assert(e['reverse-dwell'].v===0&&e['reverse-dwell'].s===info.s&&e['reverse-dwell'].arm==='brake')
assert(e['reverse-cue-lower'].v<0&&e['reverse-cue-lower'].notice.includes('建议制动'))
const compare=(file,ref,cols)=>{
 const a=table(file),b=table(ref)
 assert.equal(a.length,b.length)
 let max=0
 for(let j=0;j<a.length;j++)for(const [k,m] of cols.entries()){
    const x=a[j][k],y=b[j][m]
    if(isFinite(+x)&&isFinite(+y)){near(+x,+y);max=Math.max(max,Math.abs(x-y))}
    else assert.equal(x,y)
 }
 return [a.length,max]
}
assert.deepEqual(raw('../m02-55-69/poses.tsv').split('\n')[0].split('\t').slice(20),['vertexGap','inRim','inSide'])
const samePose=compare('legacy-poses.tsv','../m02-55-69/poses.tsv',[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,20,21,22])
const sameWalk=compare('legacy-walk.tsv','../m02-55-69/walk.tsv',Array.from({length:10},(_,i)=>i))
assert.deepEqual(r.extra.map(q=>q.name),['near56','lower'])
const loops=r.extra.map((it,index)=>{
 const {name,probe:p,baseRev,back,landing}=it
 const rows=table(it.table),parked=e['parked-'+name],end=e['board-'+name]
 assert(rows.length===138&&end.n===parked.n+138&&p.s===parked.s&&end.s===p.s)
 assert(parked.v===0&&parked.arm==='brake'&&parked.command==='PARK'&&parked.rev===baseRev)
 assert(it.near==='owner'&&end.phase==='ride'&&end.rev===baseRev+2&&end.v===0)
 assert(!parked.station&&!end.station&&parked.notice.includes('点下车检查'))
 assert(baseRev===4+2*index&&parked.owner===r.stats.owners[0]&&end.owner===parked.owner)
 assert(parked.reason==='BRAKE'&&end.reason==='BRAKE'&&!parked.block&&!end.block)
 near(dist(parked.pose,p.seat),0)
 near(dist(end.pose,p.seat),0)
 near(dist(e['exit-'+name].pose,landing),0)
 near(dist(e['ready-'+name].pose,back),0)
 near(dist(landing,site(p)),0)
 assert(dist(landing,back)<.18)
 if(index===0){
   assert(Math.abs(p.s-t.train[1])<.00001&&dist(p.seat,t.actor)<.00001)
 }else assert(p.s>=78.32&&p.s<78.70)
 let last=p.seat,exit=Infinity,board=Infinity,maxDelta=0
 for(const [i,line] of rows.entries()){
   const [n,s,v,phase,rev,busy,cap,ground,x,y,z]=line
   const j=i+1,foot=j>=62&&j<=76,returning=j>76
   const pos=[+x,+y,+z]
   near(+s,p.s)
   assert(+n===parked.n+j&&+v===0&&+rev===baseRev+(returning?2:1)&&+ground===1)
   assert(+busy===+!foot&&+cap===+foot)
   assert.equal(phase,foot?'walk':returning?j===138?'ride':'board':'exit')
   maxDelta=Math.max(maxDelta,dist(pos,last))
   if(!foot||j===62){
     const fraction=Math.max(0,Math.min(1,((returning?138-j:j)-16)/36))
     const target=returning?back:landing
     near(dist(pos,p.seat.map((a,k)=>a+(target[k]-a)*fraction+(k===1?1.6*fraction*(1-fraction):0))),0)
     if(returning)board=Math.min(board,clearance(p,last,pos))
     else exit=Math.min(exit,clearance(p,last,pos))
   }else assert(dist(pos,landing)<.18)
   last=pos
 }
 assert(exit>=.01&&board>=.01&&maxDelta<.13)
 near(exit,p.exit.minimum,.0001)
 return {name,s:p.s,exit,board,maxDelta,miss:dist(landing,back)}
})
// Cross-check the *exact* archived touch position and both feet against the
// 57 geometric bounds. This does not give the historical frame live permission.
const exact56=(()=>{
 const part=web.events.find(q=>q.name==='final-park')
 const tangent=t.actor.map((x,i)=>(x-part.actor[i])/(t.train[1]-part.train[1]))
 near(dist(tangent,[.7852208849285017,0,.6192157635849567]),0)
 const left=[tangent[2],0,-tangent[0]]
 const rail=t.actor.map((n,i)=>n+.18*tangent[i]-(i===1?.999:0))
 const rim=rail.map((n,i)=>n+.58*left[i]+(i===1?1.01:0))
 const {probe:p,landing}=r.extra[0]
 const shift=t.train[1]-p.s
 const move=a=>a.map((n,i)=>n+tangent[i]*shift)
 near(dist(move(p.rail),rail),0)
 near(dist(move(p.rim),rim),0)
 const frames=['touch-3.tsv','touch-4.tsv'].flatMap(f=>{
   const path='../m02-56-69/'+f
   assert.equal(createHash('sha256').update(raw(path)).digest('hex'),web.frames[f])
   const header=raw(path).split('\n')[0].split('\t')
   return table(path).map(row=>Object.fromEntries(header.map((h,i)=>[h,row[i]])))
 })
 const crossing=(kind,rev)=>{
   const rows=frames.filter(q=>q.phase===kind&&+q.revision===rev)
   assert(rows.length===10&&rows.every(q=>Math.abs(q.s-t.train[1])<1e-7&&+q.v===0&&+q.busy===1&&!+q.capsule))
   const row=kind==='exit'?rows.at(-1):rows[0]
   const foot=[+row.x,+row.y,+row.z]
   let a=t.actor,gap=Infinity
   for(let i=1;i<=36;i++){
     const u=i/36
     const b=t.actor.map((n,k)=>n+u*(foot[k]-n)+(k===1?1.6*u*(1-u):0))
     gap=Math.min(gap,clearance({rail,rim},a,b))
     a=b
   }
   assert(gap>=.010)
   return {foot,gap}
 }
 const down=crossing('exit',2),up=crossing('board',3)
 const anchorDelta=dist(down.foot,move(landing)),miss=dist(up.foot,down.foot)
 assert(anchorDelta<.00001&&miss<.18)
 near(down.gap,.121693,.000002)
 near(up.gap,.121728,.000002)
 return {s:t.train[1],anchorDelta,miss,exit:down.gap,board:up.gap}
})()
assert.equal(createHash('sha256').update(raw('planner.json')).digest('hex'),r.plannerHash)
const checks=json('planner.json')
assert.deepEqual(checks.map(x=>x.s),[info.s,...loops.map(y=>y.s)])
for(const run of checks){
 assert(!run.error&&run.unchanged&&!run.adjacentRay.terrain&&run.adjacentRay.hit&&run.adjacentRay.shapeType===6)
 const tests=run.tests
 assert.deepEqual(tests.map(q=>q.name),['baseline','stale','missing-chunk','wet','claim-busy','adjacent','support-lost',
   'perimeter','wrong-level','wrong-region','indoor','restore','car','trail-hole','trail-out','trail-back','exit','return',
   'trail-closed','trapped'])
 const row=Object.fromEntries(tests.map(q=>[q.name,q]))
 assert(tests.slice(1,18).every(q=>!q.planned))
 for(const i of [0,18,19])assert(tests[i].planned&&tests[i].rays===578&&tests[i].car===2&&tests[i].foot===32&&tests[i].flight===72)
 assert(row.adjacent.rays===1&&row.perimeter.rays===18&&row['trail-hole'].rays===500)
 assert(row['trail-out'].foot===29&&row['trail-back'].foot===32&&row.exit.flight===39&&row.return.flight===48)
 const late=row['trail-closed'],wait=row.trapped
 assert(!late.wait&&late.changedAt===62&&late.next===60&&late.returned)
 assert(wait.wait&&wait.changedAt===25&&wait.next===24&&wait.returned)
}
console.log('PASS',JSON.stringify({info,samePose,sameWalk,loops,exact56,offset56:loops[0].s-t.train[1],plannerCases:checks.length*20},null,2))
