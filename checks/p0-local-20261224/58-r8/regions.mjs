// Run the exact private solver helper, plus a read-only cross-check at the original Q trigger.
import assert from 'node:assert/strict';
import {join,resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {load,read,sha,sub,save} from './host.mjs';
import {useOverlay,view,files} from './overlay.mjs';
import {measure} from './meter.mjs';
assert.equal(process.argv.length,8,'node regions.mjs CHECKS57 WORK57 RECOVERY SEED OVERLAY NEW_DIR');
const [checks,work,rec,seed,overlay,out]=process.argv.slice(2).map(x=>resolve(x));
const env=await load(checks,work,rec,seed),candidate=view(env,overlay);
const req=createRequire(join(env.root,'package.json')),ts=req('typescript');
const es=join(dirname(req.resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const R=(await import(pathToFileURL(es))).default;await R.init();
assert.equal(R.version(),'0.17.3');
const name='src/world/solver-regions.ts',src=read(join(overlay,name));
assert.equal(sha(src),files[name][1]);
const js=ts.transpileModule(src+'\nexport {playerTiles58,key};',{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
assert(!js.diagnostics?.length);
const module={exports:{}};
new Function('require','exports','module',js.outputText)(
  mod=>{assert.equal(mod,'@dimforge/rapier3d-compat');return {default:R}},module.exports,module);
const {key,playerTiles58,createSolverRegions}=module.exports;

// Pack from ground-truth coordinates, then compare against a direct coordinate
// filter. Test exact extrema, seams, random 3D boxes, and the live Q span.
const xyz=new Map();
function add(a,b,c){const k=key(a,b,c);if(xyz.has(k))assert.deepEqual(xyz.get(k),[a,b,c]);xyz.set(k,[a,b,c])}
const limits=[-2048,-2047,-9,-1,0,1,15,2046,2047];
for(const a of limits)for(const b of limits)for(const c of limits)add(a,b,c);
let state=5840;
const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const coord=()=>Math.floor(rnd()*4096)-2048;
while(xyz.size<4096)add(coord(),coord(),coord());
const tiles=new Map([...xyz.keys()].map(k=>[k,[]]));
function check(box){
  const want=[...xyz].filter(([,p])=>p.every((v,i)=>v>=box[i]&&v<=box[i+3])).map(([k])=>k).sort((a,b)=>a-b);
  const actual=playerTiles58(box,tiles);assert.deepEqual(actual,want);
  return [box,want.length];
}
const samples=[check([-2048,-2048,-2048,2047,2047,2047]),check([-9,-8,-2,8,9,15])];
for(const n of limits)samples.push(check([n,n,n,n,n,n]));
for(let i=0;i<512;i++){
  const p=[coord(),coord(),coord()],q=[coord(),coord(),coord()];
  samples.push(check([...p.map((a,j)=>Math.min(a,q[j])),...p.map((a,j)=>Math.max(a,q[j]))]));
}
const broad=[-9,-8,-2,8,9,15];
assert.equal(playerTiles58(broad,new Map([...tiles,[Number.MAX_SAFE_INTEGER,[]]])),null);
for(const k of [1.5,NaN,Infinity,key(2048,0,0),key(-2049,0,0)]){
  assert.equal(playerTiles58(broad,new Map([[k,[]]])),null);
}
for(const v of [[-2049,0,0,1,1,1],[1,1,1,2048,1,1],[0,2,0,1,1,1],[NaN,1,1,1,1,1],[.5,0,0,1,1,1]]){
  assert.equal(playerTiles58(v,tiles),null);
}

// A real Rapier world independent of the host. Only the two shallow pieces
// are eligible. The standing obstacle must never disappear, even inside solve.
const w=new R.World({x:0,y:-9.81,z:0}),canvas={};
const plate=(x,h)=>w.createCollider(R.ColliderDesc.cuboid(.6,h,.6).setTranslation(x,0,0));
const near=plate(0,.05),far=plate(900,.05),wall=plate(901,1);
const regions=createSolverRegions(w,canvas,new Map());
assert.equal(canvas.__p0SolverRead().indexed,2);
const band={radius:.86};
function frame(verified,allow,mask,throws=false,x=0){
  regions.begin();regions.sweep(band,x,18,112,x,18,112,39.213,Math.fround(1/60),verified);regions.end();
  let calls=0;
  const op=()=>regions.run(allow,()=>{
    calls++;assert(near.isEnabled()&&wall.isEnabled());assert.equal(far.isEnabled(),!mask);
    if(throws)throw Error('injected solver stop');
  });
  if(throws)assert.throws(op,/injected solver stop/);else op();
  assert(calls===1&&near.isEnabled()&&far.isEnabled()&&wall.isEnabled());
}
frame(false,true,false);
frame(true,true,true);
frame(false,true,false); // Same band, exact previous box, authorization withdrawn.
frame(true,false,false);
frame(true,true,true,true);
frame(true,true,false,false,32760);
const stats=canvas.__p0SolverRead();
assert.equal(stats.bypass,4);assert.equal(stats.restored,2);
w.free();

// Instrument the one wide Q box independently. The dense enumeration here is
// diagnostic only. Production uses only the bounded remaining key set.
const host=env.stage('dash',out);
const script=useOverlay(host.code,env,'on',overlay);
const sample=[
  'if(!valid(now)){',
  '  const volume=(A-a+1)*(B-b+1)*(C-c+1);',
  '  if(!player58||volume!==5832||stats.steps!==39)throw Error("unexpected box");',
  '  const expected:number[]=[],seen=new Set<number>();',
  '  visit(now,k=>{if(tiles.has(k)){expected.push(k);for(const h of tiles.get(k)??[])if(cold.has(h))seen.add(h)}});',
  '  const actual=playerTiles58(now,tiles);',
  '  if(!actual||expected.length!==actual.length||expected.some((x,i)=>x!==actual[i]))throw Error("mismatch");',
  '  Object.defineProperty(canvas,"__regionProof",{value:{tick:stats.steps+1,now,speed,r,volume,visited:expected.length,',
  '    live:seen.size,registered:stats.tiles,unvisited:tiles.size,remaining:cold.size}});',
  '}'
].join('\n');
const hooked=sub(script,"      name: 'pinned-r8-world',",[
  "      name: 'pinned-r8-world',",
  '      transform(code,id){',
  '        if(!id.endsWith("/world/solver-regions.ts"))return null;',
  '        const token="if(valid(now)){visit(now,wake);last.set(band,now);}";',
  '        assert.equal(code.split(token).length,2);',
  '        return code.replace(token,()=>'+JSON.stringify(sample)+'+token);',
  '      },'
].join('\n'));
const report=host.run(measure(sub(hooked,'  report.guards={proof:', '  report.box=canvas.__regionProof;\n  report.guards={proof:')));
assert.deepEqual(report.path,host.original.path);
const {box}=report;
assert(box.tick===40&&box.volume===5832&&box.visited===188&&box.live===328&&box.remaining===4998);
assert(!report.firstFallback&&report.samples.every(s=>s.bypass===0));
assert.equal(report.samples[39].masked,box.remaining-box.live);
const result={candidate,occupiedLimit:4096,boxes:samples.length,checks:samples.length*tiles.size,
  negative:11,geometricSHA:sha(JSON.stringify(samples)),synthetic:{steps:stats.steps,bypass:stats.bypass,restored:stats.restored},
  box,stockQ:{trace:report.path.trace,bypass:report.samples.at(-1).bypass,masked40:report.samples[39].masked}};
save(join(out,'regions.json'),result);
console.log(JSON.stringify(result));
