// Offline menu contract against the stock guide and optional tea guide compiled by the local toolchain.
// Only a minimal button/label DOM. No live page, game world, player, physics or storage.
const {readFileSync:read}=require('node:fs'),{resolve,join}=require('node:path')
const assert=require('node:assert/strict'),{createRequire}=require('node:module')
const {createHash}=require('node:crypto')
const stage=JSON.parse(read(join(__dirname,'stage.json')))
async function load(dir,index){
 const root=resolve(dir),req=createRequire(join(root,'package.json'))
 const path='src/preview/m04-tour/'+(index?'tea':'guide')+'.ts'
 if(index)assert.equal(createHash('sha256').update(read(join(root,path))).digest('hex'),stage.changed[path][index])
  const disk=resolve(process.argv[4]),flora=resolve(process.argv[5])
 for(const [path,hash] of [[disk,'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'],[flora,'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c']])
  assert.equal(createHash('sha256').update(read(path)).digest('hex'),hash)
 const env=JSON.parse(read(join(root,'..','result.json'))).observed.effective
 assert.equal(Object.keys(env).length,57)
 const {outputFiles}=await req('esbuild').build({
 define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true','import.meta.env':JSON.stringify({...env,PROD:true,DEV:false})},
 plugins:[{name:'original',setup(build){
   build.onResolve({filter:/^\.\/(districts|surface-flora-compiled)\.json$/},arg=>{
    if(arg.importer.endsWith('/cartography/active.ts'))return {path:arg.path==='./districts.json'?disk:flora}
   })
 }}],entryPoints:[join(root,path)],write:false,format:'cjs',bundle:true,platform:'node',external:['three'],logLevel:'silent'})
 const m={exports:{}}
 require('node:vm').compileFunction(outputFiles[0].text,['module','exports','require'])(m,m.exports,req)
 return m.exports.makeTour
}
class El{
 constructor(tag){this.tag=tag;this.dataset={};this.parts=[];this.textContent=''}
 append(...v){this.parts.push(...v)}
 prepend(...v){this.parts.unshift(...v)}
 text(){return this.textContent+this.parts.map(x=>typeof x==='string'?x:x.text()).join('')}
}
globalThis.document={createElement:t=>new El(t)}
globalThis.location=new URL('https://appassets.androidplatform.net/index.html')

async function check(){
 const root=resolve(process.argv[3]),req=createRequire(join(root,'package.json'))
 const T=req('three')
 const original=await load(process.argv[2],0),candidate=await load(process.argv[3],1)
 const log=[],record=s=>log.push(s)
 const gunzip=require('node:zlib').gunzipSync
 const rows=gunzip(read(join(__dirname,'tea-xyz.csv.gz'))).toString().trim().split('\n').slice(1)
 const coord=row=>{const [n,x,y,z]=row.split(',').map(Number);return {n,x,y,z}}
 const samples=rows.map(coord),start=samples[23],watch=samples.find(p=>p.n===751)
 function setup(factory=candidate,found=true){
   const notes=[],state={level:'L0',found}
   const tour=factory(()=>state.level,{}, {ridge:()=>'',star:()=>false},s=>notes.push(s),()=>state.found)
   function menu(p){
     let closed=0
     const div=new El('div')
     tour.pause();tour.menu(div,p,()=>closed++)
     const tea=div.parts.find(e=>e.dataset.m04Quay),six=div.parts.find(e=>e.dataset.m04Tour)
     assert(six)
     const select=(s,panel=tea)=>{
       const b=panel.parts.filter(t=>t.onclick&&t.text().includes(s))
       assert.equal(b.length,1);b[0].onclick();assert.equal(closed,1)
     }
     return {tea,six,select}
   }
   return {tour,menu,state,notes}
 }
 {
   const a=setup(original),b=setup()
   for(const p of [start,watch,{x:-84,y:10,z:-92},{x:0,y:-12,z:115}]){
     const first=a.menu(p),second=b.menu(p)
     assert.equal(first.six.text(),second.six.text())
     if(p.x<-50||p.y<0)assert(!second.tea)
   }
   b.state.level='L-1';assert(!b.menu(start).tea);b.state.level='L0'
   b.menu(start).select('看茶罐')
   const m=b.menu(start);m.select('风梳双岩',m.six)
   assert.equal(b.tour.snapshot().leg,'meadow')
   assert(!b.menu(start).tea);b.tour.clear()
   record('original menu, layer, height, priority and handover')
 }
 for(const why of ['clear','busy','jump','layer','close']){
   const {menu,tour,state}=setup()
   menu(start).select('看茶罐');assert(tour.active())
   if(why==='clear')tour.clear()
   else if(why==='close')menu(start).select('结束茶棚')
   else{
     if(why==='layer')state.level='L-1'
     tour.step(why==='jump'?watch:start,true,0,why==='busy')
   }
   assert(!tour.active()&&!tour.snapshot().stamped);record(why+' cancels walk')
 }
 const lens=new T.PerspectiveCamera(52,1.6,.01,400)
 lens.position.set(42.6,5,94)
 function aim(z){lens.lookAt(44,4.39,z);lens.updateMatrixWorld(true)}
 const see=(tour,sec,playing=true)=>tour.observe(lens,sec,playing)
 {
   const {menu,tour}=setup()
   menu(watch).select('看茶罐')
   const focus=()=>{for(let j=0;j<6;j++)tour.step(watch,true,0,false)}
   aim(84);focus()
   for(let j=0;j<120;j++)tour.step(watch,true,0,false)
   assert(!tour.snapshot().observed)
   see(tour,4);see(tour,4);assert(!tour.snapshot().observed)
   see(tour,.1,false);see(tour,.1)
   assert(!tour.snapshot().observed)
   aim(120);for(let j=0;j<25;j++)see(tour,.08)
   assert(!tour.snapshot().observed)
   aim(84);tour.pause()
   for(let j=0;j<25;j++)see(tour,.08)
   assert(!tour.snapshot().observed);focus()
   for(let j=0;j<8;j++)see(tour,.04)
   assert(tour.snapshot().observed)
   menu(watch).select('三只');assert(!tour.snapshot().observed)
   assert(!menu(watch).tea.text().includes('一只'))
   record('fixed steps, dt cap, hidden, offscreen, pause, wrong answer resets')
 }
 for(const old of [false,true]){
   const {menu,tour,notes}=setup(candidate,old)
   const m=menu(start);assert.equal(m.tea.text().includes('旧星'),old)
   m.select('看茶罐')
   for(const p of samples.slice(24)){
     tour.step(p,true,0,false)
     if(p.n===751){
       for(let j=0;j<8;j++)see(tour,.04)
       menu(p).select('一只')
     }
     if(!old&&p.n===1122){assert.equal(tour.snapshot().index,14);break}
   }
   assert.equal(!!tour.snapshot().stamped,old)
   assert.equal(notes.some(s=>s.includes('旧星仍在')),old)
   assert.deepEqual(tour.snapshot().visited,[])
   record(old?'old star, return stamp and six visits independent':'cannot progress without actual star')
 }
 console.log(JSON.stringify({scope:'UI contract only. No game world or save.',checks:log},null,1))
}
check().catch(e=>{console.error(e);process.exitCode=1})
