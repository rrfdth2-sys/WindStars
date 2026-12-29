// Vite observer only inside the disposable native diagnostic process.
// Surround each complete loop. Never time or replace the individual setter.
const stages128=['indexOn','indexOff','solverOff','solverOn']
const totals128=[]
let now128=null
function begin128(){
  assert(!now128)
  now128=stages128.map(()=>[0,0,0])
}
function finish128(){
  assert(now128)
  totals128.push(now128);now128=null
}
globalThis.__clocks128={
 start(){
  if(!now128)return null
  return [cpu(),performance.now()]
 },
 stop(which,stamp){
  if(!stamp)return
  const elapsed=performance.now()-stamp[1],used=cpu()-stamp[0],row=now128[which]
  row[0]++;row[1]+=elapsed;row[2]+=used
 }
}
const probes128={name:'timed-switch-loops-128',enforce:'pre',transform(source,id){
 const index=id.endsWith('/src/world/sealed-cells.ts')
 if(!index&&!id.endsWith('/src/world/solver-regions.ts'))return null
 const tokens=index?['forIndex(true);','forIndex(false);']:['for(;i<handles.length;i++)set(handles[i],false);','while(i>0)set(handles[--i],true);']
 for(const [i,t]of tokens.entries()){
  assert.equal(source.split(t).length,2,t)
  const k=index?i:i+2
  source=source.replace(t,'{const time128=globalThis.__clocks128.start();'+t+'globalThis.__clocks128.stop('+k+',time128);}')
 }
 return {code:source,map:null}
}}
