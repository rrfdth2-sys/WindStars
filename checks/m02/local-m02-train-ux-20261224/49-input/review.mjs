// Offline receipt checks. Optional source arguments are read-only C03 exports.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,mkdtempSync,readdirSync,lstatSync,unlinkSync,rmdirSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),file=k=>read(join(here,k)),json=k=>JSON.parse(file(k));
const sha=b=>createHash('sha256').update(b).digest('hex');
const pins={
 '49-focus.patch':'17d8af58e15cf7badb1bbc7ebd64ca57caddebea5b19f576ae90f8546bf857fd',
 'focus.json':'f4a95490589293209676500f2b5c979ebdd4417d588924e0044aa89dc2aeb0a4',
 'ramp.json':'adc04081613ca0fe1f15d115ece130284fef479db2a672a9741a05e786fedcab',
 'ramp.mjs':'1d0564b9fd8c80ef5566001422759b6a58671b8f1ef5345e871beb50bcd7a76d',
 '../46-walk-climb.patch':'a60613827a6e00c8c375591bb34d5c30e28f82e290ced344ebb580a14177e946',
 '../48-r8/browser-sample.json':'d54c244b67429c6ffb457678bb69dd723e4de20237ef4e4c9f192c2587fe0938',
 '../48-r8/native-ride.json':'b71c2fae2da3fb80ad5310d3520c2188a9fd277fb137a51e3580cb3427e26dac'
};
for(const [k,h] of Object.entries(pins))assert.equal(sha(file(k)),h,k);
const h=json('../48-r8/browser-sample.json'),prior=json('../48-r8/native-ride.json');
const inputs=h.events.find(e=>e.kind==='continuous-fixed-steps').inputs;
assert.equal(inputs.length,83);assert(inputs.every(e=>e.trusted));
const vista=inputs.filter(e=>e.control==='vista');
assert.deepEqual(vista.map(e=>e.kind),['pointerdown','click','pointerdown','click','click']);
const i=inputs.indexOf(vista.at(-1));
assert.deepEqual(inputs.slice(i-2,i).map(e=>[e.kind,e.key]),[['keydown','Space'],['keyup','Space']]);
assert.deepEqual([inputs[i].tick,inputs[i].x,inputs[i].y],[2506,0,0]);
const f=json('focus.json'),[off,on]=f.runs;
assert.equal(f.status,'PASS');assert.equal(sha(file('focus.mjs')),f.test);assert.equal(sha(file('panel-host.ts')),f.fixture);
for(const r of f.runs){
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.requests,[]);
 assert.deepEqual(r.vistaBounds,h.hits.find(v=>v.name==='vista').rect);
 for(const q of r.checks)assert.equal(q.trustedEvents,q.keyboard+q.downs.length+q.clicks.length);
}
const get=(label,r=on)=>{const row=r.checks.filter(q=>q.label===label);assert.equal(row.length,1,label);return row[0]};
assert.equal(get('touch-in',off).focus,'vista');assert.equal(get('touch-in').focus,'BODY');
assert.equal(off.singleExtra,0);assert.equal(off.repeatExtra,1);
assert.deepEqual(get('pointer-then-held-Space',off).clicks,[['vista',0,0,0]]);
for(const k of ['after-touch-EQZR-Space-X','pointer-then-held-Space','stand-release','jump-release-over-sit']){
 const q=get(k);assert.deepEqual([q.view,q.calls,q.clicks],['cabin',[],[]]);
}
for(const k of ['Space','Enter'])for(const n of [0,2]){
 const q=get('keyboard-'+k+'-repeat-'+n);
 assert.deepEqual([q.focus,q.view,q.calls,q.clicks],['vista',k==='Space'?'outside':'cabin',[],[['vista',0,0,0]]]);
}
for(const k of ['touch-out','touch-in','UI-Space-touch-release','mouse-out','stand-hold','keyboard-sit','keyboard-stand']){
 assert.equal(get(k).clicks.length,1);assert(!get(k).calls.includes('jump'));
}
assert.deepEqual(on.programmaticViews,[true,false]);assert.deepEqual(on.padWhileSeated,[]);
for(const k of ['walk-Space','touch-jump','simulated-pad-A']){
 const q=get(k);assert.deepEqual(q.calls,['jump']);assert.equal(q.view,'cabin');
}
const ramp=json('ramp.json'),[a,b]=ramp.runs;
assert.equal(ramp.accepted,false);assert.equal(ramp.harness,prior.test);assert.equal(ramp.hz,60);
assert.deepEqual(a.approach,prior.events.find(e=>e.s==='restored').position);
assert.deepEqual(a.climb,prior.climbObservations);assert.equal(a.prefix,b.prefix);
assert.deepEqual(a.firstWall,b.firstWall);assert.equal(a.firstWall.tick,456);
assert(a.firstWall.grounded&&a.firstWall.computed&&!a.firstWall.support);
assert(a.firstWall.hits[0].height>.32&&Math.abs(a.firstWall.hits[0].normalY)<.56);
assert.deepEqual([a.steps,b.steps],[686,697]);
assert.deepEqual(b.window.slice(3).map(q=>q[7]),[1,2,3,4,5,6]);
for(const [r,tick] of [[a,457],[b,468]]){
 assert.equal(r.matchedByCenter,'m02.ridge-tide.exchange.exit.6');
 assert.deepEqual(r.climb.map(q=>[q.tick,q.vy]),[[tick,3.28]]);
 assert.deepEqual(r.air,Array.from({length:21},(_,i)=>tick+i));
 assert.equal(r.steps,r.worldSteps);assert(r.waypoints.every(q=>q.grounded));
 assert.equal(r.active,106);assert.equal(r.allKeys,8);
}
console.log(JSON.stringify({focus:'PASS_DOM',beforeSingle:off.singleExtra,beforeRepeat:off.repeatExtra,afterRepeat:get('pointer-then-held-Space').clicks.length,ramp:ramp.status}));
const profiles={
 m0248:['19a2867ef5a3636593ea9648482a070ca5bcb3f66bc6ca08958d72921ed5f414','220334a375eaecf01749f36f0f7083be1ab43c692ab76431f348cbb2745e3c1a'],
 joint:['46ab1a752fe39cc9586989b32becaa3acfaeeca94dd2f64ed07d2edc0c0bb907','2916a025c5c7cb53cfabf2b1576ca0615b0232fece746523391bb5353248b5f2']
};
for(const arg of process.argv.slice(2))verify(resolve(arg));
function verify(root){
 const src=join(root,'src'),key='cartography/m02-coach-service.local.ts';
 const inventory=readdirSync(src,{recursive:true}).sort().flatMap(k=>{
   const p=join(src,k),st=lstatSync(p);if(st.isDirectory())return [];
   assert(st.isFile(),k);return [[k.replaceAll('\\','/'),sha(read(p))]];
 });
 const hash=digest=>sha(JSON.stringify(inventory.map(([k,v])=>[k,k===key?digest:v])));
 const start=read(join(src,key)),reverse=sha(start)===f.after;
 assert.equal(sha(start),reverse?f.after:f.before);
 const profile=Object.keys(profiles).find(k=>profiles[k][0]===hash(f.before));
 assert(profile,'unexpected C03 source snapshot');assert.equal(hash(f.after),profiles[profile][1]);
 const tmp=mkdtempSync(join(tmpdir(),'m02-49-')),p=join(tmp,'src',key);
 mkdirSync(dirname(p),{recursive:true});write(p,start,{flag:'wx'});
 function apply(back){
   for(const dry of [true,false])execFileSync('git',['apply','--whitespace=error-all',...(back?['-R']:[]),...(dry?['--check']:[]),'-'],
     {cwd:tmp,input:file('49-focus.patch'),env:{PATH:process.env.PATH,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_CEILING_DIRECTORIES:dirname(tmp)}});
   assert.equal(sha(read(p)),back?f.before:f.after);
 }
 let patched;
 try{
   apply(reverse);patched=reverse?start:read(p);apply(!reverse);
   assert.deepEqual(read(p),start);
 }finally{unlinkSync(p);rmdirSync(dirname(p));rmdirSync(join(tmp,'src'));rmdirSync(tmp)}
 // Read the given project as-is. Redirect just the coach source to the in-memory patched bytes.
 const ts=createRequire(join(root,'package.json'))('typescript');
 const config=ts.readConfigFile(join(root,'tsconfig.json'),ts.sys.readFile);assert(!config.error);
 const project=ts.parseJsonConfigFileContent(config.config,ts.sys,root,{noEmit:true});assert(!project.errors.length);
 const host=ts.createCompilerHost(project.options),get=host.getSourceFile.bind(host);let redirected=false;
 host.getSourceFile=(path,level,...rest)=>{
   if(resolve(path)!==join(src,key))return get(path,level,...rest);
   redirected=true;return ts.createSourceFile(path,patched.toString(),level,true);
 };
 const program=ts.createProgram(project.fileNames,project.options,host);
 const errors=ts.getPreEmitDiagnostics(program);assert(redirected);
 assert.equal(errors.length,0,errors.slice(0,3).map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')).join('\n'));
 assert.deepEqual(read(join(src,key)),start);
 console.log(JSON.stringify({profile,files:inventory.length,src:profiles[profile],roundTrip:true,typescript:ts.version,errors:0}));
}
