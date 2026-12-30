// Appended to the pinned unit host after its digest function. No route replay.
const detail=label.startsWith('D'),meter=require('./meter.node')
const turn=()=>new Promise(ok=>setImmediate(ok))
const baseMemory=()=>[...mem(),process.memoryUsage().heapTotal]
const schedule=()=>read('/proc/thread-self/schedstat','utf8').trim().split(/\s+/).map(Number)
const env=()=>({
 load1:Number(read('/proc/loadavg','utf8').split(' ')[0]),
 cpu:read('/proc/stat','utf8').split('\n').slice(2,4).map(x=>x.trim().split(/\s+/).slice(1,9).map(Number))
})
const before=new Float64Array(12),after=new Float64Array(12)
const left=new Float64Array(12),right=new Float64Array(12)
const flag=s=>{meter(left.buffer,0);gcMark(s)}
globalThis.__tn=cpu
function blank(){
 return {height:0,rule:0,expand:0,write:0,attr:0,scratch:0,
         hMax:0,ruleMax:0,expandMax:0,writeMax:0,attrMax:0,
         samples:0,accepted:0,vertices:0,attrs:0,allocs:0}
}
function decorate(body,b){
 if(!detail)return body
 let s=body
 function insert(x,y){assert.equal(s.split(x).length,2,x);s=s.replace(x,()=>y)}
 insert('    let seed =','    const __d=globalThis.__bins,__t=globalThis.__tn;let seed =')
 if(b)insert('work.data = new Float32Array(capacity * 7);','const __a=__t();work.data = new Float32Array(capacity * 7);__d.scratch=__t()-__a;__d.allocs++;')
 insert('    ) {','    ) { const __pt=__t();')
 const finish='const __pc=__t()-__pt;__d.write+=__pc;__d.writeMax=Math.max(__d.writeMax,__pc);__d.vertices++;'
 if(b)insert('        return;','        '+finish+'return;')
 insert('      sway.push(f);','      sway.push(f);'+finish)
 insert('        y = height(x, z),','        __s=__t(),y=height(x,z),__h=__t(),')
 insert('        p = path(x, z);\n      if (','        p=path(x,z);const __reject=(')
 insert('      )\n        continue;',[
  '      ); const __r=__t(),__cost=__h-__s,__judge=__r-__h;',
  '      __d.samples++;__d.height+=__cost;__d.rule+=__judge;',
  '      __d.hMax=Math.max(__d.hMax,__cost);__d.ruleMax=Math.max(__d.ruleMax,__judge);',
  '      if(__reject)continue;__d.accepted++;const __v=__t();'
 ].join('\n'))
 insert('        point(x, y + h, z, [0.6, 0.8, 0.3], 1, 1);\n      }',
        '        point(x, y + h, z, [0.6, 0.8, 0.3], 1, 1);\n      }\n      const __vc=__t()-__v;__d.expand+=__vc;__d.expandMax=Math.max(__d.expandMax,__vc);')
 insert('      g.setAttribute(key, new T.Float32BufferAttribute(arr, n));',
        '      {const __a=__t(),__buf=new T.Float32BufferAttribute(arr,n),__cost=__t()-__a;__d.attr+=__cost;__d.attrs++;__d.attrMax=Math.max(__d.attrMax,__cost);g.setAttribute(key,__buf);}')
 return s
}
const checks=new Map(),hosts={}
function compare(objects,base,side,work){
 const scope=hosts[side]
 assert.equal(work.data?.byteLength??0,side==='B'?1441440:0)
 assert.equal(scope.scene.children.length-scope.start,7)
 return objects.map((m,i)=>{
  assert.equal(m.parent,scope.scene)
  const attrs=m.geometry.attributes
  assert.deepEqual(Object.keys(attrs),['position','tint','sway'])
  const v=attrs.position.count
  for(const [k,a] of Object.entries(attrs)){
   assert.equal(a.count,v);assert.equal(a.itemSize,k==='sway'?1:3)
   assert.equal(a.array.byteLength,a.array.buffer.byteLength)
   assert.notEqual(a.array.buffer,work.data?.buffer)
  }
  const value=[v*28,digest(m)]
  if(checks.has(base+i))assert.deepEqual(value,checks.get(base+i))
  else checks.set(base+i,value)
  return value
 })
}
function release(objects,side){
 const {scene,start}=hosts[side]
 for(const m of objects){scene.remove(m);m.geometry.dispose()}
 assert.equal(scene.children.length,start)
}
let event=0
function batch(side,group){
 const {tile}=hosts[side],work={},objects=[],rows=[],base=group*7
 const prior=env(),initial=baseMemory()
 const allW=wall(),allC=cpu()
 for(let j=base;j<base+7;j++){
  const [a,b]=keys[j],id=++event,bins=detail?blank():null
  globalThis.__bins=bins
  meter(left.buffer,0)
  const sched=schedule()
  meter(before.buffer,id)
  const w=wall(),start=cpu()
  const obj=tile(a,b,work)
  const end=cpu(),elapsed=wall()-w
  meter(after.buffer,-id)
  const done=schedule()
  meter(right.buffer,0)
  assert(left[2]===639430237&&right[2]===left[2])
  if(detail){
   assert.equal(bins.samples,1560)
   assert.equal(bins.attrs,3)
   assert.equal(bins.vertices,obj.geometry.attributes.position.count)
   assert.equal(bins.allocs,+(side==='B'&&j===base))
   assert(bins.expand>=bins.write)
   for(const k of Object.keys(bins))bins[k]=fix(bins[k])
  }
  const diff=n=>fix(after[n]-before[n])
  rows.push({id,j,cpu:fix(end-start),wall:fix(elapsed),
   user:diff(3),system:diff(4),minor:diff(5),major:diff(6),vol:diff(7),invol:diff(8),
   startCPU:before[9],endCPU:after[9],wait:fix((done[1]-sched[1])/1e3),
   slices:done[2]-sched[2],refL:fix(left[0]),refR:fix(right[0]),
   refLWall:fix(left[1]),refRWall:fix(right[1]),bins})
  objects.push(obj)
 }
 const spanCPU=fix(cpu()-allC),spanWall=fix(wall()-allW),memory=baseMemory(),post=env()
 const values=compare(objects,base,side,work)
 const bytes=values.reduce((n,[b])=>n+b,0)
 if(group===7)assert.equal(bytes,4091724)
 release(objects,side)
 const total=k=>fix(rows.reduce((n,r)=>n+r[k],0))
 return {group,initial,memory,bytes,rows,cpu:total('cpu'),wall:total('wall'),spanCPU,spanWall,prior,post}
}
// Positive and negative retention controls are separate from all timing runs.
function hold(side){
 const {tile}=hosts[side],objects=[],work={}
 for(let j=49;j<56;j++)objects.push(tile(...keys[j],work))
 const values=compare(objects,49,side,work)
 return {side,objects,values,strong:work.data,ref:work.data?new WeakRef(work.data.buffer):null}
}
async function clean(){
 await turn();global.gc();await turn();global.gc();await turn()
 return baseMemory()
}
async function memoryControl(side){
 const initial=await clean(),h=hold(side)
 const held=await clean(),positive=!!h.ref?.deref()
 assert.equal(positive,side==='B')
 h.strong=null
 const dropped=await clean(),stillAlive=!!h.ref?.deref()
 const stable=h.objects.every((m,i)=>digest(m)===h.values[i][1]&&m.parent===hosts[side].scene)
 assert(stable)
 release(h.objects,side);h.objects=null
 const removed=await clean()
 return {side,initial,held,dropped,removed,positive,stillAlive,stable}
}
async function runBrief({mod}){
 const nature=await mod('nature')
 for(const side of ['A','B']){
  const scene=new T.Scene()
  nature['meadow'+side](scene)
  hosts[side]={scene,tile:handles.get(scene),start:scene.children.length}
 }
 const seen=new Set(),windows=[],controls=[]
 const clockTest=[]
 for(let k=0;k<3;k++){
  let sample=0
  for(let n=0;n<5000;n++){const t=cpu();sample+=cpu()-t}
  clockTest.push(fix(sample/5000))
 }
 for(const side of order){
  const id=windows.length+1
  await turn();global.gc()
  const start=baseMemory()
  flag('begin '+id)
  const groups=[batch(side,6),batch(side,7),batch(side,8)]
  flag('end '+id)
  const end=baseMemory()
  global.gc()
  flag('post '+id)
  const post=baseMemory()
  windows.push({id,side,cold:!seen.has(side),start,end,post,groups})
  seen.add(side)
 }
 flag('measured')
 globalThis.__bins=detail?blank():null // Isolate later controls from the final sample.
 for(const side of order.slice(0,2))controls.push(await memoryControl(side))
 assert.equal(checks.size,21)
 flush('window.json',{label,order,clockTest,node:process.version,v8:process.versions.v8,
  three:T.REVISION,windows,controls,geometry:Array.from(checks),events:event})
 flag('done')
}
await withHost(null,null,runBrief,'field')
