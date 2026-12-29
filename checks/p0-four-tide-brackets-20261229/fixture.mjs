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

export async function measure(base,survey,alternative){
  const code=join(base,'coach'),req=createRequire(join(code,'package.json')),T=req('three'),ts=req('typescript');
  assert.equal(T.REVISION,'180');assert.equal(ts.version,'5.9.3');
  assert.deepEqual(tree(code),{files:857,sum:original});
  const proof=json(join(base,'proof.json')),end=json(join(survey,'end.json'));
  assert.equal(proof.base,pin);assert.equal(proof.source,original);assert.equal(proof.web,web);
  assert.equal(end.web,web);assert.equal(end.launcher,proof.launcher);
  assert.equal(end.mode,'survey');assert.equal(end.init.fresh,true);assert.equal(end.init.offline,true);
  assert.equal(end.errors.length,0);assert.equal(end.warm,'complete');
  const cart='src/cartography/',forge='studio/forge/',example='studio/examples/m02/';
  const src=p=>read(join(code,p),'utf8'),input=p=>json(join(code,example+p+'.json'));
  function moduleFrom(text,overrides={}){
    const exports={};
    const js=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
    new Function('exports','require',js)(exports,s=>{
      if(Object.hasOwn(overrides,s))return overrides[s];
      assert.equal(s,'three');return T;
    });
    return exports;
  }
  const line=moduleFrom(src(cart+'rail-line.ts')),volume=moduleFrom(src(cart+'rail-volume.ts'));
  const shaft=moduleFrom(src(forge+'m02-long-shaft.ts'));
  const lift=moduleFrom(src(cart+'rail-lift.ts'),{'../../studio/forge/m02-long-shaft':shaft});
  const leads=moduleFrom(src(forge+'m02-shaft-leads.ts'),{'./m02-long-shaft':shaft,
    '../../src/cartography/rail-line':line,'../../src/cartography/rail-lift':lift});
  const pair=leads.buildShaftLeads(input('tide-ledge.route').map.runs[0],
    input('silver-ridge.route').map.runs[0],input('ridge-tide-link.recipe'));
  const {c,g,plan}=pair;
  const [p0,p1]=lift.checkLoadedLiftPortPair(c,g.center,g.forward,g.low,g.high);
  const spec={id:c.id,center:[...g.center],forward:[...g.forward],riseM:c.measuredRiseM,
    deckLengthM:c.deckLengthM,widthM:c.deckWidthM,gaugeM:1.06,cartHalfM:1.2,travelS:c.measuredRiseM/c.maxSpeedMps,
    lowPort:{position:p0,tangent:[...g.forward],gaugeM:1.06},highPort:{position:p1,tangent:[...g.forward],gaugeM:1.06}};
  const script=src(cart+'rail-lift-view.ts'),view=moduleFrom(script,{'./rail-volume':volume});
  function mount(fn,sections=plan.sections,fixture=spec){
    const scene=new T.Scene(),root=new T.Group(),entries=[],changes=[];
    root.name=pair.map.id;scene.add(root);
    const device=fn(root,fixture,(p,size,yaw,kind,segment)=>{
      const index=entries.length;
      entries.push([p.toArray(),size.slice(),yaw,kind,segment]);
      return {setTranslation(p){changes.push([index,p.x,p.y,p.z])}};
    },2.60,sections);
    scene.updateMatrixWorld(true);
    return {scene,root,device,entries,changes,structure:device.structure};
  }
  const baseline=mount(view.mountRailLift);
  const {structure,entries}=baseline;
  const fixed=structure.children.filter(o=>o.geometry?.type==='BoxGeometry');
  const brackets=fixed.filter(o=>o.material.color.getHex()===0x789092);
  const sleeves=fixed.filter(o=>o.material.color.getHex()===0x48565c);
  const chosen=[...brackets,...sleeves];
  const bound=o=>{
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
    return o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld);
  };
  const counts={base:pin,tree:original,web,factory:digest(script),three:T.REVISION,bays:plan.sections.length,
     fixed:fixed.length,entries:entries.length,bracketAndTab:brackets.length,sleeve:sleeves.length,
     members:chosen.length};

  assert.deepEqual([counts.bays,fixed.length,entries.length,brackets.length,sleeves.length,chosen.length],[8,274,325,144,28,172]);
  const candidate=new Set(chosen);
  assert.equal(candidate.size,172);
  for(const pos of [brackets,sleeves]){
    assert(pos.every(o=>o.material===pos[0].material&&o.geometry===chosen[0].geometry));
    const peers=[];baseline.root.traverse(o=>{if(o.material===pos[0].material)peers.push(o)});
    assert.deepEqual(peers.map(o=>o.id),pos.map(o=>o.id));
  }
  const geo=brackets[0].geometry;
  assert.equal(geo.attributes.position.count,24);assert.equal(geo.attributes.normal.count,24);
  assert.equal(geo.attributes.uv.count,24);assert.equal(geo.index.count,36);
  const aabb=new T.Box3();
  const refs=new Map();
  for(const o of chosen){
    assert(o.parent===structure&&o.visible&&o.frustumCulled&&!o.castShadow&&!o.receiveShadow);
    assert(!o.material.transparent&&o.material.depthWrite&&o.material.side===T.FrontSide);
    assert(o.quaternion.equals(new T.Quaternion())&&o.scale.toArray().every(v=>v>0));
    assert.equal(o.material.map,null);
    aabb.expandByObject(o);refs.set(o,o.matrixWorld.clone());
  }
  const center=aabb.getCenter(new T.Vector3()),half=aabb.getSize(new T.Vector3()).multiplyScalar(.5);
  const inside=f=>f.planes.every(({normal:n,constant:b})=>
    n.dot(center)+b>Math.abs(n.x)*half.x+Math.abs(n.y)*half.y+Math.abs(n.z)*half.z+1e-5);
  const cases=[],poses=[];
  for(const x of [0,-75,115,288]){
    const q=json(join(survey,'sample'+x+'.json')),vs=q.nodes,byId=new Map(vs.map(v=>[v[0],v]));
    assert(q.state.safe&&vs.length===14764);
    const tide=vs.find(v=>v[2]===pair.map.id),yard=vs.find(v=>v[2]===pair.map.id+'.exchange.physical-lab');
    assert(tide&&yard);
    function belongs(v,root){
      while(v&&v!==root)v=byId.get(v[1]);
      return !!v;
    }
    const tideItems=vs.filter(v=>belongs(v,tide)),yardItems=vs.filter(v=>belongs(v,yard));
    const boxes=yardItems.filter(v=>v[1]===yard[0]&&v[3]==='Mesh'&&v[10]==='BoxGeometry');
    const sills=boxes.filter(v=>/\.sill\.\d+\.[lr]$/.test(v[2]));
    const bases=boxes.filter(v=>/\.sill\.\d+\.[lr]\.foot\.\d+$/.test(v[2]));
    assert.equal(sills.length,104);assert.equal(bases.length,104);
    assert.equal(new Set([...sills,...bases].map(v=>v[12])).size,2);
    const existing=yardItems.filter(v=>v[1]===yard[0]&&v[3]==='InstancedMesh');
    assert.equal(existing.length,53);
    counts.yardTrack={batches:existing.length,pieces:existing.reduce((s,v)=>s+v[9],0)};
    const host=tideItems.find(v=>v[1]===tide[0]&&v[4]===structure.children.length);
    const live=tideItems.filter(v=>v[1]===host[0]),ids=new Map(),materials=new Map();
    assert.equal(live.length,284);
    for(const [i,o]of structure.children.entries()){
      const v=live[i];
      if(!o.isMesh){assert.equal(v[3],'Group');continue}
      assert.equal(v[10],o.geometry.type);assert.equal(v[16],o.material.type);
      assert(v[15]&&v[5]&&v[8]&&!v[6]&&!v[7]&&!v[18]);
      const b=bound(o);assert.deepEqual(v[14],[...b.center.toArray(),b.radius]);
      ids.set(o,v[0]);
      if(!candidate.has(o))continue;
      if(materials.has(v[12]))assert.equal(materials.get(v[12]),o.material);
      materials.set(v[12],o.material);
    }
    assert.equal(ids.size,282);assert.equal(materials.size,2);
    const allowed=new Set(chosen.map(o=>ids.get(o)));
    assert(vs.every(v=>!materials.has(v[12])||allowed.has(v[0])));
    const frame={input:x,total:q.frame.main[0]+q.frame.mirror[0]+q.frame.grade[0]};
    for(const eye of ['mirror','main','mainShadow','mirrorShadow']){
      const channel=q[eye],draw=new Map(channel.draw.map(([i,n,t])=>[i,[n,t]]));
      const count=list=>list.reduce((c,v)=>c+(draw.get(v[0])?.[0]??0),0);
      const row={tide:count(tideItems),transfer:count(yardItems),sills:count(sills),pierBases:count(bases),
        trackBatches:count(existing)};
      if(eye.endsWith('Shadow')){assert(!row.tide&&!row.transfer);frame[eye]=0;continue}
      const pv=new T.Matrix4().fromArray(channel.pv),f=new T.Frustum().setFromProjectionMatrix(pv);
      const visible=chosen.filter(o=>f.intersectsObject(o));
      const a=visible.map(o=>ids.get(o)).sort((l,r)=>l-r);
      const real=channel.draw.filter(([i])=>allowed.has(i));
      assert.deepEqual(a,real.map(d=>d[0]).sort((l,r)=>l-r));
      assert(real.every(d=>d[1]===1&&d[2]===12));
      const full=inside(f);
      if(full)assert.equal(visible.length,chosen.length);
      Object.assign(row,{eligible:visible.length,full,projected:full?2:visible.length,delta:full?visible.length-2:0});
      if(x===0||x===-75)assert.deepEqual([row.tide,row.transfer,row.eligible,row.delta],[407,401,172,170]);
      frame[eye]=row;
      cases.push({x,eye,pv,f,full,visible});
    }
    poses.push(frame);
  }
  counts.poses=poses;
  const deck=structure.children[0],weight=structure.children[1];
  const roles=[deck,weight,...deck.children.filter(o=>o.isGroup),...structure.children.filter(o=>o.geometry?.type==='CylinderGeometry'&&o.geometry===structure.children.at(-1).geometry)];
  assert.equal(roles.length,8);
  const before=roles.map(o=>o.matrixWorld.clone());
  const movement=[];
  for(const [h,a,b]of [[0,0,1],[.25,1,1],[.5,1,1],[1,1,0],[0,0,1]]){
    const state={heightM:h*spec.riseM,gate:{rear:a,front:b},boardOpen:a===0,releaseOpen:b===0};
    const result=baseline.device.draw(state),readback=baseline.device.assembly();
    assert.equal(readback.contacts.length,356);
    for(const o of chosen)assert(refs.get(o).equals(o.matrixWorld));
    movement.push({state,result,readback,changes:baseline.changes.splice(0)});
    if(h===.5)counts.movingAtMid=roles.filter((o,i)=>!o.matrixWorld.equals(before[i])).length;
  }
  counts.fixture={steps:movement.length,contacts:movement[0].readback.contacts.length,unchanged:chosen.length*movement.length,
    movingCallbacks:movement.reduce((sum,v)=>sum+v.changes.length,0)};
  assert(counts.movingAtMid>=6);
  const result={counts,base,survey,code,T,plan,spec,script,moduleFrom,volume,mount,baseline,brackets,sleeves,chosen,geo,cases,movement};
  return alternative?alternative(result):counts;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)
  console.log(JSON.stringify(await measure(...process.argv.slice(2).map(p=>resolve(p)))));
