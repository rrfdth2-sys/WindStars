import {createRequire}from 'node:module'
import assert from 'node:assert/strict'
const n=createRequire(import.meta.url)(process.argv[2])
const us=()=>{const a=process.threadCpuUsage();return a.user+a.system}
function sample(read){
 const b=new Float64Array(50000)
 let prev=read(),wall=performance.now()
 for(let i=0;i<b.length;i++){
   const cur=read()
   b[i]=cur-prev
   prev=cur
 }
 const elapsed=performance.now()-wall
 b.sort()
 return {n:b.length,zero:b.filter(t=>t===0).length,lo:b[0],p50:b[24999],p95:b[47499],max:b[49999],sum:b.reduce((v,t)=>v+t,0),wallMs:elapsed}
}
const nativeNS=sample(n),runtimeUS=sample(us)
let wall=performance.now(),t=n()
Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,20)
const wait={cpuNs:n()-t,wallMs:performance.now()-wall}
assert(nativeNS.p50>0&&nativeNS.lo>=0&&nativeNS.sum/1e6<nativeNS.wallMs+2)
assert(wait.cpuNs<wait.wallMs*500000)
console.log(JSON.stringify({version:process.version,arch:process.arch,platform:process.platform,nativeNS,runtimeUS,wait},null,1))
