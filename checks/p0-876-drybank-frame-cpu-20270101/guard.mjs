// Accounting-free correctness fixture with the exact minified release's Scene/Group/Mesh.
import {resolve} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {prepare} from './axis.mjs'
const file=resolve(process.argv[2],'web/assets/three-Bm3G5O4Q.js')
const sha=s=>createHash('sha256').update(s).digest('hex')
const source=sha(readFileSync(file))
assert.equal(source,'95998ba931b5eeeb8eb393d47f3ed414cd408f21d78d30cf77d6551aaeeb94aa')
const {w:Scene,G:Group,b:Mesh}=await import(file)
function fixture(){
 const scene=new Scene(),p=new Group(),a=Array.from({length:64},()=>new Mesh())
 scene.add(p);p.add(...a)
 for(let i=0;i<8;i++)a[i].position.set(i/7,-i/3,i/17)
 scene.updateMatrixWorld()
 return {scene,p,a}
}
const A=fixture(),B=fixture(),x=prepare(B.scene)
assert.equal(x.snap().matches,64)
const stock=B.p.updateMatrixWorld
assert.equal(x.install(),false);assert.equal(B.p.updateMatrixWorld,stock)
assert.equal(x.install(true),true);assert.notEqual(B.p.updateMatrixWorld,stock)
const cases=[]
function test(name,fn=()=>{},force=false){
 const before={...x.counts}
 for(const w of [A,B]){fn(w);w.scene.updateMatrixWorld(force)}
 const snapshot=world=>{
  const m=[],flags=[]
  world.scene.traverse(o=>{
   m.push(...o.matrix.elements,...o.matrixWorld.elements)
   flags.push([o.type,o.visible,o.matrixAutoUpdate,o.matrixWorldAutoUpdate,o.matrixWorldNeedsUpdate,o.children.length])
  })
  return {m,flags}
 }
 const a=snapshot(A),b=snapshot(B)
 assert.deepEqual(a,b,name)
 const fast=x.counts.fast-before.fast,slow=x.counts.slow-before.slow,full=x.counts.parentSlow-before.parentSlow
 cases.push({name,objects:a.flags.length,fast,slow,full,sha:sha(Buffer.from(new Float64Array(a.m).buffer)),flags:sha(JSON.stringify(a.flags))})
}
test('ordinary')
test('bypass-owner-position',({a})=>a[3].position.set(-201.75,2.8,0))
test('negative-zero',({a})=>a[3].position.set(-0,-0,-0))
test('tiny-and-large',({a})=>a[3].position.set(Number.MIN_VALUE,Number.MAX_VALUE,-Number.MIN_VALUE))
test('not-finite',({a})=>a[3].position.x=Infinity)
test('restore-position',({a})=>a[3].position.set(0,0,0))
test('matrix-scribble',({a})=>{a[2].matrix.elements.fill(71);a[3].matrixWorld.elements.fill(-22);a[4].matrixWorldNeedsUpdate=true})
test('hide-and-move',({a})=>{a[5].visible=false;a[5].position.x=-13})
test('show-rotate',({a})=>{a[5].visible=true;a[5].rotation.y=0.31})
test('q-minus-zero',({a})=>a[6].quaternion.set(-0,0,0,1))
test('mirror-scale',({a})=>a[7].scale.set(-2,1,1))
test('local-manual',({a})=>{a[8].matrixAutoUpdate=false;a[8].matrix.makeTranslation(6,-3,1)})
test('world-manual',({a})=>{a[9].matrixWorldAutoUpdate=false;a[9].matrixWorld.makeTranslation(5,-3,4)})
test('group-position',({p})=>p.position.set(70,1,0))
test('group-reset',({p})=>p.position.set(0,0,0))
test('ancestor-rotate',({scene})=>scene.rotation.z=0.56)
test('ancestor-reset',({scene})=>scene.quaternion.set(0,0,0,1))
test('group-auto-off',({p})=>{p.matrixAutoUpdate=false;p.matrix.makeTranslation(-5,9,-9)})
test('group-auto-on',({p})=>p.matrixAutoUpdate=true)
test('group-world-off',({p})=>{p.matrixWorldAutoUpdate=false;p.matrixWorld.elements[12]=-24})
test('group-world-on',({p})=>p.matrixWorldAutoUpdate=true)
test('child-of-leaf',({a})=>a[10].add(new Mesh()))
test('late-sibling',({p})=>{const c=new Mesh();c.position.x=7;p.add(c)})
test('detach',({p,a})=>p.remove(a[11]))
test('reattach',({p,a})=>p.add(a[11]))
test('custom-local',({a})=>{const prev=a[12].updateMatrix;a[12].updateMatrix=function(){this.position.z+=2;prev.call(this)}})
test('custom-world-writes-parent',({a})=>{const prev=a[13].updateMatrixWorld;a[13].updateMatrixWorld=function(force){prev.call(this,force);this.parent.matrixWorld.elements[13]=-5}})
test('custom-gone',({a})=>{delete a[13].updateMatrixWorld;delete a[12].updateMatrix},true)
x.off();x.off()
assert.equal(B.p.updateMatrixWorld,stock)
assert(!Object.hasOwn(B.p,'updateMatrixWorld'))
test('withdrawn',({a})=>a[3].position.set(15,41,-5))
assert.equal(cases[0].fast,64);assert.equal(cases.find(e=>e.name==='ancestor-rotate').fast,0)
assert.equal(cases.find(e=>e.name==='group-auto-off').full,1)
assert.equal(cases.find(e=>e.name==='withdrawn').fast,0)
const output={source,defaultOff:true,restored:true,cases,pairs:cases.reduce((n,e)=>n+e.objects,0)}
writeFileSync(process.argv[3],JSON.stringify(output,null,1)+'\n',{flag:'wx'})
console.log(cases.length,output.pairs,x.counts)
