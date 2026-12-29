// Passive labels at the original query pipeline. The recorded step excludes buttons outside tick().
let n129=0
const builds129=[],sites129=[]
function traceBegin129(n){n129=n;builds129.push([])}
function traceEnd129(){n129=0}
function trace129(w){
 Error.stackTraceLimit=52
 const q=w.queryPipeline,f=q.update
 q.update=function(...args){
  if(n129){
   const stack=new Error().stack.split('\n').filter(line=>line.includes('/coach/src/'))
   .map(line=>line.replace(/^ +at /,'').replace(/(?:file:)?[^(\s]*\/coach\/src\//,'').replace(/:\d+\)?$/,')').replace(/\?[^:]+:/,':')).slice(0,24)
   const frames=stack.join(' > ')
   if(!sites129.includes(frames))sites129.push(frames)
   builds129[n129-1].push(sites129.indexOf(frames))
  }
  return f.apply(this,args)
 }
}
