// Exact isolated Four visual-owner replay. Never edit the retained scene or any save.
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
        assert.equal(m.getHex?.()??m.color.getHex(),p.color);
        assert.equal(o.onBeforeRender,T.Mesh.prototype.onBeforeRender);
        assert.equal(o.onAfterRender,T.Mesh.prototype.onAfterRender);
        assert.equal(o.onBeforeShadow,T.Mesh.prototype.onBeforeShadow);
        assert.equal(o.onAfterShadow,T.Mesh.prototype.onAfterShadow);
        assert(o.visible&&o.frustumCulled&&o.receiveShadow&&!o.castShadow&&!o.morphTargetInfluences);
        assert(colliders.get(p.id).isValid());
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
  const identityMatrix=new T.Matrix4(),shots=[],totals=[],bounds=groups.map(g=>{
    const b=new T.Box3(),t=new T.Box3();
    for(const o of g.children){
      assert(o.matrixWorld.equals(identityMatrix)&&o.matrix.equals(identityMatrix));
      b.union(o.geometry.boundingSphere.getBoundingBox(t));
    }
    return b;
  });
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
    const main=q.main,check=new Map(main.checks.map(n=>[Math.abs(n)-1,n>0]));
    const drawn=new Set(main.draw.map(r=>r[0])),pre=new Set(main.pre.filter(n=>n>0).map(n=>n-1));
    const pv=new T.Matrix4().fromArray(main.pv),f=new T.Frustum().setFromProjectionMatrix(pv);
    const misses=[],kept=[];let objectChecks=0;
    for(const i of chosen){
      const group=groups[i-7],b=bounds[i-7].clone().expandByScalar(2);
      const nodes=lists[i];
      for(const [k,o]of group.children.entries()){
        const ok=f.intersectsObject(o),id=nodes[k][0];
        if(check.has(id)){assert.equal(check.get(id),ok);objectChecks++}
        if(!f.intersectsBox(b)){
          assert(!ok&&check.get(id)===false&&!pre.has(id)&&!drawn.has(id));
        }
      }
      if(!f.intersectsBox(b))misses.push(i);else kept.push(i);
    }
    const stat={input:x,verified:objectChecks,groupsOut:misses.length,
      leavesOut:misses.reduce((n,i)=>n+lists[i].length,0),
      targetChecks:[...check.keys()].filter(id=>ids.has(id)).length,
      submitted:[...drawn].filter(id=>ids.has(id)).length};
    assert.equal(stat.verified,stat.targetChecks);
    totals.push(stat);shots.push({x,pv,f,misses,kept,stat,lists,mirror:q.mirror.pv});
  }
  const record={base:pin,original,web,archive:signed,sourceFiles:identity.files,three:T.REVISION,
    roots:44,leaves:6495,sets:sets.length,sourceLeaves:all.length,materials:materialCount,
    outside:[7,46,3],capOwners:sets.filter(Boolean).length,capLeaves:all.length-eligible,
    capsHeld:caps.size,chosen,signature,eligible,eligibleMaterials:mats.size,vertices,triangles,
    originalMatches:target,poses:totals,observation:'Four stock survey, no new browser'};
  return {code,record,groups,T,scene,shots,chosen,source};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)
  console.log(JSON.stringify((await replay(...process.argv.slice(2).map(p=>resolve(p)))).record));
