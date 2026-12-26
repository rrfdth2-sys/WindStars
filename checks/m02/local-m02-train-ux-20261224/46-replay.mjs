// Native gameplay replay in an isolated extracted source/ directory. No browser or user save.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve,dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(resolve('package.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const file=f=>fs.readFileSync(resolve(f));
const T=await import(pathToFileURL(resolve(dirname(require.resolve('three')),'three.module.js')));
const {GLTFLoader}=await import(pathToFileURL(require.resolve('three/addons/loaders/GLTFLoader.js')));
const esbuild=require('esbuild');
const rapier=dirname(require.resolve('@dimforge/rapier3d-compat'));
assert.equal(JSON.parse(file(join(rapier,'package.json'))).version,'0.17.3');
assert.equal(T.REVISION,'180');
globalThis.location=new URL('https://appassets.androidplatform.net/index.html');
globalThis.self=globalThis;
// Headless texture sinks only. Positions, bounds, gameplay, collisions and player state use the real modules.
globalThis.document={createElement(tag){
  assert.equal(tag,'canvas');
  return {getContext(){return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}};
}};
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const {MeshoptDecoder}=await import(pathToFileURL(require.resolve('three/addons/libs/meshopt_decoder.module.js')));
const baseline=file(process.argv[2]).toString('utf8'),patched=file('src/game.ts').toString('utf8');
const pins={
  'src/game.ts':'ddd4b17d4c0b78518e0e938c71f615967133ed6ed0fa38d1da54e6684679ba40',
  'src/physics.ts':'e01b862a1ed54a67ec2bceabf92f138a50aa686a14ae970ff0e0add41790f00a',
  'src/main.ts':'950f78f1ba228b864ea1bf771da105dfcb32258e2cdfafb29d666d1c447d7220',
  'src/cartography/props.ts':'1e17a19041eb8af60acbf41c5330f6426123e52a7c0de53606148de09bcc6322',
  'src/cartography/active.ts':'20bdb209ae7cec07e5e715d9917016626267d77e30ceafd2ff263a0684566b1b',
  'src/cartography/world.json':'1d1a555e5e3470e30f849f63c75c312d689146e6111be237b9433456cb768eb7',
  '../inputs/field-habitat-v1/districts.json':'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
  '../preview/scenery.glb':'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7',
  '../preview/pavilion.glb':'e0b00a21b62f9e806d8bcc8e1f578975e45d451cbbfc3a37c27c86122a28c15c',
  '../preview/pavilion-far.glb':'8c96697b11121e0f7316ceb34cb9e5d54644a890ec645f1fb9fda80253f58e1a'
};
assert.equal(sha(baseline),'9015aef736a75e971b55c2b477b8404bd5f31dc62b82aea86f8d4d897406ba81');
for(const [f,digest] of Object.entries(pins))assert.equal(sha(file(f)),digest,f);
assert.equal(esbuild.version,'0.25.12');
const glbs=await Promise.all(['pavilion','pavilion-far','scenery'].map(async name=>{
  const data=file('../preview/'+name+'.glb');
  return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')).scene;
}));
const [house,far,collection]=glbs;
const district=resolve('../inputs/field-habitat-v1/districts.json');
async function build(source,enable){
  const env={DEV:false,PROD:true,VITE_WS_M02_WORLD:'1',VITE_WS_M02_DUAL:'1',VITE_WS_M02_UNIFIED:'1',VITE_WS_ANDROID_RAIL_PREVIEW:'',VITE_WS_PRIVATE_M02_WALK_CLIMB:enable?'1':''};
  const bundle=await esbuild.build({
    stdin:{contents:[
      'export {Adventure} from "./src/game";',
      'export {Physics,initPhysics,step} from "./src/physics";',
      'export {populate,prefab} from "./src/cartography/props";',
      'export {layout} from "./src/cartography/layout";',
      'export {valley} from "./src/valley";',
      'export {scenery} from "./src/world/scenery";',
      'export {blockers} from "./src/nature";',
    ].join('\n'),resolveDir:process.cwd(),loader:'ts'},
    plugins:[{name:'checked-inputs',setup(b){
      b.onResolve({filter:/^@dimforge\/rapier3d-compat$/},()=>({path:join(rapier,'rapier.es.js')}));
      b.onResolve({filter:/^\.\/districts\.json$/},a=>a.importer.replaceAll('\\','/').endsWith('/cartography/active.ts')?{path:district}:undefined);
      b.onLoad({filter:/[\\/]src[\\/]game\.ts$/},()=>({contents:source,loader:'ts',resolveDir:resolve('src')}));
    }}],
    bundle:true,write:false,metafile:true,platform:'node',format:'esm',target:'es2022',external:['three'],
    define:{'import.meta.env':JSON.stringify(env),__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'false'},
  });
  const tmp=fs.mkdtempSync(resolve('.m02-replay-'));
  const out=join(tmp,'native.mjs');
  try{
    fs.writeFileSync(out,bundle.outputFiles[0].contents);
    const M=await import(pathToFileURL(out));
    await M.initPhysics();
    assert.equal(M.step,1/60);
    return M;
  }finally{fs.unlinkSync(out);fs.rmdirSync(tmp)}
}
function world(M){
  const scene=new T.Scene(), phys=new M.Physics();
  M.blockers.length=0;
  const zone=M.valley(scene,phys,house,far,collection);
  M.populate(scene,phys,house,collection);
  M.scenery(scene,phys,collection);
  const f=M.layout.features.filter(f=>f.id==='meadow-stone');
  assert.equal(f.length,1);assert(f[0].solid);
  const rock=M.prefab(collection,f[0]);
  rock.position.set(...f[0].points[0].slice(0,3));
  const box=new T.Box3().setFromObject(rock);
  const center=box.getCenter(new T.Vector3()).toArray().map(Math.fround);
  const half=box.getSize(new T.Vector3()).multiplyScalar(.5).toArray().map(Math.fround);
  const matches=[];
  phys.world.forEachCollider(c=>{
    const t=c.translation();
    if(t.x===center[0]&&t.y===center[1]&&t.z===center[2])matches.push(c);
  });
  assert.equal(matches.length,1);
  const stone=matches[0],e=stone.halfExtents();
  assert.deepEqual([e.x,e.y,e.z],half);
  assert(stone.isEnabled()&&!stone.isSensor());
  const game=new M.Adventure(scene,phys,zone,()=>{});
  return {game,phys,stone,top:center[1]+half[1],face:center[0]+half[0]};
}

// Derived from trace.rows of 45-interrupted.json, blob f9d35a93d77bdb27f3f2b581b3cc6e3048603940.
// samplesSHA256 = sha(JSON.stringify(rows.map(r=>[r[1]-rows[0][1], ...r.slice(2,6)]))).
const history=[
  {
    "mode": "d19",
    "initialStep": 474,
    "events": [
      [
        "keydown",
        "KeyD",
        1
      ],
      [
        "keyup",
        "KeyD",
        8
      ],
      [
        "keydown",
        "KeyA",
        11
      ],
      [
        "keyup",
        "KeyA",
        21
      ]
    ],
    "rows": 44,
    "samplesSHA256": "4d8f36967cbb9d1c4f7a0f3a90a8d8c8bfd87ee76397bef6054d19b0439f16a5"
  },
  {
    "mode": "e21",
    "initialStep": 522,
    "events": [
      [
        "keydown",
        "KeyD",
        1
      ],
      [
        "keyup",
        "KeyD",
        9
      ],
      [
        "keydown",
        "KeyA",
        12
      ],
      [
        "keyup",
        "KeyA",
        24
      ]
    ],
    "rows": 48,
    "samplesSHA256": "8340b49943db2563d54ef1751a06c7f5129b6d032f892d8b2fb5e60489c57471"
  }
];
const digest=x=>sha(JSON.stringify(x));
function replay(M,r,test='release'){
  const {game,phys,stone,top,face}=world(M);
  const ticks=r.events.map(([, ,index])=>(index-1)*6);
  const [,d,a,release]=ticks;
  const end=(r.rows-1)*6;
  const samples=[],frames=[],changes=[];
  let cell=phys.center;
  const dir=new T.Vector3();
  const stoneID=stone.handle;
  try{
    // Input axes from main.simulate at the original yaw 0. No spawn override or state writes.
    for(let n=1-r.initialStep;n<=end;n++){
      if(n>=0&&n%6===0)samples.push([n,...game.p.toArray(),phys.grounded]);
      let x=n<=0?0:n<=d?1:n<=a?0:n<=release?-1:0;
      const after=n-release;
      if(test==='hold'&&after>0&&after<=32)x=-1;
      if(test==='reverse'&&after>0&&after<=42)x=1;
      if(test==='tap'&&after>=2&&after<=7)x=-1;
      if(test==='reset'&&after===1)game.resetFootActions();
      if(test==='reset'&&after>=1&&after<=6)x=-1;
      if(test==='jump'&&after===1)game.press('jump');
      game.tick(dir.set(x,0,0),false,test==='jump'&&after===1,0);
      if(n<0){cell=phys.center;continue;}
      if(phys.center!==cell){
        changes.push([n,cell,phys.center]);
        cell=phys.center;
      }
      const ctrl=phys.controller;
      let side=false,upper=false;
      for(let j=0;j<ctrl.numComputedCollisions();j++){
        const h=ctrl.computedCollision(j);
        if(h?.collider?.handle!==stoneID)continue;
        side ||= Math.abs(h.normal1.y)<.56&&Math.abs(h.witness1.x-face)<.001;
        upper ||= h.normal1.y>.56&&Math.abs(h.witness1.y-top)<.001;
      }
      const p=game.p.toArray(),v=game.v.toArray();
      assert([...p,...v].every(Number.isFinite));
      assert(game.p.distanceTo(game.prev)<.33,'non-local displacement');
      assert.equal(game.air,!phys.grounded);
      assert(!game.fly&&!game.glide&&!game.swim&&!phys.support&&phys.capsule.isEnabled());
      frames.push({n,p,v,ground:phys.grounded,computed:ctrl.computedGrounded(),climb:game.climb,side,upper,wall:phys.wall,action:game.action});
    }
    assert(stone.isEnabled()&&!stone.isSensor()&&phys.world.getCollider(stoneID)===stone);
    assert.equal(frames.at(-1).ground,true);
    const first=frames.find(s=>s.wall&&s.side&&s.ground)?.n;
    assert.equal(first,r.mode==='d19'?115:127);
    const crossing=r.mode==='d19'?105:117;
    assert.deepEqual(changes.slice(0,2),[[2,'-1,3','0,3'],[crossing,'0,3','-1,3']]);
    assert(frames.slice(crossing,first+1).every(s=>s.ground&&s.computed));
    const contact=frames.slice(first),neutral=frames.slice(release+1,release+1+120);
    const air=contact.filter(s=>!s.ground),climbs=contact.filter(s=>s.climb).map(s=>s.n);
    const row=s=>[s.n,...s.p,s.v[1],+s.ground,+s.computed,+s.side,+s.upper,+s.climb];
    const tags=[0,d,a,first,first+1,release,release+1,release+24,release+60,release+120,end];
    const result={
      route:r.mode,test,ticks,first,changes,climbs,airSteps:air.length,
      releaseAir120:neutral.filter(s=>!s.ground).length,
      riseFromWallM:Math.max(...contact.map(s=>s.p[1]))-frames[first].p[1],
      maxDropStepM:Math.max(...contact.map((s,i)=>frames[first+i-1].p[1]-s.p[1])),
      finalXYZ:frames.at(-1).p,finalUpper:frames.at(-1).upper,
      traceSHA256:digest(frames),sampleSHA256:digest(samples),
      rows:[...new Set([...tags,...climbs])].sort((x,y)=>x-y).map(n=>row(frames[n])),
    };
    return {frames,result};
  }finally{phys.world.free()}
}
const evidence={
  scope:'Cloud native Adventure.tick + Physics.move, original valley/populate/scenery and terrain stream. No rendered frames, Windows, rail replay, APK or saves.',
  versions:{node:process.version,three:T.REVISION,rapier:'0.17.3',esbuild:esbuild.version},
  pins,original:sha(baseline),hz:60,gate:'VITE_WS_PRIVATE_M02_WALK_CLIMB=1 with unified=1 and no Android rail scope',
  columns:['step','x','y','z','vy','ground','computedGround','stoneSide','stoneUpper','climb'],
  samples:'Historical comparisons use pre-tick snapshots. Evidence rows are post-tick physical state.',
  runs:[],checks:[],
};
const source=await build(baseline,false);
const off=await build(patched,false);
const on=await build(patched,true);
const controls=[];
for(const route of history){
  const prev=replay(source,route),disabled=replay(off,route),fixed=replay(on,route);
  assert.equal(prev.result.sampleSHA256,route.samplesSHA256,'historical positions and grounding');
  assert.deepEqual(disabled.frames,prev.frames,'disabled changed a native gameplay step');
  const first=prev.result.first;
  assert.deepEqual(fixed.frames.slice(0,first+1),prev.frames.slice(0,first+1));
  assert.deepEqual(fixed.result.changes,prev.result.changes);
  assert.equal(prev.result.airSteps,route.mode==='d19'?40:30);
  assert.equal(prev.frames[first+1].v[1],3.28);
  assert(fixed.frames.slice(first).every(s=>s.ground&&s.computed&&!s.climb&&s.v[1]===0));
  assert(fixed.result.riseFromWallM<.015&&fixed.result.maxDropStepM<.015);
  assert(fixed.frames.slice(first).every(s=>Math.abs(s.p[0]-prev.frames[first].p[0])<.02));
  assert.equal(fixed.result.finalUpper,false);
  evidence.runs.push({original:prev.result,offTraceSHA256:disabled.result.traceSHA256,on:fixed.result,matchedSamples:route.rows});
  controls.push(fixed);
}
const last=history[1];
for(const test of ['hold','reverse','tap','reset','jump']){
  const {frames,result}=replay(on,last,test);
  const release=result.ticks.at(-1),after=frames.slice(release+1);
  assert.deepEqual(frames.slice(0,release+1),controls[1].frames.slice(0,release+1));
  if(test==='hold'){
    assert.equal(result.climbs[0],result.first+12);
    assert(after.some(s=>s.upper&&s.ground));
    assert(result.finalUpper&&result.finalXYZ[0]<-1.5&&result.finalXYZ[1]>19.2);
  }else if(test==='jump'){
    assert.equal(after[0].action,'jump');
    assert(after[0].v[1]>6&&result.riseFromWallM>1.5);
    assert(after.slice(-24).every(s=>s.ground));
  }else{
    assert(after.every(s=>s.ground&&s.computed&&!s.climb));
    if(test==='reverse'){
      assert(result.finalXYZ[0]-frames[release].p[0]>2);
      assert.equal(result.changes.at(-1)[2],'0,3');
    }
    else assert(Math.abs(result.finalXYZ[0]-frames[release].p[0])<.02);
  }
  evidence.checks.push(result);
}
evidence.status='PASS';
process.stdout.write(JSON.stringify(evidence,null,2)+'\n');

