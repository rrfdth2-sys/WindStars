
const cpu=require('./clock.node')
const fix=n=>+n.toFixed(3), wall=()=>performance.now()*1e3
const once=(s,x,y)=>{assert.equal(s.split(x).length,2,x);return s.replace(x,()=>y)}
let times={},live={},epoch=0,debug=null
function reset(){
 times={g:{},u:{},s:{count:0,hit:0,height:0,path:0,filter:0,emit:0}}
 for(const k of ['g','u'])times[k]={make:0,build:0,copy:0,attach:0,drop:0,release:0,bytes:0}
}
globalThis.__kt={cpu,mark:(k,build,copy,attach,n)=>{
 const t=times[k];t.make++;t.build+=build;t.copy+=copy;t.attach+=attach;t.bytes+=n
},drop:(k,us)=>{times[k].drop++;times[k].release+=us},
maps:(k,m)=>{live[k]=m},sample:(h,p,f,e)=>{
 const s=times.s;s.count++;s.height+=h;s.path+=p;s.filter+=f
 if(e!==null){s.emit+=e;s.hit++}
}}

// Private offline compiler. Keep every original branch and random draw, skip vertex output only.
function compiler(s){
 let body=s.slice(s.indexOf('    let seed ='),s.indexOf('    let g = new T.BufferGeometry();'))
 assert(body.includes('for (let i = 0; i < 1560; i++)'))
 body=body.slice(0,body.indexOf('    const pos:'))+
    'const data=new DataView(new ArrayBuffer(1560*12));let count=0; function point(..._args:any[]){}\n'+
    body.slice(body.indexOf('    for (let i = 0; i < 1560; i++)'))
 body=once(body,'      let x = (a + rand())','      const entry=seed>>>0;let x = (a + rand())')
 body=once(body,'      if((import.meta.env.DEV || __WS_PRIVATE_CREEK__))groups?.root(x,z,y);',
   '      data.setUint32(count*12,entry,true);data.setFloat64(count*12+4,y,true);count++;')
 assert(!body.includes('groups')&&!body.includes('scene'))
 return s+'\nexport function __offline(a:number,b:number){\n'+body+'return new Uint8Array(data.buffer,0,count*12);}\n'
}
async function bake(nature,cameraOrigin){
 const {mkdirSync}=require('node:fs')
 const target=join(dir,'staged')
 mkdirSync(target)
 const stamps={},areas=new Set()
 const initial=cameraOrigin[0][0]
 // Cover one cell beyond the spawn window, on both sides of an exact boundary.
 const range=p=>[Math.floor((p-.02)/10),Math.floor((p+.02)/10)]
 for(const x of range(initial[0]))for(const z of range(initial[2])){
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(Math.max(Math.abs(i),Math.abs(j))>=3)
    areas.add((x+i)+','+(z+j))
 }
 let bytes=0
 const t=cpu()
 for(const key of areas){
   const data=nature.__offline(...key.split(',').map(Number))
   const hash=sha(data)
   write(join(target,hash+'.bin'),data)
   stamps[key]=[hash,data.byteLength]
   bytes+=data.byteLength
 }
 const book={source:'5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49',env:'ce58fb639873a53c7ebdc5670906234263a0ed8d9cb401a3faecfc830c25f7a8',cells:stamps}
 write(join(target,'index.json'),JSON.stringify(book))
 const receipt={count:areas.size,bytes,largest:Math.max(...Object.values(stamps).map(x=>x[1])),index:sha(JSON.stringify(book)),buildUs:fix(cpu()-t)}
 flush('bake.json',receipt);console.log('private pilot',receipt)
}
const deferred=new Map(),poses=[]
function snap(i,scene,camera,game,t){
 if(![4,6,12,14,23,49,58,70,114,120,148,166].includes(i))return
 const fr=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const rows=[]
 for(const [,mesh]of live.g){
   const g=mesh.geometry
   if(!fr.intersectsObject(mesh)||!g.drawRange.count)continue
   const {sha}=digestCache.get(g)
   if(!deferred.has(sha))deferred.set(sha,g)
   rows.push([sha,g.drawRange.count])
 }
 const mat=live.g.values().next().value.material
 poses.push({i,rows,time:t,eye:camera.position.toArray(),walker:game.p.toArray(),
   view:camera.matrixWorldInverse.toArray(),projection:camera.projectionMatrix.toArray(),
   vs:mat.vertexShader,fs:mat.fragmentShader})
}
function savePixels(){
 const {mkdirSync}=require('node:fs')
 mkdirSync(local('pixels'))
 for(const [sha,g]of deferred){
  const b=['position','tint','sway'].map(k=>Buffer.from(g.attributes[k].array.buffer))
  write(local('pixels/'+sha+'.bin'),Buffer.concat(b))
 }
 flush('poses-private.json',poses);deferred.clear()
}


const enabled=phase==='b'||phase==='guard'
const stageDir=resolve(dir,'../a/staged')
const ledger={req:0,done:0,ioBytes:0,wrong:0,aborts:0,expired:0,ready:0,hits:0,roots:0,consumed:0,peak:0,bytePeak:0,flight:0,flightPeak:0,late:0,invalid:0,read:0}
const records=[]
let period=0,stamp=null
let slots
function tally(){
 if(!slots)return
 const total=[...slots.values()].reduce((sum,v)=>sum+(v.packet?.byteLength||0),0)
 ledger.peak=Math.max(ledger.peak,slots.size);ledger.bytePeak=Math.max(ledger.bytePeak,total)
 assert(slots.size<=14&&total<=14*18720&&ledger.flight<=4)
}
function enableStage(){
 const fallback=globalThis.fetch,fs=require('node:fs/promises')
 globalThis.fetch=async function(url,opts){
  if(!(url instanceof URL)||!url.pathname.startsWith('/k-roots/'))return fallback(url,opts)
  assert.equal(url.origin,location.origin);assert.equal(opts.cache,'no-store');assert.equal(opts.credentials,'omit')
  const key=url.pathname.slice(9);assert(/^[0-9a-f]{64}\.bin$/.test(key))
  const event={start:period,bytes:0,end:null}
  records.push(event)
  ledger.req++;ledger.flight++;ledger.flightPeak=Math.max(ledger.flightPeak,ledger.flight)
  try{
    const data=await fs.readFile(join(stageDir,key),{signal:opts.signal})
    ledger.ioBytes+=data.length;ledger.done++;event.bytes=data.length
    return new Response(data,{headers:{'content-length':String(data.length)}})
  }catch(e){if(e.name==='AbortError')ledger.aborts++;else ledger.wrong++;throw e}
  finally{ledger.flight--;event.end=period}
 }
}
function stagedSource(){
 const b=read(join(stageDir,'index.json'),'utf8')
 assert.equal(sha(b),'5cfeb79a3e1c800e6af112e2025e539fcf5360afc3e34ca666eb6deedd205f0a')
 let helper=here('src/k-root-preview.ts')
 helper=once(helper,'declare const __PRIVATE_K_ROOTS__:Book|undefined;','const __PRIVATE_K_ROOTS__:Book='+b+';')
 helper=once(helper,'const todo=new Map<string,Job>();','const todo=new Map<string,Job>();globalThis.__kt.open(todo);')
 helper=once(helper,'job.packet=new DataView(data);','{job.packet=new DataView(data);globalThis.__kt.ready();}')
 helper=once(helper,'      return packet;', '      globalThis.__kt.hit(packet);return packet;')
 return once(here('src/nature.ts'),'import { nearRoots } from "./k-root-preview";',helper)
}
Object.assign(globalThis.__kt,{open:m=>{slots=m},ready:()=>{ledger.ready++;tally()},hit:p=>{
 ledger.read++
 if(p){ledger.hits++;ledger.roots+=p.byteLength/12;ledger.consumed+=p.byteLength}
}})

const probe={name:'tile-probe',enforce:'pre',transform(source,id){
 const k=id.endsWith('/src/nature.ts')?'g':id.endsWith('/src/eco.ts')?'u':null
 if(!k)return null
 if(phase==='a' && k==='g')source=compiler(source)
 const m=k==='g'?'mesh':'m'
 const timer='globalThis.__kt.cpu()'
 let s=source
 if(enabled&&k==='g')s=stagedSource()
 s=once(s,'const tiles = new Map<string, T.Mesh>();','const tiles = new Map<string, T.Mesh>(); globalThis.__kt.maps("'+k+'",tiles);')
 const first=k==='g'?'  function tile(a: number, b: number) {':'  function tile(i: number, j: number) {'
 s=once(s,first,first+' const __start='+timer+';')
 s=once(s,'    let g = new T.BufferGeometry();','    const __data='+timer+'; let g = new T.BufferGeometry();')
 s=once(s,'    scene.add('+m+');',
    '    const __attach='+timer+'; scene.add('+m+'); const __end='+timer+';'+
    ' globalThis.__kt.mark("'+k+'",__data-__start,__attach-__data,__end-__attach,'+
    'Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0)+(g.index?.array.byteLength||0));')
 s=once(s,'      if (!'+(k==='g'?'keys.has(k)':'set.has(k)')+') {',
   '      if (!'+(k==='g'?'keys.has(k)':'set.has(k)')+') { const __drop='+timer+';')
 s=once(s,'        tiles.delete(k);','        tiles.delete(k); globalThis.__kt.drop("'+k+'",'+timer+'-__drop);')
 if(phase==='source'&&k==='g'){
  // Deterministic 1/16 subsample for attribution only. Uninstrumented inner loop in A and B.
  s=once(s,'      let x = (a + rand())','      const watch=(i&15)===((a*5+b*7)&15);let x = (a + rand())')
  s=once(s,'        y = height(x, z),','        c0=watch?'+timer+':0,y = height(x, z),c1=watch?'+timer+':0,')
  s=once(s,'        p = path(x, z);','        p = path(x, z),c2=watch?'+timer+':0;')
  s=once(s,'        continue;','       {if(watch)globalThis.__kt.sample(c1-c0,c2-c1,'+timer+'-c2,null); continue;}\n      const c3=watch?'+timer+':0;')
  s=once(s,'    }\n    const __data=', '      if(watch)globalThis.__kt.sample(c1-c0,c2-c1,c3-c2,'+timer+'-c3);\n    }\n    const __data=')
 }
 if(phase==='guard'&&k==='g')s=once(s,'  const crag =','  globalThis.__kt.capture(tile);\n  const crag =')
 return {code:s,map:null}
}}
const digestCache=new WeakMap()
function inspect(scene,camera){
 camera.updateMatrixWorld(true)
 const fr=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const both={}
 for(const [k,span,radius] of [['g',10,3],['u',16,2]]){
  const m=live[k],cx=Math.floor(camera.position.x/span),cz=Math.floor(camera.position.z/span)
  assert.equal(m.size,(2*radius+1)**2)
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++)assert(m.has((cx+i)+','+(cz+j)))
  let bytes=0,triangles=0,seen=0,inside=0,visibleTri=0
  const h=createHash('sha256'),p=createHash('sha256')
  for(const [key,mesh] of m){
   const g=mesh.geometry
   assert.equal(mesh.parent,scene);assert(mesh.visible&&mesh.material.visible)
   let x=digestCache.get(g)
   if(!x){
    const c=createHash('sha256')
    let n=0
    for(const [name,a]of Object.entries({...g.attributes,index:g.index})){
      if(!a)continue
      c.update(JSON.stringify([name,a.itemSize,a.normalized,a.array.constructor.name]));c.update(a.array)
      n+=a.array.byteLength
    }
    x={n,sha:c.digest('hex')};digestCache.set(g,x)
   }
   if(!seen)h.update(JSON.stringify([mesh.material.vertexShader,mesh.material.fragmentShader,mesh.material.side,Object.keys(mesh.material.uniforms)]))
   bytes+=x.n
   const count=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)
   assert.equal(count%3,0)
   triangles+=count/3
   const hit=fr.intersectsObject(mesh)
   if(hit){inside++;visibleTri+=count/3}
   h.update(JSON.stringify([key,x.sha,g.drawRange.start,count,hit,mesh.layers.mask,mesh.renderOrder,mesh.matrixWorld.elements]))
   if(hit)p.update(JSON.stringify([key,x.sha,count]))
   seen++
  }
  both[k]={seen,bytes,triangles,inside,visibleTri,digest:h.digest('hex'),visible:p.digest('hex')}
 }
 return both
}
function meters(){
 const m=process.memoryUsage()
 return [m.rss,m.heapUsed,m.external,m.arrayBuffers]
}
async function run({mod,game,world,phys,hero,zone,canvas,handle:rail,io,scene,camera,lod,eco,grass,book,nature}){
 if(enabled){assert(slots);enableStage()}
 const {step}=await mod('physics')
 assert.equal(step,1/60);assert(!book.data.position&&!book.data.quests.length)
 const {depthRegion}=await mod('world/strata')
 const at=()=>canvas.__p0SealedRead()
 assert.equal(at().total,7784)
 const frames=[],start=game.p.clone()
 const drag=(x,type)=>{canvas['on'+type]({clientX:320+x,clientY:165,pointerId:21,pointerType:'touch',button:0,type})}
 const path=[]
 // Three returns and a separate slow look. Touch axes match the pinned host convention.
 path.push(['cold',0,0],['settle',0,0])
 for(const x of [49,147,49,147,49,147,49,0])for(let h=0;h<2;h++)path.push(['swing',x,0])
 for(let i=0;i<52;i++)path.push(['walk',0,-1])
 for(let i=1;i<=18;i++)path.push(['look',i*9,0])
 for(let i=17;i>=0;i--)path.push(['look',i*9,0])
 for(let i=0;i<12;i++)path.push(['back',0,1])
 path.push(['stop',0,0],['stop',0,0])
 if(phase!=='source'){
   for(let i=0;i<59;i++)path.push(['forward',0,1])
   for(let i=0;i<3;i++)path.push(['rest',0,0])
 }
 const ms=()=>+((performance.now())/1e3).toFixed(3)
 document.getElementById('shake').checked=true
 let stick=0,t=0,moved=0,old=game.p.clone(),previous={},startCamera
 const output={mode:phase,node:process.version,three:T.REVISION,step,frames,inputs:sha(JSON.stringify(path)),quality:2}
 global.gc();output.startMemory=meters()
 rail.updateUI()
 const cameraOrigin=[]
 for(const [name,px,y] of path){
   const i=frames.length,n=['swing','cold','settle'].includes(name)?6:3
   reset()
   period=i
   const current={...ledger}
   if(stick!==y){
    if(stick)io.stick(0,0,'pointerup')
    if(y)io.stick(0,y,'pointerdown')
    stick=y
   }
   drag(px,i?'pointermove':'pointerdown')
   const before=at().steps
   const w0=wall(),a=cpu()
   for(let j=0;j<n;j++)io.simulate(step)
   const b=cpu()
   const dt=step*n;t+=dt
   hero.root.position.lerpVectors(game.prev,game.p,0)
   hero.root.rotation.y=game.yaw
   phys.draw(0)
   io.advance(dt)
   lod(camera,2,!!depthRegion(game.p))
   rail.restoreHero()
   hero.update(dt,t,game.anim,Math.hypot(game.v.x,game.v.z),phys,!game.air,game.traversalAnim,game.motion,0)
   rail.draw(0);rail.updateUI();zone.tick(t,dt)
   const c=cpu(),w1=wall()
   eco(camera.position.x,camera.position.z,2)
   const d=cpu()
   grass(camera.position.x,camera.position.z,2,camera.position.y,camera.zoom)
   const e=cpu(),w2=wall()
   const sealed=at(),actual=sealed.steps-before
   assert.equal(actual,n);assert(!sealed.fallback&&sealed.buffers.every(Boolean)&&sealed.buffers.length===2)
   assert(!rail.busy()&&!rail.mounted()&&phys.capsule.isEnabled())
   tally()
   const state=inspect(scene,camera)
   if(phase!=='source')snap(i,scene,camera,game,t)
   for(const k of ['g','u']){
     let fresh=0
     for(const g of live[k].values())if(!previous[k]?.has(g))fresh++
     assert.equal(fresh,times[k].make)
     assert.equal(times[k].drop,i?fresh:0)
     previous[k]=new Set(live[k].values())
   }
   for(const o of Object.values(times))for(const k of Object.keys(o))o[k]=fix(o[k])
   moved+=Math.hypot(game.p.x-old.x,game.p.z-old.z);old.copy(game.p)
   startCamera??=camera.position.clone()
   const view=camera.position.clone().sub(startCamera).toArray()
   const row={i,name,px,stick:y,n,solved:actual,active:sealed.active,sim:fix(b-a),follow:fix(c-b),eco:fix(d-c),grass:fix(e-d),host:fix(e-a),hostWall:fix(w2-w0),tileWall:fix(w2-w1),times,
      state:sha(JSON.stringify([game.p.toArray(),game.v.toArray(),game.yaw,game.time,phys.grounded,game.motion.age,camera.position.toArray(),camera.quaternion.toArray(),camera.projectionMatrix.elements,sealed.active,sealed.steps])),
      delta:view.map(fix),walk:fix(moved),geo:state,mem:meters()}
   row.staging={started:ledger.req-current.req,hits:ledger.hits-current.hits,roots:ledger.roots-current.roots,ready:ledger.ready,queue:slots?.size??0,pending:ledger.flight,bytes:[...(slots?.values()??[])].reduce((s,v)=>s+(v.packet?.byteLength||0),0)}
   frames.push(row)
   cameraOrigin.push([camera.position.toArray(),camera.quaternion.toArray(),camera.projectionMatrix.toArray()])
   if(phase!=='source')await new Promise(resolve=>setImmediate(resolve))
   if(!i||times.g.make||times.u.make)console.log('event',i,name,px,'new',times.g.make,times.u.make,'ms',fix((e-d)/1000),fix((d-c)/1000),'walk',fix(moved),'seconds',ms())
 }
 drag(0,'pointerup')
 assert(moved>5);assert(!book.data.position)
 output.ledger=ledger
 output.records=records
 output.solved=at().steps;output.moved=fix(moved)
 global.gc();output.endMemory=meters()
 flush('raw.json',output);flush('camera-private.json',cameraOrigin)
 console.log('done',frames.length,output.solved,output.moved,output.endMemory)
 if(phase!=='source')savePixels()
 if(phase==='a')await bake(nature,cameraOrigin)
}

// Offline correctness only. Feed one already verified packet to an isolated tile closure.
// No game, player, controls, camera actions, Rapier or renderer run in this check.
async function allPackets({mod}){
 const nature=await mod('nature')
 const {readFileSync}=require('node:fs')
 const index=JSON.parse(readFileSync(join(stageDir,'index.json'),'utf8'))
 const scene=new T.Scene()
 let one
 globalThis.__kt.capture=fn=>{one=fn}
 nature.meadow(scene)
 assert(one&&slots)
 const h=createHash('sha256')
 let removed=0,roots=0,tiles=0,masked=0,bytes=0,tri=0,disposed=0
 function compare(key,packet,mask){
   const [a,b]=key.split(',').map(Number)
   const reservation=mask?nature.reserveMeadow(scene,{bounds:[a*10,b*10,(a+1)*10,(b+1)*10],
      contains:(x,z,y)=>Math.sin(x*.6+z*.4+y*.1)>0}):null
   reset()
   assert(!slots.size)
   const left=one(a,b)
   slots.set(key,{started:true,packet})
   const right=one(a,b)
   assert(!slots.size)
   assert(left.parent===scene&&right.parent===scene&&left.material===right.material)
   const l=left.geometry,r=right.geometry
   for(const k of ['position','tint','sway']){
     const x=l.attributes[k],y=r.attributes[k]
     assert(x.itemSize===y.itemSize&&x.normalized===y.normalized)
     assert(x.array instanceof Float32Array&&y.array instanceof Float32Array)
     assert.equal(sha(x.array),sha(y.array));h.update(x.array)
     bytes+=x.array.byteLength
   }
   assert.equal(l.index,null);assert.equal(r.index,null)
   const count=l.attributes.position.count
   assert.equal(count%3,0);tri+=count/3
   for(const m of [left,right]){
    m.geometry.addEventListener('dispose',()=>disposed++)
    scene.remove(m);m.geometry.dispose();assert.equal(m.parent,null)
   }
   reservation?.release()
   return count
 }
 for(const [key,[hash,size]] of Object.entries(index.cells)){
   const raw=readFileSync(join(stageDir,hash+'.bin'))
   assert.equal(sha(raw),hash);assert.equal(raw.length,size)
   const packet=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
   tiles++;roots+=size/12
   const count=compare(key,packet,false)
   const kept=compare(key,packet,true)
   assert(kept<=count);if(kept<count)masked++
   removed+=count-kept
 }
 assert.equal(disposed,tiles*4);assert.equal(ledger.hits,tiles*2)
 assert.equal(tiles,70);assert(removed>0&&masked>0)
 const summary={tiles,acceptedRoots:roots,comparisons:tiles*2,readyPackets:ledger.hits,subsetsChanged:masked,removedVertices:removed,disposing:disposed,comparedBytes:bytes,trianglesAcrossTrials:tri,sha:h.digest('hex')}
 flush('correctness.json',summary)
 console.log('all packets',summary)
}

if(phase==='guard')await withHost(null,null,allPackets,'field')
else await withHost(null,null,run,'tour')
