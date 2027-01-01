// Read-only attribution of the initial failed rail-only contact samples.
// Run only the exact main-side prefix in turnout.mjs. The strict original gate and file remain unchanged.
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync}from 'node:fs'
import {join}from 'node:path'
const u=new URL('./turnout.mjs',import.meta.url),dir=process.argv[5],base=JSON.parse(readFileSync(join(dir,'turnout.json')))
const emit=[],traces={A:[],B:[]},hash=b=>createHash('sha256').update(b).digest('hex')
globalThis.__walkDetail=(mode,idx,i,c,p,d,g,info)=>{
 const a=traces[mode][idx]??=[]
 a.push([i,c,p.toArray(),[d.x,d.y,d.z],g,info])
}
globalThis.__mainTrace=(mode,walk)=>{
 assert.deepEqual(walk,base[mode].walk.slice(0,3))
 emit.push([mode,walk.map(x=>x.path)])
}
const hooks=registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==u.href)return got
 assert.equal(hash(got.source),'8c9e14a077b0ed51c0cc21e7e965039b0005037df537c1d71d1e61baad1038f1')
 let s=Buffer.from(got.source).toString()
 const until=s.indexOf("\n support('main');")
 assert(until>0)
 s=s.slice(0,until)+"\n support('main');globalThis.__mainTrace(mode,summary.walk);w.free();}\nawait run('A',base);await run('B',candidate);\n"
 const k='body.setNextKinematicTranslation(now.add(d));'
 assert.equal(s.split(k).length,2)
 s=s.replace(k,`
 const info=[];
 for(let z=0;z<k.numComputedCollisions();z++){
   const ev=k.computedCollision(z),id=ev?.collider&&names.get(ev.collider.handle);
   info.push([id??'other',ev?.normal1?.y??null,ev?.witness1?.y??null])
 }
 globalThis.__walkDetail(mode,summary.walk?.length??0,i,progress,now,d,grounded,info);
 `+k)
 return {...got,source:s}
}})
await import(u.href);hooks.deregister()
const summary={confirm:emit}
assert.equal(emit.length,2)
function summarize(rows){
 const ids={},last={},normals=[],all=[]
 for(const [i,s,p,d,g,hits]of rows)for(const [id,y,wy]of hits){
   ids[id]=(ids[id]??0)+1
   if(i>=rows.length-10)last[id]=(last[id]??0)+1
   normals.push(y)
   if(Math.abs(y)<.56&&wy>p[1]-.86+.32)all.push([i,id])
 }
 return {n:rows.length,ids,last10:last,normals:normals.length?[Math.min(...normals),Math.max(...normals)]:null,wallCriterion:all.length,final:rows.at(-1).slice(0,5)}
}
for(let j=0;j<3;j++){
 const a=traces.A[j],b=traces.B[j]
 const first=a.findIndex((v,i)=>JSON.stringify(v)!==JSON.stringify(b[i]))
 const divergence=a.findIndex((v,i)=>JSON.stringify(v.slice(0,5))!==JSON.stringify(b[i].slice(0,5)))
 summary[['forced','left','right'][j]]={A:summarize(a),B:summarize(b),first,divergence}
}
writeFileSync(join(dir,'contacts.json'),JSON.stringify(summary,null,1)+'\n',{flag:'wx'})
console.log('same motion records',summary.confirm.length,'right',summary.right.A.last10,'forced',summary.forced.divergence)
