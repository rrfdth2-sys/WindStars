// Appended to the original field adapter by dom.py. Test objects are value snapshots only.
// No actor, save, boot, render loop, input, or physics step is created in this projection.
await withHost(null,null,async({mod,T})=>{
 const {pool}=await mod("cartography/water/map")
 const {siteAt,insideVault}=await mod("cartography/water/discovery")
 const {depthRegion}=await mod("world/strata")
 const {Adventure}=await mod("game")
 const readRise=Object.getOwnPropertyDescriptor(Adventure.prototype,'ascendInWater').get
 const rows=JSON.parse(here('frames.json')),meta={}
 const project=(tag,expected)=>{
  const src=here(tag+'.ts')
  assert.equal(sha(src),expected)
  const between=(start,end,from=0)=>{
   const a=src.indexOf(start,from),b=src.indexOf(end,a)
   assert(a>=0&&b>a);return src.slice(a,b)
  }
  const frame=src.indexOf('    frame++;\n    ')
  assert(frame>0)
  const parts=[between('    frame++;','    {\n      const inCourt',frame).slice('    frame++;'.length),
   between('      const wet=game.swim?', '      el("read").textContent',frame),
   between('    el("run").textContent =','    let near =',frame),
   between('    const diveHint =','    near = androidPreviewScope',frame),
   between('    if (!androidPreviewScope&&diveHint)','    el("perf").hidden',frame)]
  const joined=parts.join('\n')
  assert.equal(joined.split('game.ascendInWater').length,2)
  const cp=ts.transpileModule(joined,{compilerOptions:{target:ts.ScriptTarget.ES2022},reportDiagnostics:true})
  assert.equal(cp.diagnostics?.length??0,0)
  const fn=new Function("game","p","mobile","lens","layer","el","pool","siteAt","insideVault","androidPreviewScope","underground","near",cp.outputText)
  meta[tag]={main:expected,slices:parts.map(sha)}
  // Persistent, distinct document nodes per arm to catch stale text from a prior sample.
  const ids=['run','jump','en','route','context']
  for(const key of ids){const e=document.createElement('button');e.id=tag+key;document.body.append(e)}
  const el=id=>document.getElementById(tag+id)
  return ({xyz,swim,time=0,mobile=true,lens=false,fly=false,scope=false})=>{
   const p=Object.freeze(new T.Vector3(...xyz)),layer=depthRegion(p)||'L0'
   const snapshot=Object.freeze({p,time,swim,fly})
   let reads=0
   const view=Object.freeze({...snapshot,get ascendInWater(){reads++;return readRise.call(snapshot)}})
   el('route').textContent='(navigation)'
   el('context').textContent=''
   fn(view,p,mobile,lens,layer,el,pool,siteAt,insideVault,scope,layer!=='L0','')
   assert.equal(reads,lens||fly?0:1)
   const out=Object.fromEntries(ids.map(k=>[k,el(k).textContent]))
   return {...out,hidden:el('context').hidden,reads}
  }
 }
 const A=project('A','e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289')
 const B=project('B','b919021bd04bcb22ada3a72ddd716d40c4b0c2fecc86eedc991a07551d7bb844')
 const pairs=[]
 for(const x of rows){
  const swim=x.level.includes('潜深'),arg={xyz:x.p,swim,time:x.step/60}
  const a=A(arg),b=B(arg)
  assert.deepEqual([a.run,a.jump,a.en],[x.swim,x.rise,x.level])
  assert.deepEqual([b.run,b.jump,b.en],[x.swim,x.rise,x.level])
  assert.equal(a.route,swim?x.guide:'(navigation)')
  if(!swim)assert.deepEqual(a,b)
  if(swim)assert.equal(b.route,x.rise==='升'?x.guide:'按住潜水下潜')
  assert.deepEqual([a.context,a.hidden],[b.context,b.hidden])
  pairs.push([x.step,a.run,a.jump,a.en,a.route,b.route])
 }
 const point=(name,xyz,swim,more={})=>{
  const p=new T.Vector3(...xyz),col=pool(p),arg={xyz,swim,...more}
  if(swim)assert(col,name)
  const a=A(arg),b=B(arg)
  for(const k of ['run','jump','en','reads','hidden'])assert.equal(a[k],b[k],name)
  assert(![b.route,b.context].some(t=>t.includes('上浮'))||b.jump==='升',name)
  return {name,...arg,body:col?.body.id??null,layer:depthRegion(p)||'L0',nearby:siteAt(p)?.title??null,vault:insideVault(p),a,b}
 }
 const threshold=d=>[22.44719886779785,-d,49.84538269042969]
 const tests=[
  point('dry',[22.364,.799,59.364],false),
  point('below',threshold(1.019),true),
  point('equal',threshold(1.02),true),
  point('above',threshold(1.021),true),
  point('reverse',threshold(1.019),true),
  point('keyboard-shallow',threshold(.88),true,{mobile:false}),
  point('keyboard-deep',threshold(1.25),true,{mobile:false}),
  point('shallow-site',[16,-.75,53],true),
  point('deep-site',[20,-6.9,38],true),
  point('vault',[22,-8.8,24.5],true),
  point('gallery-dry',[-144,-25.9,-147],false),
  point('gallery-wet',[-144,-27.8,-166],true),
  point('gallery-keyboard',[-144,-25.9,-147],false,{mobile:false}),
  point('gallery-hidden',[-144,-27.8,-166],true,{scope:true}),
  point('echo',[-77,-29.35,-175],true),
  point('lens',threshold(.78),true,{lens:true}),
  point('flight',[22,16,59],false,{fly:true}),
  point('ashore',[22.23,.21,58.21],false)]
 assert.equal(localStorage.length,0)
 flush('projection.json',{kind:'Read-only value replay. No live device, actor or solver.',meta,pairs,tests})
},'field')
