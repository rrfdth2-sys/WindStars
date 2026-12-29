// From 4011ed64 fixture.mjs, now check collider custody before releasing the temporary world.
// Do not simulate, use any save or actuate handover. No old matrix or visibility candidate.
import assert from 'node:assert/strict';
import {readFileSync as read, readdirSync as list} from 'node:fs';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const digest=b=>createHash('sha256').update(b).digest('hex'), json=p=>JSON.parse(read(p));
const pin='63de75b59f15aaf1cebbc80daa60313360e010ab';
const original='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae';
const web='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06';
const signed='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868';
export function tree(coach) {
  const paths=[];
  function collect(dir=''){
    for(const p of list(join(coach,dir),{withFileTypes:true})){
      if(!dir&&p.name==='node_modules')continue;
      const name=dir+p.name;
      if(p.isDirectory())collect(name+'/');else if(p.isFile())paths.push(name);
    }
  }
  collect();
  const h=createHash('sha256');
  for(const p of paths.sort())h.update(p+'\0').update(read(join(coach,p))).update('\0');
  return {files:paths.length,sum:h.digest('hex')};
}
export function loadTS(code,path,overrides={}){
  const req=createRequire(join(code,'package.json')),ts=req('typescript'),exports={};
  const text=read(join(code,path),'utf8');
  const js=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
  new Function('exports','require',js)(exports,s=>{
    if(s in overrides)return overrides[s];
    assert.equal(s,'three');return req(s);
  });
  return exports;
}
export async function replay(base,survey){
  const code=join(base,'coach'),req=createRequire(join(code,'package.json')),T=req('three');
  assert.equal(T.REVISION,'180');assert.equal(req('typescript').version,'5.9.3');
  assert.equal(json(join(code,'node_modules/@dimforge/rapier3d-compat/package.json')).version,'0.17.3');
  const identity=tree(code);assert.deepEqual(identity,{files:857,sum:original});
  const proof=json(join(base,'proof.json')),end=json(join(survey,'end.json'));
  assert.equal(proof.base,pin);assert.equal(proof.source,original);assert.equal(proof.web,web);
  assert.equal(end.web,web);assert.equal(end.launcher,proof.launcher);
  assert.equal(end.mode,'survey');assert.equal(end.init.fresh,true);assert.equal(end.init.offline,true);
  assert.equal(end.errors.length,0);assert.equal(end.warm,'complete');
  const file=join(base,'runner/web/v01f/return-closed.json');
  assert.equal(digest(read(file)),signed);
  const j=json(file),caps=new Set(j.physicalCaps);
  assert.equal(j.sections.length,30);assert.equal(caps.size,22);
  const source=j.sections.flatMap(k=>k.partGroups);
  const all=source.flat();
  assert.equal(source.length,35);assert.equal(all.length,6439);
  assert.equal(new Set(all.map(p=>p.id)).size,6439);
  const sets=source.map(g=>g.filter(i=>caps.has(i.id)).length);
  assert.equal(sets.reduce((a,b)=>a+b),22);
  const chosen=sets.flatMap((n,i)=>n?[]:[i+7]);
  const names=chosen.map(i=>source[i-7].map(p=>p.id));
  const signature=digest(JSON.stringify(names));
  assert.equal(signature,'7103eb9d32a60bc8a85d3519c480020d733d5621b555c09f1a415fee2a7d4131');
  assert.equal(names.flat().length,4026);
  // Exercise the exact Four mesh constructor on a separate, short-lived
  // world. Do not run the route, call handover or remove any caps.
  const R=(await import(pathToFileURL(join(code,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')))).default;
  await R.init();
  const prepare=loadTS(code,'src/cartography/m02-return-shared-mesh.ts',{'@dimforge/rapier3d-compat':{default:R}});
  const scene=new T.Scene(),world=new R.World({x:0,y:-9.81,z:0});
  const refs=new Map();
  for(const ref of [j.sharedOrigins,j.eastProfileSharedOrigin])for(const id of ref.partIds)refs.set(id,ref.origin);
  for(const p of all)if(['rail-head','running-head','run-head'].includes(p.role))refs.set(p.id,[192,16,192]);
  const groups=[],colors=new Map(),geometries=new Set(),mats=new Set();
  let vertices=0,triangles=0,eligible=0;
  const handles=new Set(),owners=new Set(),checked={whole:0,target:0,triangles:0,vertices:0};
  try{
    for(const [i,raw]of source.entries()){
      const batch=prepare.prepareReturnMeshes(raw);
      const {root,colliders}=prepare.mountReturnMeshes(scene,world,batch,true,refs,true);
      assert.equal(root.parent,scene);assert.equal(root.name,'m02.return-heavy-sample');
      assert.equal(root.children.length,raw.length);assert.equal(Object.getPrototypeOf(root),T.Group.prototype);
      const perRoot=new Map();
      for(const [k,o]of root.children.entries()){
        const g=o.geometry,m=o.material,p=batch[k];
        assert.equal(o.name,p.id);assert.equal(Object.getPrototypeOf(o),T.Mesh.prototype);
        assert.equal(o.parent,root);assert.equal(o.children.length,0);
        assert.equal(Object.getPrototypeOf(m),T.MeshLambertMaterial.prototype);
        assert.equal(Object.getPrototypeOf(g),T.BufferGeometry.prototype);
        assert(g.attributes.position.array===p.positions && g.index.array===p.indices);
        assert(!geometries.has(g));geometries.add(g);
        assert(!colors.has(m)||colors.get(m)===root);colors.set(m,root);
        assert(!perRoot.has(p.color)||perRoot.get(p.color)===m);perRoot.set(p.color,m);
        assert.equal(m.color.getHex(),p.color);
        assert.equal(o.onBeforeRender,T.Mesh.prototype.onBeforeRender);
        assert.equal(o.onAfterRender,T.Mesh.prototype.onAfterRender);
        assert.equal(o.onBeforeShadow,T.Mesh.prototype.onBeforeShadow);
        assert.equal(o.onAfterShadow,T.Mesh.prototype.onAfterShadow);
        assert(o.visible&&o.frustumCulled&&o.receiveShadow&&!o.castShadow&&!o.morphTargetInfluences);
        const col=colliders.get(p.id);
        assert(col.isValid()&&col.isEnabled()&&!col.isSensor()&&col.parent()===null);
        assert(world.getCollider(col.handle)===col&&!handles.has(col.handle)&&!owners.has(p.id));
        handles.add(col.handle);owners.add(p.id);checked.whole++;
        if(!sets[i]){
          assert.equal(col.shapeType(),R.ShapeType.TriMesh);
          assert.equal(col.indices().length,p.indices.length);assert.equal(col.vertices().length,p.positions.length);
          checked.target++;checked.triangles+=col.indices().length/3;checked.vertices+=col.vertices().length/3;
        }
        assert(!m.transparent&&!m.displacementMap&&m.depthWrite&&m.depthTest&&m.side===T.DoubleSide);
        g.computeBoundingSphere();
        if(!sets[i]){
          mats.add(m);vertices+=p.positions.length/3;triangles+=p.indices.length/3;eligible++;
        }
      }
      groups.push(root);
    }
  }finally{world.free()}
  scene.updateMatrixWorld(true);
  const unit=new T.Matrix4(),shots=[],totals=[];
  for(const root of groups)for(const o of root.children){
    assert(o.matrixWorld.equals(unit)&&o.matrix.equals(unit)&&o.matrixAutoUpdate&&o.matrixWorldAutoUpdate);
    assert.equal(o.updateMatrixWorld,T.Object3D.prototype.updateMatrixWorld);
    assert.equal(o.updateMatrix,T.Object3D.prototype.updateMatrix);
    assert.equal(o.updateWorldMatrix,T.Object3D.prototype.updateWorldMatrix);
  }
  let first,materialCount,target=0;
  for(const x of [0,-75,115,288]){
    const q=json(join(survey,'sample'+x+'.json'));
    assert.equal(q.x,x);assert.equal(q.nodes.length,14764);assert(q.state.safe);
    const roots=q.nodes.filter(v=>v[2]==='m02.return-heavy-sample');
    const index=new Map(roots.map(([id])=>[id,[]]));
    for(const v of q.nodes)index.get(v[1])?.push(v);
    const lists=[...index.values()];
    assert.equal(lists.length,44);assert.equal(lists.flat().length,6495);
    assert.deepEqual(lists.slice(0,7).map(r=>r.length),[1,1,1,1,1,1,1]);
    assert.deepEqual(lists.slice(-2).map(r=>r.length),[46,3]);
    if(!first)first=lists;else assert.deepEqual(lists,first);
    const ids=new Set(),seen=new Set(),live=new Map(),owner=new Map();
    for(const [i,g]of groups.entries()){
      assert.equal(g.children.length,lists[i+7].length);
      for(const [k,o]of g.children.entries()){
        const v=lists[i+7][k],s=o.geometry.boundingSphere;
        assert.equal(v[2],o.name);assert.deepEqual(v[14],[...s.center.toArray(),s.radius]);
        assert.deepEqual(v.slice(3,11),['Mesh',0,1,0,1,1,0,'BufferGeometry']);
        assert(v[13]&&v[15]&&v[16]==='MeshLambertMaterial');
        assert.deepEqual(v.slice(18),[false,1,0,false,false,true]);
        assert(!seen.has(v[11]));seen.add(v[11]);
        if(live.has(v[12]))assert.equal(live.get(v[12]),o.material);
        if(owner.has(o.material))assert.equal(owner.get(o.material),v[12]);
        live.set(v[12],o.material);owner.set(o.material,v[12]);
        if(!sets[i])ids.add(v[0]);
        target++;
      }
    }
    assert.equal(ids.size,eligible);assert.equal(live.size,colors.size);materialCount=live.size;
    const row={input:x};
    for(const eye of ['mirror','main','mainShadow']){
      const visited=q[eye].updates.filter(id=>ids.has(id));
      assert.equal(visited.length,eye==='mainShadow'?0:eligible);
      assert.equal(new Set(visited).size,visited.length);
      row[eye]=[visited.length,q[eye].updates.length];
    }
    totals.push(row);
    shots.push({x,main:q.main.pv,mirror:q.mirror.pv,shadow:q.mainShadow.pv});
  }
  const lib=join(code,'node_modules/three/src/');
  const pinned={
    'core/Object3D.js':'cfed8e6018386737493550ffc71df046538d687843c0ff5a3206eaa5994b07f1',
    'math/Matrix4.js':'b6d429302c12005a69c88e0885e3b1fb0398eac274c3cabe78f0f6234bf19a31',
    'renderers/WebGLRenderer.js':'35cea4871231c3fddc3517dcd03fc876bdb8f9e73f1a77042b35e3de0498c4cd'
  };
  for(const [file,pin]of Object.entries(pinned))assert.equal(digest(read(join(lib,file))),pin);
  const record={base:pin,original,web,archive:signed,sourceFiles:identity.files,pinned,three:T.REVISION,
    roots:44,leaves:6495,sets:sets.length,sourceLeaves:all.length,materials:materialCount,
    outside:[7,46,3],capOwners:sets.filter(Boolean).length,capLeaves:all.length-eligible,
    capsHeld:caps.size,chosen,signature,eligible,eligibleMaterials:mats.size,vertices,triangles,
    checked,originalMatches:target,poses:totals,observation:'Four stock survey, no new browser'};
  return {code,record,groups,T,scene,shots,chosen,source};
}

const [base,survey]=process.argv.slice(2).map(p=>resolve(p));
const {T,record,groups,scene,source,shots,chosen,code}=await replay(base,survey);
const {returnBatches59}=loadTS(code,'src/world/p0-return59.ts');
const roots=chosen.map(i=>groups[i-7]),orig=roots.flatMap(g=>g.children);
const mats=new Map(),byObject=new Map(),roles=new Map();
const head=new Set(['running-head','run-head','rail-head']);
const data={basis:record};
function bin(map,key,value){if(!map.has(key))map.set(key,[]);map.get(key).push(value)}
let heads=0;
for(const i of chosen){
  const rows=groups[i-7].children,parts=source[i-7];
  assert.equal(rows.length,parts.length);
  for(let j=0;j<rows.length;j++){
    const o=rows[j],p=parts[j],m=o.material,g=o.geometry;
    assert.equal(o.name,p.id);assert.equal(o.type,'Mesh');assert.equal(g.type,'BufferGeometry');
    assert.deepEqual(Object.keys(g.attributes).sort(),['normal','position']);
    assert.equal(g.groups.length,0);assert(!m.map&&!m.normalMap&&!m.alphaMap&&!m.lightMap&&!m.aoMap);
    assert(!m.wireframe&&!o.castShadow&&o.receiveShadow);
    bin(mats,m,o);bin(roles,p.role,o);
    if(head.has(p.role))heads++;
    byObject.set(o,p);
  }
}
function countBy(rows,key){
  const map=new Map();for(const o of rows)bin(map,key(o),o);
  const multi=[...map.values()].filter(a=>a.length>1);
  return {keys:map.size,sets:multi.length,members:multi.flat().length,
    repeated:rows.length-map.size,largest:Math.max(...Array.from(map.values(),a=>a.length))};
}
function hash(o,kind,colors=false){
  const g=o.geometry,pos=g.attributes.position.array,n=g.attributes.normal.array,ix=g.index.array;
  const h=createHash('sha256').update(String(colors?o.material.color.getHex():o.material.id)+'\0');
  function bytes(v){h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));h.update('\0')}
  const p=kind==='world'?pos:Float64Array.from(pos,(v,i)=>v-pos[i%3]);
  if(kind!=='topology')bytes(p);
  if(kind==='world'||kind==='relative')bytes(n);
  bytes(ix);
  return h.digest('hex');
}
const classify=rows=>Object.fromEntries(['world','relative','translatedPositions','topology'].map(k=>[k,countBy(rows,o=>hash(o,k))]));
data.geometry={roles:roles.size,heads,other:orig.length-heads,materials:mats.size,
  byMaterial:[...mats.values()].map(a=>a.length).sort((a,b)=>b-a),
  eight:orig.filter(o=>o.geometry.attributes.position.count===8).length,
  twelve:orig.filter(o=>o.geometry.attributes.position.count===12).length,
  all:classify(orig),nonHeads:classify(orig.filter(o=>!head.has(byObject.get(o).role)))};
assert.equal(orig.length,4026);assert.equal(mats.size,48);
const allBatches=returnBatches59(scene),batches=allBatches.filter(b=>mats.has(b.lanes[0].pool.material));
const pooled=new Set(batches.map(b=>b.lanes[0].pool.material));
assert.equal(pooled.size,batches.length);
let pooledObjects=0,posBytes=0,normalBytes=0,indexBytes=0;
for(const b of batches){
  const [a,c]=b.lanes.map(l=>l.pool),g=a.geometry,other=c.geometry;
  assert.equal(a.material,c.material);assert(a.receiveShadow&&c.receiveShadow&&!a.castShadow&&!c.castShadow);
  assert.equal(g.attributes.position,other.attributes.position);assert.equal(g.attributes.normal,other.attributes.normal);
  assert.notEqual(g.index,other.index);
  let offset=0;
  for(const o of mats.get(a.material)){
    const old=o.geometry;
    for(const n of ['position','normal']){
      const start=offset*3,end=start+old.attributes[n].array.length;
      const part=g.attributes[n].array.subarray(start,end);
      assert(Buffer.from(part.buffer,part.byteOffset,part.byteLength).equals(Buffer.from(old.attributes[n].array.buffer)));
    }
    offset+=old.attributes.position.count;pooledObjects++;
  }
  assert.equal(offset,g.attributes.position.count);
  posBytes+=g.attributes.position.array.byteLength;normalBytes+=g.attributes.normal.array.byteLength;
  indexBytes+=g.index.array.byteLength+other.index.array.byteLength;
}
const loose=orig.filter(o=>!pooled.has(o.material));
data.pool={groups:batches.length,stored:pooledObjects,posBytes,normalBytes,indexBytes,
  unpooled:loose.length,unpooledMaterials:mats.size-pooled.size,loose:classify(loose)};

const isHead=o=>head.has(byObject.get(o).role);
const nonHeads=orig.filter(o=>!isHead(o));
const byShape=new Map();
for(const o of nonHeads)bin(byShape,hash(o,'relative'),o);
let reversible=0,withGap=0,goodSets=0;
for(const parts of byShape.values()){
  if(parts.length<=1)continue;
  const base=parts[0].geometry.attributes.position.array;
  let ok=true;
  for(const o of parts){
    const pos=o.geometry.attributes.position.array;
    for(let j=0;j<base.length;j++)if(!Object.is(Math.fround(Math.fround(pos[j]-pos[j%3])+pos[j%3]),pos[j]))ok=false;
  }
  if(ok){reversible+=parts.length;goodSets++}else withGap+=parts.length;
}
assert(loose.every(isHead));assert.equal(pooledObjects+loose.length,orig.length);
data.pool.looseHeads=loose.length;
data.pool.nonHeadsStored=nonHeads.filter(o=>pooled.has(o.material)).length;
data.pool.mixed=[...mats.values()].filter(rows=>rows.some(isHead)&&rows.some(o=>!isHead(o))).length;
data.geometry.positionRoundTrip={goodSets,reversible,withGap};
// Relaxed arithmetic bounds. Do not replace any object or change camera state.
const nearShapes=new Map(),spatial=[];
for(const width of [4,8,16,null]){
  const keys=new Map();
  for(const [shape,rows]of byShape)for(const o of rows){
    const c=o.geometry.boundingSphere.center;
    const cell=width?c.toArray().map(a=>Math.floor(a/width)).join(','):'root';
    bin(keys,shape+'/'+cell,o);
  }
  let members=0,clusters=0;
  for(const [key,rows]of keys)if(rows.length>=2){
    members+=rows.length;clusters++;
    if(width===8)for(const o of rows)nearShapes.set(o,key);
  }
  spatial.push({width,clusters,members,objectDelta:members-clusters});
}
data.geometry.nonHeadSpatial=spatial;
data.geometry.nonHeadColors=new Set(nonHeads.map(o=>o.material.color.getHex())).size;
data.geometry.nonHeadRelativeColor=countBy(nonHeads,o=>hash(o,'relative',true));
data.geometry.unpooledNonHeads=loose.filter(o=>!isHead(o)).length;
data.geometry.nonHeadMaterialCount=new Set(nonHeads.map(o=>o.material)).size;
const observed=new Map();
for(const shot of shots){
  const q=json(join(survey,'sample'+shot.x+'.json'));
  const r=q.nodes.filter(v=>v[2]==='m02.return-heavy-sample'),rows=chosen.flatMap(i=>q.nodes.filter(v=>v[1]===r[i][0]));
  assert.equal(rows.length,orig.length);
  const origId=new Map(),matId=new Map(),ids=new Set();
  for(const [i,o]of orig.entries()){
    const v=rows[i];assert.equal(v[2],o.name);origId.set(o,v[0]);ids.add(v[0]);
    if(matId.has(o.material))assert.equal(matId.get(o.material),v[12]);
    matId.set(o.material,v[12]);
  }
  const known=new Set(matId.values()),pools=q.nodes.filter(v=>known.has(v[12])&&!ids.has(v[0]));
  assert.equal(pools.length,2*pooled.size);assert(pools.every(v=>v[2].startsWith('p0-59/return/')));
  const boxRoot=q.nodes.find(v=>v[2]==='m02.return.foothill.s43.turnout');
  const boxes=q.nodes.filter(v=>v[1]===boxRoot[0]),geos=new Set(rows.map(v=>v[11]));
  assert.equal(boxes.length,993);
  assert(boxes.every(v=>v[10]==='BoxGeometry'&&!ids.has(v[0])&&!known.has(v[12])&&!geos.has(v[11])));
  data.s43={all:boxes.length,sharedObject:0,sharedGeometry:0,sharedMaterial:0};
  const poolIds=new Map();
  for(const b of batches){
    const m=b.lanes[0].pool.material,key='p0-59/return/'+origId.get(mats.get(m)[0]);
    const items=pools.filter(v=>v[12]===matId.get(m));
    assert.equal(items.length,2);assert(items.every(v=>v[2]===key));
    poolIds.set(m,items.map(v=>v[0]));for(const v of items)ids.add(v[0]);
  }
  observed.set(shot,{q,origId,ids,poolIds});
}
const stats={matches:0,indices:0,views:0};
function audit(pv,k,live){
  const p=new T.Matrix4().fromArray(pv),f=new T.Frustum().setFromProjectionMatrix(p);
  const v=new T.Vector4(),mask=[],shadow=k==='mainShadow'||k==='mirrorShadow',slot=k==='main'?0:1;
  const all=orig.filter(o=>f.intersectsObject(o)&&(!shadow||o.castShadow)),seen=new Set(all);
  const byMat=new Map();
  for(const o of all)bin(byMat,o.material,o);
  const calls=[],distinct=new Set();
  const post=(m,id,tris)=>{calls.push([id,1,tris]);distinct.add(m)};
  let masked=0,nonHeadCalls=0,nonHeadFloor=0;
  if(!shadow)for(const b of batches){
    const lane=b.lanes[slot],pool=lane.pool,m=pool.material,g=pool.geometry,rows=mats.get(m);
    assert(!pool.visible);
    b.select(f,p,slot,mask);
    const visible=byMat.get(m)??[];
    assert.equal(pool.visible,visible.length>=2);
    if(!pool.visible)continue;
    const offset=new Map();let count=0;
    for(const o of rows){offset.set(o,count);count+=o.geometry.attributes.position.count}
    const z=o=>{const a=o.geometry.boundingSphere.center;return v.set(a.x,a.y,a.z,1).applyMatrix4(p).z};
    const ordered=visible.slice().sort((l,r)=>z(l)-z(r)||l.id-r.id);
    let j=0;
    for(const o of ordered){
      assert(!o.visible);
      const ix=o.geometry.index.array,base=offset.get(o);
      for(const x of ix)assert.equal(g.index.array[j++],x+base);
    }
    assert.equal(g.drawRange.start,0);assert.equal(g.drawRange.count,j);stats.indices+=j;
    masked+=visible.length;
    post(m,live?.poolIds.get(m)[slot],j/3);
    if(visible.some(o=>!isHead(o)))nonHeadCalls++;
    pool.visible=false;
  }
  assert.equal(masked,mask.length);
  for(const [m,list]of byMat)if(list.some(o=>!isHead(o)))nonHeadFloor++;
  for(const o of all)if(o.visible){
    post(o.material,live?.origId.get(o),o.geometry.index.count/3);
    if(!isHead(o))nonHeadCalls++;
  }
  assert(mask.every(o=>seen.has(o)));for(const o of mask)o.visible=true;
  assert.equal(distinct.size,byMat.size);
  const sum=arr=>arr.reduce((x,r)=>x+r[2],0);
  assert.equal(sum(calls),all.reduce((s,o)=>s+o.geometry.index.count/3,0));
  assert.equal(nonHeadCalls,nonHeadFloor);
  const sort=arr=>arr.sort((l,r)=>l[0]-r[0]);
  if(live){
    const channel=live.q[k],actual=channel.draw.filter(([id])=>live.ids.has(id));
    assert.deepEqual(sort(calls),sort(actual));
    if(!shadow)assert.deepEqual(channel.listed.filter(id=>live.ids.has(id)).sort((a,b)=>a-b),actual.map(r=>r[0]));
    stats.matches+=actual.length;stats.views++;
  }
  const visuals=all.filter(o=>!isHead(o));
  // Best case for a separate shape renderer with exact per-part visibility,
  // assuming all remaining parts of each material still fit a single draw.
  const split8=new Set(visuals.map(o=>nearShapes.get(o)??o.material)).size;
  const colors=new Set(visuals.map(o=>o.material.color.getHex())).size;
  assert(split8>=nonHeadCalls);
  return {pieces:all.length,nonHeads:visuals.length,masked,split8,colors,
    calls:calls.length,pooledCalls:calls.length-all.length+masked,nonHeadCalls,nonHeadFloor,
    materials:byMat.size,triangles:sum(calls)};
}
data.stock=shots.map(s=>{
  const live=observed.get(s),frame=live.q.frame,row={input:s.x,frameCalls:frame.mirror[0]+frame.main[0]+frame.grade[0]};
  for(const k of ['mirror','main','mainShadow','mirrorShadow']){
    if(k==='mirrorShadow'){
      assert.equal(live.q[k].draw.length,0);row[k]=0;continue;
    }
    const res=audit(k==='mainShadow'?s.shadow:s[k],k,live);
    row[k]=res.calls?res:0;
  }
  return row;
});
data.stockMatches={...stats};

// Geometric diagnostics only. One unmodified 56 degree perspective per root
// at each of two distances. No render or inference about player access.
data.synthetic=[];
for(const metres of [8,200]){
  const direction=new T.Vector3(6,3,4).normalize(),rows=[];
  for(const group of roots){
    const center=new T.Box3().setFromObject(group).getCenter(new T.Vector3());
    const c=new T.PerspectiveCamera(56,478/237,.07,950);
    c.position.copy(center).addScaledVector(direction,metres);c.lookAt(center);c.updateMatrixWorld(true);
    const pv=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    rows.push(audit(pv.elements,'main',null));
  }
  const total=key=>rows.reduce((s,r)=>s+r[key],0);
  data.synthetic.push({metres,poses:rows.length,totals:Object.fromEntries(Object.keys(rows[0]).map(k=>[k,total(k)])),
    callsByRoot:rows.map(r=>[r.nonHeads,r.nonHeadCalls,r.split8])});
}
data.syntheticIndices=stats.indices-data.stockMatches.indices;
assert.deepEqual(record.checked,{whole:6439,target:4026,triangles:48328,vertices:32216});
assert.equal(data.pool.mixed,0);
assert.equal(data.pool.nonHeadsStored,2758);
assert.equal(data.geometry.unpooledNonHeads,0);
assert.equal(data.stockMatches.matches,98);
assert.equal(data.stockMatches.views,12);
assert(orig.every(o=>o.visible));
data.scope='Original production trace + native Three pool replay. Synthetic poses count geometry only.';
console.log(JSON.stringify(data));
