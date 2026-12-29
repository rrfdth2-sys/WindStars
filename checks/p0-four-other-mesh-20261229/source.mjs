// Only original, sealed Four inputs. No save, game tick, dispatch or physical action.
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


const [base,survey]=process.argv.slice(2).map(x=>resolve(x));
const code=join(base,'coach'),req=createRequire(join(code,'package.json')),T=req('three'),ts=req('typescript');
const inputs=tree(code);
assert.deepEqual(inputs,{files:857,sum:original});assert.equal(T.REVISION,'180');
assert.equal(json(join(survey,'end.json')).web,web);
const range=(file,a,b)=>read(join(code,'src',file+'.ts'),'utf8').split('\n').slice(a-1,b).join('\n')+'\n';
const cav=(a,b)=>range('world/caverns',a,b);
const {mergeGeometries}=await import(pathToFileURL(join(code,'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js')));
const input=range('art',4,41)+range('world/strata',7,7)+range('batch',3,54)+
  'export function produce(scene,phys,glow){\n'+cav(25,25)+cav(148,217)+cav(231,253)+
  cav(276,276)+cav(343,392)+cav(395,416)+'return {root,lamp,neon};}';
const exports={};
const result=ts.transpileModule(input,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS},reportDiagnostics:true});
assert.equal(result.diagnostics.length,0);
new Function('exports','T','mergeGeometries',result.outputText)(exports,T,mergeGeometries);
const scene=new T.Scene(),external={box:0,disc:0,glow:0};
// Only count independent calls at the boundary. Never load physics or replay a save.
const {root,lamp,neon}=exports.produce(scene,{box(){external.box++},disc(){external.disc++}},()=>external.glow++);
scene.updateMatrixWorld(true);
const selected=[];
root.traverse(o=>{if(o.isMesh&&(o.material===lamp||o.material===neon))selected.push(o)});
assert.equal(selected.length,90);
const snapshot=selected.map(o=>[o.parent,o.geometry,o.material,o.matrixWorld.clone()]);
exports.batch(scene);scene.updateMatrixWorld(true);
for(const [i,o] of selected.entries()){
  const [parent,g,m,matrix]=snapshot[i];
  assert(o.parent===parent&&o.geometry===g&&o.material===m&&o.matrixWorld.equals(matrix));
  assert(o.isMesh&&!o.isInstancedMesh&&o.frustumCulled&&o.visible&&o.castShadow&&o.receiveShadow);
  assert(m.isMeshBasicMaterial&&!m.transparent&&!m.map&&!m.displacementMap&&!m.vertexColors&&!m.alphaMap);
  assert(m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&!o.customDepthMaterial&&!o.customDistanceMaterial);
  assert(o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&o.onBeforeShadow===T.Object3D.prototype.onBeforeShadow);
  assert(!o.morphTargetInfluences&&!o.isSkinnedMesh);
  g.computeBoundingSphere();
}
function stream(g){
  const hash=createHash('sha256');
  assert.deepEqual(Object.keys(g.attributes).sort(),['normal','position','uv']);
  for(const [key,attr]of Object.entries({...g.attributes,index:g.index})){
    hash.update(key+'\0');
    if(!attr){hash.update('none');continue}
    const a=attr.array;
    hash.update([attr.itemSize,attr.normalized,a.constructor.name,a.length].join()+'\0');
    hash.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
  }
  return hash.digest('hex');
}
function group(list,fn){
  const m=new Map();for(const v of list){const k=fn(v);if(!m.has(k))m.set(k,[]);m.get(k).push(v)}
  return [...m.values()];
}
const summary={pin,inputs,web,engine:T.REVISION,ts:ts.version,external,retained:90,subsets:{},rows:[]};
for(const [name,mat] of [['neon',neon],['amberArch',lamp]]){
  const members=selected.filter(o=>o.material===mat);
  summary.subsets[name]={
    count:members.length,geometries:group(members,o=>o.geometry).length,
    streams:group(members,o=>stream(o.geometry)).length,
    shapes:Object.fromEntries(group(members,o=>o.geometry.type).map(g=>[g[0].geometry.type,g.length])),
    triangles:members.reduce((s,o)=>s+(o.geometry.index??o.geometry.attributes.position).count/3,0)
  };
}
const lanes=['main','mirror','mainShadow'];
for(const x of [0,-75,115,288]){
  const q=json(join(survey,'sample'+x+'.json'));
  const byId=new Map(q.nodes.map(v=>[v[0],v]));
  const host=q.nodes.find(v=>v[2]==='s4/crystal-spring-stock')[1];
  function owner(v){
    while(v[1]!==q.nodes[0][0]&&byId.has(v[1]))v=byId.get(v[1]);
    return v[0];
  }
  const families=group(q.nodes.filter(v=>owner(v)===host&&v[3]==='Mesh'&&v[16]==='MeshBasicMaterial'),v=>v[12]);
  assert.deepEqual(families.map(g=>g.length).sort((a,b)=>a-b),[1,4,14,76]);
  const frusta=lanes.map(k=>new T.Frustum().setFromProjectionMatrix(new T.Matrix4().fromArray(q[k].pv)));
  const calls=lanes.map(k=>new Map(group(q[k].draw,d=>d[0]).map(g=>[g[0][0],g])));
  const row={x,tested:0,calls:[0,0,0],triangles:[0,0,0]};
  for(const mat of [neon,lamp]){
    const members=selected.filter(o=>o.material===mat);
    const rows=families.find(g=>g.length===members.length);
    assert.equal(group(rows,v=>v[11]).length,group(members,o=>o.geometry).length);
    for(const [j,o] of members.entries()){
      const v=rows[j],g=o.geometry,s=g.boundingSphere.clone().applyMatrix4(o.matrixWorld);
      assert.equal(g.type,v[10]);assert(v[5]&&v[6]&&v[7]&&v[8]&&v[15]&&!v[18]&&!v[20]);
      assert.deepEqual([...s.center.toArray(),s.radius],v[14]);
      const triangles=(g.index??g.attributes.position).count/3;
      for(const [k,f]of frusta.entries()){
        const hit=f.intersectsObject(o),actual=calls[k].get(v[0])??[];
        assert.deepEqual(actual,hit?[[v[0],1,triangles]]:[]);
        row.tested++;if(hit){row.calls[k]++;row.triangles[k]+=triangles}
      }
    }
  }
  assert.equal(row.tested,270);summary.rows.push(row);
}
console.log(JSON.stringify(summary));
