
const cpu=require('./clock.node'),wall=()=>performance.now()*1e3,fix=n=>+n.toFixed(3)
const cameraPin='e0f31be143a0b5cca6d75a3f597927f1dd3e3fc366bdaee44037d43e0cd2de9d'
const once=(s,x,y)=>{assert.equal(s.split(x).length,2,x);return s.replace(x,()=>y)}
let times={},live={},stats={}
function reset(){
 stats={direct:0,masked:0,alloc:0}
 times={}
 for(const k of ['g','u'])times[k]={make:0,build:0,copy:0,attach:0,drop:0,release:0,bytes:0}
}
globalThis.__probeV={
 cpu,capture:(k,m)=>{live[k]=m},
 row:(k,a,b,c,d,mesh,fast,masked)=>{
   const t=times[k];t.make++;t.build+=b-a;t.copy+=c-b;t.attach+=d-c
   const g=mesh.geometry
   t.bytes+=Object.values(g.attributes).reduce((v,x)=>v+x.array.byteLength,0)+(g.index?.array.byteLength||0)
   if(k==='g'){stats.direct+=+!!fast;stats.masked+=+!!masked}
 },
 scratch:()=>{stats.alloc++},
 drop:(k,us)=>{times[k].drop++;times[k].release+=us}
}
const probe={name:'measure-writing',enforce:'pre',transform(source,id){
 const k=id.endsWith('/src/nature.ts')?'g':id.endsWith('/src/eco.ts')?'u':null
 if(!k)return null
 const b=phase==='B'&&k==='g'
 const m=k==='g'?'mesh':'m',t='globalThis.__probeV.cpu()'
 let s=b?here('src/nature.ts'):source
 if(k==='g')assert.equal(sha(source),'5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86')
 s=once(s,'const tiles = new Map<string, T.Mesh>();','const tiles = new Map<string, T.Mesh>(); globalThis.__probeV.capture("'+k+'",tiles);')
 const first=b?'  function tile(a: number, b: number, work?: Work): T.Mesh {':k==='g'?'  function tile(a: number, b: number) {':'  function tile(i: number, j: number) {'
 s=once(s,first,first+' const __begin='+t+';')
 if(b)s=once(s,'new Float32Array(capacity * 7);','new Float32Array(capacity * 7);globalThis.__probeV.scratch();')
 s=once(s,'    let g = new T.BufferGeometry();','    const __done='+t+';let g = new T.BufferGeometry();')
 s=once(s,'    scene.add('+m+');','    const __attach='+t+'; scene.add('+m+');const __end='+t+';globalThis.__probeV.row("'+k+'",__begin,__done,__attach,__end,'+m+','+(b?'!!data':'false')+',!!groups);')
 const label='      if (!'+(k==='g'?'keys.has(k)':'set.has(k)')+') {'
 s=once(s,label,label+' const __drop='+t+';')
 s=once(s,'        tiles.delete(k);','        tiles.delete(k);globalThis.__probeV.drop("'+k+'",'+t+'-__drop);')
 return {code:s,map:null}
}}
