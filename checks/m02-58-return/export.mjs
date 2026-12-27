// Run this exporter in an isolated directory containing the original diagnostic outputs.
// No private adapters, saves, raw logs, geometry resources or machine paths are exported.
import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const root=resolve(process.argv[2]),src=resolve(process.argv[3]),output=resolve(process.argv[4])
const load=f=>JSON.parse(read(join(root,f)))
const hash=f=>createHash('sha256').update(read(join(root,f))).digest('hex')
const save=(k,s)=>write(join(output,k),s,{flag:'wx'})
const csv=(h,rows)=>[h.split(' '),...rows].map(r=>r.map(q=>typeof q==='number'?+q.toFixed(9):q).join('\t')).join('\n')+'\n'
const near=load('probe/result.json'),pilot=load('pilot/result.json'),apron=load('apron/result.json')
const q=load('probe/field.local.json')
const common=near.stats.source
assert.equal(common,'e455a0a25030079109ea056bdd078e02d4ab746ef02803a4d4d03cd22d8643a2')
for(const v of [near,pilot,apron]){
 assert.equal(v.stats.source,common);assert.equal(v.stats.solves,v.stats.ticks)
 assert.equal(v.stats.legacy,6);assert.equal(v.stats.guard.bufferCount,2)
}
const statuses=['near55','near55b','near55c','near55d'].map((run,i)=>{
 const match=read(join(root,run+'.log'),'utf8').match(/AssertionError \[ERR_ASSERTION\]: foot ([-.\d,]+)/)
 assert(match)
 const [n,x,y,z,grounded,air,overlap]=match[1].split(',').map(Number)
 assert(!grounded&&air&&!overlap)
 return {pace:['0.65 with seam waypoint','0.79','0.7965','0.65 then 0.33 on seam'][i],n,xyz:[x,y,z],grounded,air,overlap}
})
const brief=g=>({stats:g.stats,path:g.go,length:g.rows.reduce((n,r)=>n+r[18],0),grounded:g.rows.filter(r=>r[7]).length,
 air:g.rows.filter(r=>r[8]).length,walk:g.rows.length,reached:g.events.find(e=>e.label==='done'),board:g.events.find(e=>e.label==='board'),exit:g.events.find(e=>e.label==='exit')})
const controls={
 closest:{stats:near.stats,start:near.start,end:near.end,deck:near.stops[2].center,walk:near.path.length,air:near.path.filter(r=>r[7]).length,
  note:'The inactive HUD station field is a hidden service fallback. The chosen owner is empty.'},
 crestHolds:statuses,side:brief(pilot),apron:brief(apron),firstGap:pilot.gaps[0].slice(0,5),lastGap:pilot.gaps.at(-1).slice(0,5),
 diagnosticDigests:Object.fromEntries(['probe','pilot','apron'].map(n=>[n,hash(n+'/result.json')]))}
save('controls.json',JSON.stringify(controls,null,2)+'\n')
save('near.tsv',csv('step x y z inX inZ grounded air climb wet streamed region layer busy',near.path))
save('side.tsv',csv('step leg x y z inX inZ grounded air climb wet wall shape normalY gap streamed active region delta overlap busy',pilot.rows.filter(r=>r[0]>=1530)))
// Reduced survey landmarks in metres. No gameplay meshes or collision bodies.
const norm=x=>+x.toFixed(4),points=[]
for(const k of ['silver-foothills','north-ring','mirror-lake']){
 const e=JSON.parse(read(join(src,'studio/examples/m02/'+k+'.earthwork.json')))
 for(const line of e.strips){
  if(line.stopId?.endsWith('.east-bank'))continue
  const rows=line.rows.filter((v,j)=>j===line.rows.length-1||j%(line.kind==='formation'?7:line.kind==='approach'?3:30)===0)
  const path=rows.map(({left:[x,y,z],right:[a,b,c]})=>[norm((x+a)*.5),norm((z+c)*.5)]).filter(([x])=>x<=44)
  points.push({id:line.id,kind:line.kind,path})
 }
}
const water=[]
for(let i=0;i<q.field[0].length;i+=2){
 const ix=q.field.findIndex(row=>row[i][1])
 if(ix>=0)water.push([-47+i/2,-94+ix/2])
}
const landmark={grid:{x:[-47,44],z:[-94,-60],step:.5,readings:q.field.length*q.field[0].length,wet:q.field.flat().filter(a=>a[1]).length,
  fieldDigest:hash('probe/field.local.json')},water,points,blocker:q.walls.find(([x,z])=>x>14&&x<15&&z< -78)}
assert.equal(landmark.grid.readings,12627);assert(landmark.blocker)
save('landmarks.json',JSON.stringify(landmark)+'\n')

