// Replay original integration statements against the native trajectory.
// No DOM rendering, game action simulation, camera capture or browser.
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {resolve,dirname,basename,join} from 'node:path';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {m,V,sha,bank,reads} from './m03-jade-link-host.local.mjs';

const nativeFile=resolve(process.argv[3]),out=resolve(process.argv[2]);
const src='src/main.ts',moduleName='src/cartography/m03-jade-link.local.ts';
const host=read(src,'utf8'),code=read(moduleName,'utf8');
const evidence=JSON.parse(read(nativeFile));
assert.equal(evidence.status,'NATIVE_SAME_CART_ROUNDTRIP');
const track=read(join(dirname(nativeFile),'private',basename(nativeFile)+'.trajectory.json'));
assert.equal(sha(track),evidence.proof.sha256);
const trace=JSON.parse(track);
for(const [file,hash] of Object.entries(evidence.hashes))if(file!==src)assert.equal(sha(read(file)),hash,file);
const mount=host.match(/  const jadeLink = [^;]*: undefined;/g);
const hud=host.match(/      if\(target&&!wet\)routeHud.textContent=target;\s*if\(jadeLink\)\{[^}]*\}/g);
assert.equal(mount?.length,1);assert.equal(hud?.length,1);
assert(host.indexOf('rail?.updateUI();')<host.indexOf(hud[0]));
assert(!/localStorage|sessionStorage|\.setItem\(|createCollider|new .*Light|new .*Mesh|addEventListener|setTimeout|\.warp\(|\.board\(/.test(code));
const entry=`export async function mount(world,canvas){
  ${mount[0]}
  return function frame(p,layer,opts={}){
    const routeHud={textContent:"original"},target=opts.target,wet=opts.wet,signed=opts.signed,
      wayfinding={signs:true,...opts.wayfinding},lens=opts.lens,dialog={open:opts.dialog},
      rail=opts.noRail?null:{busy:()=>opts.riding},phys={grounded:!opts.airborne},game=opts.game??{};
    ${hud[0]}
    return routeHud.textContent;
  }
}`;
const flag='VITE_WS_PRIVATE_M03_JADE_LINK';
const base={VITE_WS_M02_UNIFIED:'1',VITE_WS_RECOVERY_SEALED_FORGE:'1',VITE_WS_U01_V2_COPY:'1'};
const marker=()=>m.layout.features.filter(f=>f.kind==='mark').map(f=>{
  const [x,y,z,layer]=f.points[0];return {id:m.networkId(f.id),title:f.title,at:new V(x,y,z),layer};
});
const world={markers:marker()},park=Object.freeze({m02Station:bank.id,m02Speed:'0.00000',
  m02Cart:evidence.parked.cart.map(v=>v.toFixed(5)).join(',')});
const loadState=[];
async function compile(label,opt={},privateCreek=true){
  const env={...base,...opt};
  const bundle=await build({stdin:{contents:entry,resolveDir:resolve('src'),loader:'ts'},format:'cjs',target:'node24',
    platform:'node',bundle:true,write:false,logLevel:'silent',minify:true,
    define:{__WS_PRIVATE_CREEK__:String(privateCreek),'import.meta.env':JSON.stringify(env)},
    plugins:[{name:'same-registries',setup(b){
      b.onResolve({filter:/^\.\/(active|layout)$/},a=>({path:a.path,external:true}));
    }}]});
  const mod={exports:{}},dependencies=[];
  new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,k=>{
    assert(['./active','./layout'].includes(k),k);dependencies.push(k);return m;
  });
  const frame=await mod.exports.mount(world,{dataset:park});
  loadState.push({label,dependencies:dependencies.slice()});
  return {frame,mount:mod.exports.mount};
}
const point=(x,y,z)=>new V(x,y,z),photo=point(174,.84,174);
const on={[flag]:'1'};
for(const [label,opt,priv] of [
  ['absent',{}],['zero',{[flag]:'0'}],['not-one',{[flag]:'true'}],['ordinary',on,false],
  ['other-world',{...on,VITE_WS_M02_UNIFIED:'0'}],['unsealed',{...on,VITE_WS_RECOVERY_SEALED_FORGE:'0'}],
  ['no-copy',{...on,VITE_WS_U01_V2_COPY:'0'}],['Android',{...on,VITE_WS_ANDROID_RAIL_PREVIEW:'1'}],
  ['other-pilot',{...on,VITE_WS_M03_RIVER_LOOKOUT:'1'}]
]){
  const {frame}=await compile(label,opt,priv);assert.equal(frame(photo,'L-1'),'original');
  assert.equal(loadState.at(-1).dependencies.length,0);
}
const {frame,mount:make}=await compile('enabled',on);
assert.equal(loadState.at(-1).dependencies.length,2);
const both=await compile('with-existing-art',{...on,VITE_WS_PRIVATE_M03_CREEKWIND_FORK:'1',VITE_WS_PRIVATE_M03_MIRROR_NORTH:'1'});
const transitions=[],captions=[],counts={out:0,back:0};
let suppressed=0;
for(const [tick,[x,y,z,grounded,layer,,,,heading]] of trace.entries()){
  const p=Object.freeze(point(x,y,z)),opts={airborne:!grounded};
  const cue=frame(p,layer,opts);assert.equal(both.frame(p,layer,opts),cue);
  if(!grounded||z>197.25){assert.equal(cue,'original');suppressed++}
  if(cue!=='original'){
    assert(x>=139&&x<=174.48&&z>=173.55&&z<=197.25&&grounded);
    assert(Math.hypot(x-176,z-194)>=1.77);
    assert(cue.length<=22);counts[heading]++;
  }
  if(cue!==captions.at(-1))transitions.push({tick,heading,xyz:[x,y,z],cue});
  captions.push(cue);
}
assert.equal(captions.length,evidence.proof.ticks);
assert(counts.out>700&&counts.back>700);
for(const [heading,words] of [['out',['栖月桥','向北下坡','听水洞摄影点']],['back',['朝灯山道','栖月桥','栖月西岸']]]){
  for(const token of words)assert(transitions.some(q=>q.heading===heading&&q.cue.includes(token)),token);
}
const noGuide=[];
for(const [name,opts] of Object.entries({
  tracked:{target:'tracked'},wet:{wet:true},physicalSign:{signed:true},userSignsOff:{wayfinding:{signs:false}},
  caveTarget:{wayfinding:{target:{}}},camera:{lens:true},dialog:{dialog:true},riding:{riding:true},noRail:{noRail:true},
  footLost:{airborne:true},air:{game:{air:true}},fly:{game:{fly:true}},glide:{game:{glide:true}},
  climb:{game:{climb:true}},swim:{game:{swim:true}}
})){
  assert.equal(frame(photo,'L-1',opts),opts.target??'original',name);noGuide.push(name);
}
for(const [name,p,layer] of [
  ['wrong-level',photo,'L0'],['sky',point(174,112,174),'L-1'],['off-ramp',point(175,1,174),'L-1'],
  ['past-survey',point(174,.2,172.5),'L-1'],['platform',point(...bank.platform.center),'L0'],
  ['marker',point(176,8,194),'L0'],['bad-height',point(174,NaN,174),'L-1'],
  ['bad-x',point(NaN,1,174),'L-1'],['bad-z',point(174,1,NaN),'L-1']
]){
  assert.equal(frame(p,layer),'original',name);noGuide.push(name);
}
for(const [name,patch] of [['absent',{}],['not-parked',{...park,m02Station:''}],
  ['moving',{...park,m02Speed:'1.00000'}],['remote-cart',{...park,m02Cart:'0,0,0'}]]){
  const guarded=await make(world,{dataset:patch});assert.equal(guarded(photo,'L-1'),'original');noGuide.push(name);
}
for(const checked of [[],marker().map(row=>({...row,at:row.at.clone().add(new V(.1,0,0))}))]){
  const absent=await make({markers:checked},{dataset:park});assert.equal(absent(photo,'L-1'),'original');
}
const direct=await make(world,{dataset:park});
assert.match(direct(photo,'L-1'),/听水洞摄影点/);
assert.equal(direct(point(153,8.35,196),'L0'),'original','no stale bearing after relocation');
for(const x of [153.05,152.9,153.4])assert.equal(direct(point(x,8.35,196),'L0'),'original');
assert.match(direct(point(154,8.35,196),'L0'),/向东/);
for(const x of [153.96,153.58,153.70])assert.match(direct(point(x,8.35,196),'L0'),/向东/);
assert.match(direct(point(153.2,8.35,196),'L0'),/向西/);
assert.equal(reads.length,0);
const result={status:'PASS_NATIVE_TRACE_HUD',nativeReceiptSHA256:sha(read(nativeFile)),traceSHA256:sha(track),
  mainSHA256:sha(host),moduleSHA256:sha(code),scriptSHA256:sha(read('tests/m03-jade-link-hud.local.mjs')),
  ticks:trace.length,counts,suppressed,transitions,captionSHA256:sha(JSON.stringify(captions)),
  noGuide,loadState,missingOrDriftedMarkerRejected:true,coldPhoto:true,turnAndJumpChecks:true,
  scope:'Replay of the two main.ts snippets and actual caption module. No browser or game renderer.',
  browser:'NOT RUN',touch:'NOT RUN',android:'NOT RUN'};
write(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:result.status,ticks:result.ticks,counts,suppressed,noGuide:noGuide.length}));
