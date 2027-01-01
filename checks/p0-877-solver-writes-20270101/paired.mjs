// Spawn two separate, serially scheduled test worlds. Only one is allowed
// an active callback at any point. No browser, real save directory or network.
import end from './warm-end.mjs'
import {fork,execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {freemem} from 'node:os'
const [root,three,helper,A,B]=process.argv.slice(2).map(s=>resolve(s))
const scripts=dirname(fileURLToPath(import.meta.url)),src=readFileSync(join(scripts,'travel.mjs'),'utf8')
const prefix=src.split(" await frame('meadow-idle','meadow',true)");assert.equal(prefix.length,2)
const child=prefix[0]+end
const childFile=join(root,'entry.mjs')
assert(freemem()>3.4*2**30)
writeFileSync(childFile,child,{flag:'wx'})
execFileSync(process.execPath,['--check',childFile])
copyFileSync(join(scripts,'evidence.mjs'),join(root,'evidence.mjs'))
let workers=[],order=[]
function listener(p){
 const data=[],errs=[];let resolve,reject,done=false
 p.on('message',item=>{if(item==='finished')done=true;if(resolve){const r=resolve;resolve=reject=null;r(item)}else data.push(item)})
 const failure=e=>{errs.push(e);if(reject)reject(e)}
 p.on('error',failure);p.on('exit',n=>{if(n!==0||!done)failure(Error('child exit '+n))})
 return ()=>{if(errs.length)throw errs[0];if(data.length)return data.shift();assert(!resolve);return new Promise((r,j)=>{resolve=r;reject=j})}
}
async function spawn(label,app){
 const dir=join(root,label);mkdirSync(dir);copyFileSync(join(root,'dom.json'),join(dir,'dom.json'))
 const proc=fork(childFile,[dir,three,helper,dir,app,label],{cwd:dir,env:{...process.env,HOME:dir,TMPDIR:dir},
  execArgv:['--max-old-space-size=2700','--v8-pool-size=1'],stdio:['ignore','inherit','inherit','ipc']})
 const next=listener(proc);workers.push(proc)
 return {proc,label,next,tag:await next()}
}
async function run(){
 const a=await spawn('A1',A),b=await spawn('B',B)
 for(let i=0;i<53;i++){
  assert.equal(a.tag,b.tag)
  if(a.tag==='finished')break
  const queue=i%2?[b,a]:[a,b]
  order.push([a.tag,...queue.map(x=>x.label)])
  for(const x of queue){x.proc.send(x.tag);x.tag=await x.next()}
 }
 assert.equal(a.tag,'finished');assert.equal(order.length,49)
 const get=x=>JSON.parse(readFileSync(join(root,x.label,'warm.json')))
 const q=get(a),r=get(b)
 const normal=v=>v.frames.map(({window,restored,...frame})=>frame)
 assert.deepEqual(normal(q),normal(r));assert.deepEqual(q.actions,r.actions)
 assert.deepEqual(q.solves.map(x=>x.slice(0,3)),r.solves.map(x=>x.slice(0,3)))
 assert(r.frames.every(f=>!f.window.borrow&&f.window.armed&&!f.window.failed&&!f.window.bypass))
 const sum=x=>createHash('sha256').update(x).digest('hex')
 const result={source:sum(child),order,frames:q.frames.length,steps:q.steps.length,solves:q.solves.length,actionHash:sum(JSON.stringify(q.actions)),stateHash:sum(JSON.stringify(normal(q)))}
 writeFileSync(join(root,'order.json'),JSON.stringify(result)+'\n',{flag:'wx'})
 console.log('complete',q.frames.length,q.steps.length,q.solves.length,result.stateHash)
}
run().catch(e=>{for(const p of workers)if(p.exitCode===null)p.kill();console.error(String(e.stack||e).slice(0,1000));process.exitCode=1})
