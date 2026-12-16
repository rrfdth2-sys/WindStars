/** Independently read both APK archives and verify one local-only privacy edit.
 * node tests/u01-privacy-model.mjs ORIGINAL_UNSIGNED CLEARED_UNSIGNED
 * Uses NodeIO for accessors + Pillow for a decoded straight-alpha RGBA check.
 */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync as read} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';

const sha=b=>createHash('sha256').update(b).digest('hex');
const [old,clean]=process.argv.slice(2);
const check=read('checks/u01/android-v2-privacy-package.json');
assert.equal(sha(check),'8fc2f38bef8c85ba5bfb40e727af0267ce53ac9d64f5af627b65762da1237b48');
const receipt=JSON.parse(check);
assert.equal(sha(read(old)),receipt.upstream);
assert.equal(sha(read(clean)),receipt.package.sha256);
const model=async file=>{
 const b=execFileSync('unzip',['-p',file,'assets/scenery.glb'],{maxBuffer:16_000_000});
 const root=(await new NodeIO().readBinary(b)).getRoot();
 const meshes=root.listMeshes(),tex=root.listTextures();
 assert.equal(meshes.length,15);assert.equal(tex.length,15);
 let count=0,primitives=0;
 const indexes=[];
 for(const mesh of meshes)for(const part of mesh.listPrimitives()){
  const p=part.getAttribute('POSITION'),n=part.getAttribute('NORMAL');
  assert(p&&n&&p.getCount()===n.getCount()&&p.getArray().every(Number.isFinite));
  for(let i=0;i<n.getCount();i++)assert(Math.abs(Math.hypot(...n.getElement(i,[]))-1)<.02);
  assert(part.getMaterial()?.getBaseColorTexture()?.getImage());
  count+=p.getCount();primitives++;
  const a=part.getIndices();if(a){
   assert(a.getArray().every(i=>Number.isInteger(i)&&i>=0&&i<p.getCount()));
   indexes.push(a.getCount());
  }
 }
 const node=root.listNodes().find(n=>n.getName()==='Prop_Vine1');
 const image=node?.getMesh()?.listPrimitives()[0].getMaterial().getBaseColorTexture().getImage();assert(image);
 return {image:sha(image),stats:{meshes:meshes.length,textures:tex.length,primitives,
   vertexCount:count,indices:indexes.reduce((a,b)=>a+b,0),accessorBytes:sha(JSON.stringify(root.listAccessors().map(a=>sha(a.getArray()))))}};
};
const before=await model(old),after=await model(clean);
assert.deepEqual(before.stats,after.stats);assert.equal(before.image,receipt.model.originalImage);assert.equal(after.image,receipt.model.newImage);
const images=JSON.parse(execFileSync('python3',['-c',String.raw`
from io import BytesIO
import hashlib,json,struct,sys,zipfile
from PIL import Image, __version__ as version
results=[]
for e,path in enumerate(sys.argv[1:]):
 with zipfile.ZipFile(path) as z:
  raw=z.read('assets/scenery.glb')
  cursor=0
  infos=sorted(z.infolist(),key=lambda i:i.header_offset)
  assert len(infos)==85 and not z.comment
  with open(path,'rb') as f:
   for row in infos:
    assert row.header_offset==cursor and not row.comment and not row.flag_bits&8
    f.seek(cursor)
    header=f.read(30)
    assert header[:4]==b'PK\x03\x04'
    n,extra=struct.unpack_from('<HH',header,26)
    assert f.read(n).decode('ascii')==row.filename and not any(f.read(extra))
    cursor+=30+n+extra+row.compress_size
   assert cursor==z.start_dir
 size=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:size+20])
 decoded=[]
 for i,im in enumerate(doc['images']):
  v=doc['bufferViews'][im['bufferView']]
  start=28+size+v.get('byteOffset',0)
  data=raw[start:start+v['byteLength']]
  with Image.open(BytesIO(data)) as p:
   if i==14:
    assert (p.size,p.mode)==((512,512),'RGBA')
    assert ('File' in p.info)==(not e)
    assert set(p.getexif())<={282,283}
   decoded.append([*p.size,hashlib.sha256(p.convert('RGBA').tobytes()).hexdigest()])
 results.append(decoded)
assert len(results[0])==15 and results[0]==results[1]
print(json.dumps({'Pillow':version,'texturesEqualRGBA':len(results[0]),'image14':results[0][14],'zipLocalEntryLayout':'No unreferenced old compressed entries in either APK'}))
`,old,clean],{encoding:'utf8'}));
assert.equal(images.image14[2],'2d167a51946df28b2b84a1e2142e5a478632b0f3942a89954cd1afd505c7bc06');
console.log(JSON.stringify({schema:'windstars.u01.private-model-equivalence/1',status:'PASS scoped decoded RGBA and mesh equivalence',
 source:sha(read(new URL(import.meta.url))),upstreamProof:sha(check),node:'Prop_Vine1',stats:after.stats,images,
 android:'NOT RUN',screenComparison:'NOT RUN',release:'HOLD'},null,2));
