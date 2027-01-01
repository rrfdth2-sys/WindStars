// Controlled equivalence checks on the exact compiled scatter/mask code. No game or browser.
import {readFileSync as read} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {patch,select,stock,candidate} from './candidate.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
const root=process.argv[2],file=join(root,'web/assets/index-xSwoJ4VJ.js')
const original=read(file,'utf8'),revised=patch(original,true)
assert.equal(sha(original),stock);assert.equal(sha(revised),candidate);assert.equal(patch(original),original)
assert.throws(()=>patch(original+' ',true))
assert.equal(spawnSync(process.execPath,['--input-type=module','--check'],{input:revised}).status,0)
const chunk=join(root,'web/assets/three-Bm3G5O4Q.js')
assert.equal(sha(read(chunk)),'95998ba931b5eeeb8eb393d47f3ed414cd408f21d78d30cf77d6551aaeeb94aa')
const T=await import(pathToFileURL(chunk))
const set=(size,hit=false)=>({size,has:()=>hit})
const cases=[[2,-1,49,false,true],[2,-1,49,true,false],[2,-1,48,false,false],[2,-1,0,false,false],
 [2,0,49,false,false],[2,30,49,false,false],[2,-Infinity,49,false,false],[2,NaN,49,false,false],
 [0,-8,49,false,false],[1,-8,49,false,false],[3,-8,49,false,false],[undefined,-8,49,false,false]]
for(const [q,y,n,hit,yes]of cases)assert.equal(select(-144,-87,q,y,set(n,hit)),yes)
assert(!select(NaN,-145,2,-26,set(49))&&!select(-144,Infinity,2,-26,set(49)))
const pick=(s,a,b)=>{
 const i=s.indexOf(a),j=s.indexOf(b,i)
 assert(i>=0&&i===s.lastIndexOf(a)&&j>i);return s.slice(i,j)
}
function run(src,fast){
 let factory=pick(src,'const h3=new WeakMap;function Kh','const f3=')+
    '\n'+pick(src,'function ff(n){','const a1=1/60,hn=U')
 const take='(a=Math.imul(a,1664525)+1013904223>>>0)'
 const entry='return(s,i,a,d=0,r=1)=>'
 assert(factory.includes(take)&&factory.includes(entry))
 factory=factory.replace(take,'track('+take+')').replace(entry,'getTiles(t);'+entry)
 if(fast)factory=factory.replace('if(ws876Fan&&!f){ws876Cluster','if(ws876Fan&&!f){test.fast++;ws876Cluster')
 const seeds=new Uint32Array(7000000)
 let seen=0,tiles,failures=0,depth=0
 const test={fast:0,heights:0,paths:0,reserved:0,cliffs:0,wall:0}
 const scene={items:new Set,add(m){this.items.add(m)},remove(m){this.items.delete(m)}}
 const api={T1:T.S,m1:T.D,o1:T.B,jl:T.F,Cl:T.b,gn:{},P2:{},d5:{},h5:{},Fl:Math.PI,ml:Math.cos,ul:Math.sin,
  f1:Math.hypot,dl:(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),i8:x=>x,
  e1:{cliff(x,z){test.cliffs++;return z-Math.floor(z)<.08}},
  Jh:()=>()=>{test.wall++},xl(x,z){test.heights++;return x< -161?.57:10+Math.sin(x*z*.02)},
  L0(x,z){test.paths++;return 1.44+Math.sin(x+z)*.35},
  b0(x,z){test.reserved++;return x-Math.floor(x)<.06},
  test,getTiles(t){tiles=t},track(u){assert(seen<seeds.length);seeds[seen++]=u;return u}}
 const {update,reserve}=new Function(...Object.keys(api),'n',factory+'\nreturn {update:ff(n),reserve:m=>Kh(n,m)}')(...Object.values(api),scene)
 const rows=[]
 let bytes=0
 function snap(name,receipt=null){
  const h=createHash('sha256')
  let verts=0,active=0
  assert.equal(scene.items.size,tiles.size)
  for(const [key,m]of tiles){
   const g=m.geometry
   assert(scene.items.has(m)&&m.visible&&!m.castShadow&&m.frustumCulled)
   g.computeBoundingSphere()
   h.update(JSON.stringify([key,m.layers.mask,g.drawRange,g.boundingSphere]))
   for(const k of ['position','tint','sway']){
    const a=g.attributes[k].array
    assert(a instanceof Float32Array);h.update(a);bytes+=a.byteLength
   }
   verts+=g.attributes.position.count;active+=g.drawRange.count
  }
  assert(active<=verts&&active%3===0)
  rows.push({name,cells:tiles.size,verts,active,hash:h.digest('hex'),receipt,fast:test.fast,seeds:seen})
 }
 function step(label,x,z,q,y){
  update(x,z,q,y,1);snap(label)
 }
 step('surface',0,115,2,20)
 const bounds=[-159,-99,-151,-91]
 const mask={bounds,contains(x,z,y){depth++;return x+z+y< -239}}
 const before=reserve(mask)
 step('cold-with-existing-mask',-144,-87,2,-7)
 const receipt=before.inspect()
 assert(receipt.length===1&&receipt[0].kept>0&&receipt[0].removed>0)
 assert(!fast||test.fast>0)
 snap('first-receipt',receipt)
 before.release()
 snap('release')
 const clean=rows.at(-1).hash,after=reserve(mask)
 assert.deepEqual(after.inspect(),receipt)
 snap('late-masked',after.inspect())
 after.release()
 snap('restored')
 assert.equal(rows.at(-1).hash,clean)
 assert.throws(()=>reserve({bounds,contains(){failures++;throw Error('late-block')}}),/late-block/)
 snap('throw-preserved')
 assert.equal(rows.at(-1).hash,clean)
 assert.equal(failures,1)
 step('same-tile-up',-144,-87,2,12)
 step('one-column',-134,-87,2,-7)
 step('deep',-144,-142,2,-24)
 step('lowest',-144,-142,0,-24)
 step('medium',-144,-142,1,-24)
 step('full',-144,-142,3,-24)
 step('origin',0,115,2,20)
 return {rows,rng:sha(seeds.subarray(0,seen)),seen,depth,failures,bytes,test}
}
const a=run(original,false),b=run(revised,true)
const normalize=r=>({...r,rows:r.rows.map(({fast,...x})=>x),test:{...r.test,fast:0}})
assert.deepEqual(normalize(a),normalize(b))
assert.equal(a.test.fast,0);assert(b.test.fast>0)
assert.equal(b.rows[0].fast,0)
for(let j=2;j<=8;j++)assert.equal(b.rows[j].fast,b.rows[1].fast)
assert(b.rows[9].fast>b.rows[8].fast)
for(let j=10;j<b.rows.length;j++)assert.equal(b.rows[j].fast,b.rows[9].fast)
console.log(JSON.stringify({scope:'DryBank compiled ff, Ys, Kh and Three. Synthetic field functions, cell windows and mask only.',
 stock,candidate,bytesAdded:Buffer.byteLength(revised)-Buffer.byteLength(original),selectors:cases.length+2,
 equalExceptFastCounter:true,comparison:sha(JSON.stringify(normalize(a))),...b},null,1))
