// Execute the authenticated M04-D and Aerie drawing functions without mounting a world.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const [stage,dir,target]=process.argv.slice(2)
const src=resolve(dir),out=resolve(target)
const host=resolve(process.env.WS_FORGE)
const mod=join(host,'node_modules')
const load=createRequire(join(host,'package.json'))
const hash=b=>createHash('sha256').update(b).digest('hex')
const read=n=>readFileSync(join(src,n))
const data=n=>JSON.parse(read(n))
const ref=data('ref.json'),site=data('aerie-forge.json')
const store=(name,d)=>writeFileSync(join(out,name),Buffer.isBuffer(d)?d:JSON.stringify(d,null,2)+'\n',{flag:'wx'})
const fields={position:3,color:3,fire:1,normal:3}
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
const diff=(a,b)=>{assert.equal(a.length,b.length);return Math.max(...a.map((v,i)=>Math.abs(v-b[i])))}
const T=load(join(mod,'three/build/three.cjs'))
assert.equal(T.REVISION,'180')
assert.equal(ref.matrices.length,144)
assert.equal(site.glide*ref.fps,144)
assert.equal(ref.pivotFrame,51)

function capture(){
  const ts=load(join(mod,'typescript/lib/typescript.js'))
  assert.equal(ts.version,'5.9.3')
  const imports=new Map([['three',T],['./aerie-forge.json',site]])
  // Only the two exact catalog-pinned TS modules are evaluated. No loader hooks.
  function compile(name){
    const dest={}
    const js=ts.transpileModule(read(name).toString(),{fileName:name,compilerOptions:{
      module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}})
    Function('exports','require',js.outputText)(dest,id=>{assert(imports.has(id));return imports.get(id)})
    return dest
  }
  const art=compile('art.ts')
  imports.set('../m04-d/art',art)
  const {dressAerie}=compile('aerie-art.ts')
  const {material}=art.enamel()
  const visual={root:new T.Group(),items:[],material,add(mesh,wing,tile,lod=0){
    assert.equal(wing,'wings')
    this.root.add(mesh)
    this.items.push({mesh,tile,lod,box:new T.Box3().setFromObject(mesh)})
  }}
  const control=dressAerie(visual)
  const birds=visual.items.filter(i=>i.mesh.name==='aerie-kestrel')
  assert.equal(birds.length,1)
  const [{mesh, lod}]=birds
  assert.equal(lod,0)
  assert.equal(mesh.material,material)
  assert.equal(material.name,ref.material)
  assert.equal(material.side,T.DoubleSide)
  assert(material.vertexColors && mesh.geometry.index===null)
  const arrays=[],hashes={}
  for(const [k,width] of Object.entries(fields)){
    const attr=mesh.geometry.getAttribute(k)
    assert.equal(attr.count,ref.triangles*3)
    assert.equal(attr.itemSize,width)
    const blob=bytes(attr.array)
    assert.equal(blob.length,ref.attrs[k].bytes)
    hashes[k]=hash(blob)
    assert.equal(hashes[k],ref.attrs[k].sha256,k)
    arrays.push(blob)
  }
  let maxDelta=0
  control.fly(-1)
  assert.equal(mesh.layers.mask,0)
  for(const [i,expected] of ref.matrices.entries()){
    const t=.35+(i+1-ref.pivotFrame)/ref.matrices.length
    control.fly(t)
    assert.equal(mesh.layers.mask,1)
    mesh.updateMatrix()
    maxDelta=Math.max(maxDelta,diff(mesh.matrix.elements,expected))
  }
  assert(maxDelta<1e-10,'motion error '+maxDelta)
  const geometry=Buffer.concat(arrays)
  mkdirSync(out,{recursive:false})
  store('geometry.bin',geometry)
  store('probe.json',{entry:'dressAerie / fly',frames:144,maxDelta,triangles:ref.triangles,
    material:material.name,sourceBirdLODs:birds.length,sha256:hash(geometry),hashes})
}

async function check(){
  const {GLTFLoader}=await import(pathToFileURL(join(mod,'three/examples/jsm/loaders/GLTFLoader.js')))
  const bank=read('geometry.bin')
  const log=JSON.parse(readFileSync(join(out,'inspection.json')))
  const files=[]
  for(const row of log.variants){
    const expected=new T.Matrix4().fromArray(ref.matrices[row.frame-1])
    const q=new T.Quaternion().setFromRotationMatrix(expected)
      .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),row.bankDeltaDeg*Math.PI/180))
    const delta=new T.Vector3().setFromMatrixPosition(expected).sub(new T.Vector3(...site.centre))
    for(const level of ['near','far']){
      const name=row.id+'-'+level+'.glb'
      const file=readFileSync(join(out,'Export',name))
      assert.equal(hash(file),row.glb[level])
      const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
      const meshes=[]
      scene.traverse(o=>{if(o.isMesh)meshes.push(o)})
      assert.equal(meshes.length,1)
      const [mesh]=meshes
      mesh.updateWorldMatrix(true,false)
      const transformError=diff(mesh.matrixWorld.elements,new T.Matrix4().compose(delta,q,new T.Vector3(1,1,1)).elements)
      assert(transformError<2e-6)
      assert.equal(mesh.material.side,T.DoubleSide)
      assert(mesh.material.vertexColors && !mesh.geometry.index)
      let offset=0
      const attrs={}
      for(const [key,w] of Object.entries(fields)){
        const attr=mesh.geometry.getAttribute(key==='fire'?'_fire':key)
        assert(attr && attr.itemSize===w)
        const stride=3*w*4
        const raw=bank.subarray(offset,offset+ref.triangles*stride)
        offset+=raw.length
        // Optional far study removes only the two 20-triangle eye discs.
        const goal=level==='near'?raw:Buffer.concat([raw.subarray(0,126*stride),raw.subarray(146*stride,174*stride)])
        assert(goal.equals(bytes(attr.array)),key+' differs in '+name)
        attrs[key]=hash(goal)
      }
      assert.equal(offset,bank.length)
      files.push({name,triangles:mesh.geometry.getAttribute('position').count/3,attrs,transformError})
    }
  }
  store('gltf-check.json',{loader:'Three r180 GLTFLoader',files})
}
if(stage==='capture')capture()
else if(stage==='verify')await check()
else throw Error('stage')
