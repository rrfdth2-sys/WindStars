// Offline menu contract against both unmodified source modules compiled by the local toolchain.
// Only a minimal button/label DOM. No live page, game world, player, physics or storage.
const {readFileSync:read}=require('node:fs'),{resolve,join}=require('node:path')
const assert=require('node:assert/strict'),{createRequire}=require('node:module')
const {createHash}=require('node:crypto')
const stage=JSON.parse(read(join(__dirname,'stage.json')))
async function load(dir,index){
 const root=resolve(dir),req=createRequire(join(root,'package.json'))
 const path='src/preview/m04-tour/guide.ts'
 assert.equal(createHash('sha256').update(read(join(root,path))).digest('hex'),stage.changed[path][index])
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
const original=await load(process.argv[2],0),candidate=await load(process.argv[3],1)
function tour(make,layer='L0'){
 const notes=[],g=make(()=>layer,{}, {ridge:()=>'',star:()=>false},s=>notes.push(s))
 function menu(p){
  let closed=false
  const list=new El('div')
  g.menu(list,p,()=>{closed=true})
  const panel=list.parts[0]
  const opts=panel.parts.filter(b=>b.onclick)
  const choices=opts.filter(b=>b.text().includes('松岭南站'))
  return {text:panel.text(),has:choices.length>0,start:()=>{assert.equal(choices.length,1);assert(panel.open);choices[0].onclick();assert(closed)}}
 }
 return {g,menu,notes}
}
const p=(x,y,z)=>Object.freeze({x,y,z}),exit=p(-86,9.29404,-87.4347)
const cases=[['L-1',exit],['L-2',exit],['L+2',exit],['L0',p(-86,-9.6,-87.55)],['L0',p(-100.59214,26.19634,-136.9554)],['L+1',p(-86.2454,30.00233,-181.37461)],['L0',p(-94.556,29.057,-194.124)],['L0',p(-86.6,28.6,-184.83)],['L0',p(0,18.3,115)]]
for(const [layer,a] of cases){
 const x=tour(original,layer).menu(a),y=tour(candidate,layer).menu(a)
 assert.equal(y.has,false)
 assert.equal(x.text,y.text)
}
const {g,menu,notes}=tour(candidate)
assert(!tour(original).menu(exit).has)
menu(exit).start()
assert.equal(g.snapshot().leg,'home')
assert.deepEqual([0,1,2,3].map(j=>g.hint(exit,j*Math.PI/2)[0]),['↑','←','↓','→'])
assert.equal(g.hint(p(-86.2454,30,-181.375),0),'偏离步道 · 回原路，勿穿轨')
g.step(p(-85.98,9.65,-92.87),false,0,false)
assert.equal(g.snapshot().index,1)
g.step(p(-85.98,9.65,-92.87),true,0,false)
assert.equal(g.snapshot().index,2)
g.pause();assert(g.active())
g.step(p(-85.98,9.65,-92.87),true,0,true)
assert(!g.active()&&!g.hint(exit,0))
menu(exit).start()
g.step(exit,true,0,false);g.step(p(-86,9.3,-89),true,0,false)
assert(!g.active())
for(const [layer,a] of [['L0',p(-56.48,24.03,-177.92)],['L+1',p(-82.69,33.61,-206.11)],['L0',p(-89.49,29.31,-188.15)]]){
 const t=tour(candidate,layer)
 t.menu(a).start()
 assert(t.g.snapshot().index>1)
 t.g.clear()
 assert(!t.g.active()&&t.menu(a).has)
}
assert.deepEqual(g.snapshot().visited,[])
console.log(JSON.stringify({unchangedMenus:cases.length,middleRejoin:3,yawChecks:4,offRouteNoArrow:true,footRequired:true,rideCancels:true,discontinuityCancels:true,clearAndReopen:true,stampsAdded:0}))
}
check().catch(e=>{console.error(e);process.exitCode=1})
