// Execute the authenticated M04-D and Brook drawing functions without mounting a world.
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
const ref=data('ref.json'),site=data('brook-forge.json')
const store=(name,d)=>writeFileSync(join(out,name),Buffer.isBuffer(d)?d:JSON.stringify(d,null,2)+'\n',{flag:'wx'})
const fields={position:3,color:3,fire:1,normal:3}
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
const diff=(a,b)=>{assert.equal(a.length,b.length);return Math.max(...a.map((v,i)=>Math.abs(v-b[i])))}
const T=load(join(mod,'three/build/three.cjs'))
assert.equal(T.REVISION,'180')
const origin=site.shoulder.map(Math.round)
const names=['body','neck','head','far']
const parts={body:388,neck:34,head:204,far:250}
const pinned={"art.ts":"0d7ecfac75ce69558bff451a989dda75f43fcd05ccb66db7cc050794a2f8ef44","brook-art.ts":"cc7ce328e25c6532a28959fa81e90c7093c0d49db7f796806cf2d3609b97c994","surface.js":"6481dfd92dd9e89084226efb046e9f6d1e775d2382bf9dd69ddad3c86f2c886a"}
for(const [k,v] of Object.entries(pinned))assert.equal(hash(read(k)),v)
function lift(frame){
  const t=Math.min(1,Math.max(0,((frame-1)/60-.38)/1.14))
  return t*t*(3-2*t)
}

function capture(){
  const ts=load(join(mod,'typescript/lib/typescript.js'))
  assert.equal(ts.version,'5.9.3')
  const imports=new Map([['three',T],['./brook-forge.json',site]])
  // Only the two exact catalog-pinned TS modules are evaluated. No loader hooks.
  function compile(name){
    const dest={}
    const js=ts.transpileModule(read(name).toString()+(name==='brook-art.ts'?'\nexport {bank,body}':''),{fileName:name,compilerOptions:{
      module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}})
    Function('exports','require',js.outputText)(dest,id=>{assert(imports.has(id));return imports.get(id)})
    return dest
  }
  const art=compile('art.ts')
  imports.set('../m04-d/art',art)
  const {dressBrook,bank,body}=compile('brook-art.ts')
  const {material}=art.enamel()
  const visual={root:new T.Group(),items:[],material,add(mesh,wing,tile,lod=0){
    assert.equal(wing,'wings')
    this.root.add(mesh)
    this.items.push({mesh,tile,lod,box:new T.Box3().setFromObject(mesh)})
  }}
  const grid=data('grid.json'),cells=new Set()
  const surface=Function(read('surface.js').toString()+'\nreturn c4')()
  const terrain=(x,z)=>{const k=x+','+z;cells.add(k);assert(Number.isFinite(grid[k]),k);return grid[k]}
  const floor=(x,z)=>surface(terrain,x,z)
  const ctrl=dressBrook(visual,floor)
  assert.equal(visual.items.length,4)
  const source=[],blob=[],buffers={}
  for(const [i,{mesh,lod}] of visual.items.entries()){
    const rec=ref.parts[i]
    assert.equal(mesh.name,'brook-'+rec.name)
    assert.equal(mesh.material,material)
    assert.equal(material.name,rec.material)
    assert.equal(material.side,T.DoubleSide)
    assert.equal(lod,Number(i===3))
    const attributes=mesh.geometry.attributes
    const key=names[i],count=parts[key]
    let begin=0
    if(i===0||i===3){
      const a=new art.Ink()
      bank(a,floor,!!lod)
      begin=a.geometry().attributes.position.count/3
      assert.equal(rec.triangles-begin,count)
    }
    const hashes={}
    buffers[key]={}
    for(const [k,width] of Object.entries(fields)){
      const attr=attributes[k],b=bytes(attr.array)
      assert.equal(attr.itemSize,width)
      assert.equal(attr.count,rec.triangles*3)
      assert.equal(b.length,rec.attrs[k].bytes)
      hashes[k]=hash(b)
      assert.equal(hashes[k],rec.attrs[k].sha256,rec.name+'/'+k)
      const cut=b.subarray(begin*3*width*4)
      assert.equal(cut.length,count*3*width*4)
      blob.push(cut)
      buffers[key][k]=hash(cut)
    }
    source.push({part:rec.name,triangles:rec.triangles,removedShoreTriangles:begin,hashes})
  }
  // Check the exact four hoof support samples against the original body generator.
  const feet=[]
  const test=new art.Ink()
  body(test,(x,z)=>{const y=floor(x,z);feet.push([x,y,z]);return y},false)
  assert.equal(feet.length,4)
  assert.equal(hash(bytes(test.geometry().attributes.position.array)),buffers.body.position)
  function set(frame){
    ctrl.pose(lift(frame))
    visual.root.updateMatrixWorld(true)
    return visual.items.slice(1,3).map(i=>i.mesh.matrixWorld.toArray())
  }
  const motion=Array.from({length:114},(_,i)=>set(i+1))
  const samples={}
  const landmarks=[[-.538,-.183,0],[-.22,.015,.12],[.156,.672,.208]]
  for(const [tag,r] of Object.entries(ref.poses)){
    const [,head]=set(r.frame),points=landmarks.map(p=>new T.Vector3(...p).applyMatrix4(new T.Matrix4().fromArray(head)).toArray())
    const maxDelta=diff(points.flat(),r.points.flat())
    assert(maxDelta<1e-10,tag+' landmarks '+maxDelta)
    const values=[]
    for(const {mesh:m,lod} of visual.items)if(!lod){
      const {position:p,color:c,fire:f}=m.geometry.attributes
      for(let j=0;j<p.count;j++){
        const point=new T.Vector3().fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld)
        values.push(...point.toArray(),c.getX(j),c.getY(j),c.getZ(j),f.getX(j))
      }
    }
    const digest=hash(bytes(new Float32Array(values)))
    assert.equal(digest,r.sha256,tag+' assembled mesh')
    samples[tag]={frame:r.frame,step:r.step,maxDelta,sha256:digest}
  }
  const geometry=Buffer.concat(blob)
  mkdirSync(out,{recursive:false})
  store('geometry.bin',geometry)
  store('poses.json',{origin,motion,feet})
  store('probe.json',{entry:'dressBrook / pose',frames:114,source,partStreams:buffers,
    terrainNodes:cells.size,hoofSamples:feet.length,material:material.name,poses:samples,sha256:hash(geometry)})
}

async function check(){
  const {GLTFLoader}=await import(pathToFileURL(join(mod,'three/examples/jsm/loaders/GLTFLoader.js')))
  const probe=data('probe.json'),poses=data('poses.json')
  const log=JSON.parse(readFileSync(join(out,'inspection.json')))
  const files=[]
  for(const row of log.variants){
    for(const level of ['near','far']){
      const name=row.id+'-'+level+'.glb'
      const packet=readFileSync(join(out,'Export',name))
      assert.equal(hash(packet),row.glb[level])
      const {scene}=await new GLTFLoader().parseAsync(packet.buffer.slice(packet.byteOffset,packet.byteOffset+packet.length),'')
      const meshes=[]
      scene.updateMatrixWorld(true)
      scene.traverse(o=>{if(o.isMesh)meshes.push(o)})
      assert.deepEqual(meshes.map(m=>m.name),level==='near'?names.slice(0,3):['far'])
      let transformError=0,triangles=0
      const attrs={}
      for(const [i,mesh] of meshes.entries()){
        if(i>0)assert.equal(mesh.parent,meshes[i-1])
        assert.equal(mesh.material,meshes[0].material)
        assert.equal(mesh.material.side,T.DoubleSide)
        assert(mesh.material.vertexColors && !mesh.geometry.index)
        const desired=new T.Matrix4()
        if(i>0){
          desired.fromArray(poses.motion[row.frame-1][i-1])
          desired.setPosition(new T.Vector3().setFromMatrixPosition(desired).sub(new T.Vector3(...origin)))
        }
        transformError=Math.max(transformError,diff(mesh.matrixWorld.elements,desired.elements))
        assert(transformError<3e-6)
        attrs[mesh.name]={}
        for(const [key,w] of Object.entries(fields)){
          const attr=mesh.geometry.getAttribute(key==='fire'?'_fire':key)
          assert(attr && attr.itemSize===w && attr.count===3*parts[mesh.name])
          const values=attr.array.slice()
          if((mesh.name==='body'||mesh.name==='far') && key==='position'){
            for(let j=0;j<values.length;j++)values[j]+=origin[j%3]
          }
          const digest=hash(bytes(values))
          assert.equal(digest,probe.partStreams[mesh.name][key],mesh.name+' '+key)
          attrs[mesh.name][key]=digest
        }
        triangles+=mesh.geometry.getAttribute('position').count/3
      }
      assert.equal(triangles,level==='near'?626:250)
      files.push({name,triangles,attrs,transformError})
    }
  }
  store('gltf-check.json',{loader:'Three r180 GLTFLoader',files})
}
if(stage==='capture')capture()
else if(stage==='verify')await check()
else throw Error('stage')
