// Preserve M04-D 683f1c6's exact station fixture, sign, controls and settlement.
// Only the existing 46 flag differs between these two isolated native processes.
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,writeFileSync,symlinkSync,readFileSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {source,sha,json,pinned,save,sub,recovery,baseEnv,originalWeb,clean,delta} from './inputs.mjs';
process.umask(0o077);
const [r8,work,rec,m04,out]=process.argv.slice(2).map(p=>resolve(p));
assert(out&&process.argv.length===7&&!existsSync(out),'node sign.mjs CLEAN_R8 WORK RECOVERY M04_D_TEST_DIR NEW_OUTPUT');
// P0-55 adds a registration to m02-world-ride. Use the exact original R8
// script for S14, copying only the pinned 46 change out of its separate stage.
const donor=join(work,'sign'),baseline=source(r8);
assert.equal(baseline.sha256,clean);assert.equal(baseline.count,829);
assert.equal(baseline.files['src/game.ts'],'9015aef736a75e971b55c2b477b8404bd5f31dc62b82aea86f8d4d897406ba81');
assert.equal(source(donor).sha256,json(join(work,'source.json')).modes.sign.sha256);
const root=join(out,'subject');
mkdirSync(out,{mode:0o700});
for(const file of Object.keys(baseline.files)){
  mkdirSync(dirname(join(root,file)),{recursive:true,mode:0o700});
  writeFileSync(join(root,file),readFileSync(join(file==='src/game.ts'?donor:r8,file)),{mode:0o600,flag:'wx'});
}
symlinkSync(join(donor,'node_modules'),join(root,'node_modules'),'junction');
const current=source(root);
assert.deepEqual(Object.keys(delta(baseline,current)),['src/game.ts']);
assert.equal(current.files['src/cartography/m02-world-ride.ts'],'0b6808a666444eaa1836702f412977ee68aaa735101139608157eb8c8ec39ca6');
assert.equal(current.files['src/physics.ts'],'e01b862a1ed54a67ec2bceabf92f138a50aa686a14ae970ff0e0add41790f00a');
assert.equal(current.files['src/game.ts'],'ddd4b17d4c0b78518e0e938c71f615967133ed6ed0fa38d1da54e6684679ba40');
assert.equal(current.files['src/preview/m04-d/ridge-dye.generated.json'],'5523ed4f3de125a57b94012ca70dae2f5e7e304f6c20e9af3f675b82fdfce1b3');
recovery(rec);
const ids={'world.mjs':'25ec6bd5e0b7ee8930c0f9b3edf6b602e9942e77','fixture.mjs':'2edadb2d367bb53af53b54713732616e76e52cb4',
 'settlement.mjs':'c15af133b5f2074aa0e92734010f7d112e599b1a','sign-contact.mjs':'e08081ef0c16b5da5b9c0802a1de1e2dc4f79559'};
const scripts=Object.fromEntries(Object.entries(ids).map(([file,id])=>[file,pinned(join(m04,file),id)]));
assert.equal(sha(scripts['sign-contact.mjs']),'52418c37488f2440512d929f8098046e27626fbaeba60513273dcb110dab546b');
symlinkSync(join(donor,'node_modules'),join(out,'node_modules'),'junction');
const report={scope:'M04-D S14 only, separate R8 native fixture, legacy cold cohort. No coach, ride or new permissions.',
 mode:'46 walk climb, 0.2 s',station:'m02.silver-ridge.b',original:clean,source:current.sha256,changed:delta(baseline,current),
 rail:current.files['src/cartography/m02-world-ride.ts'],physics:current.files['src/physics.ts'],ssrTimeoutMs:600000,reference:originalWeb,scripts:ids,runs:[]};
for(const enabled of [false,true]){
  const dir=join(out,enabled?'on':'off');mkdirSync(dir,{mode:0o700});
  for(const [file,raw] of Object.entries(scripts)){
    let code=raw;
    if(file==='world.mjs'){
      code=sub(code,"PRIVATE_FORGE_COLD_COHORT:'1',","PRIVATE_M02_WALK_CLIMB:'"+Number(enabled)+"',PRIVATE_FORGE_COLD_COHORT:'1',");
      code=sub(code,"const mod=n=>v.ssrLoadModule('/src/'+n+'.ts')",[
        "const mod=n=>{",
        " const opening=v.ssrLoadModule('/src/'+n+'.ts');",
        " const transport=v._ssrCompatModuleRunner?.options?.transport;",
        " assert(transport&&typeof transport.send==='function');transport.timeout=600000;",
        " return opening;",
        "}"
      ].join('\n'));
      code=sub(code,"cacheDir:resolve('.m04d-cache')","envFile:false,cacheDir:"+JSON.stringify(join(dir,'cache')));
    }
    // The original assertion requires a climb. The comparison below checks both cases.
    if(file==='sign-contact.mjs')code=sub(code,
      ' assert(rows[1].hits.some(hit=>hit.wall&&rows[1].climbs.some(c=>c.tick===hit.tick+1&&c.beforeWall)))',
      ' assert(rows[1].hits.some(hit=>hit.wall))');
    if(file==='sign-contact.mjs')code=sub(code,'Confirmed contact owner. Off-centre return stays HOLD.','Recorded original sign contact.');
    writeFileSync(join(dir,file),code,{flag:'wx',mode:0o600});
  }
  const path=join(dir,'trace.json');
  const proc=spawnSync(process.execPath,[join(dir,'sign-contact.mjs')],{cwd:root,env:{...baseEnv(),M04D_RECOVERY:rec,M04D_AUDIT:path},stdio:'inherit'});
  assert.equal(proc.status,0);
  const a=json(path);
  assert.equal(a.owner,report.station+'.station-sign');assert.equal(a.build,originalWeb);
  assert.equal(a.rows.length,2);
  const rows=a.rows.map(({side,hits,climbs,air,blocked,peak,maxY})=>({
    side,contacts:hits.length,firstWall:hits.find(h=>h.wall)?.tick??null,firstHit:hits[0]?.p??null,climbs,air,blocked,peak,maxY
  }));
  assert(!rows[0].contacts&&!rows[0].climbs.length);
  assert(rows[1].contacts>0&&rows[1].side===-.14);
  report.runs.push({enabled,trace:a.trace,rows,aabb:a.aabb,initial:a.initial,radius:a.radius,margin:a.margin});
}
const [off,on]=report.runs;
assert.equal(off.trace,'b98aab169ea28c3c10f5bd00e865c003feceff1ba86928f6a98673b6ec13d9f9');
assert.equal(off.rows[1].firstWall,457);assert.equal(off.rows[1].climbs[0].tick,458);
assert.equal(off.rows[1].air,40);assert.equal(off.rows[1].blocked,22);
assert.deepEqual(off.aabb,on.aabb);assert.deepEqual(off.initial,on.initial);
assert.deepEqual(off.rows[0],on.rows[0]);assert.deepEqual(off.rows[1].firstHit,on.rows[1].firstHit);
assert.equal(off.rows[1].firstWall,on.rows[1].firstWall);
report.contact=on.rows[1].climbs.length?'HOLD_CLIMB':'PASS_THIS_SIGN_BRUSH';
report.ground=on.rows.some(r=>r.air||r.blocked)?'HOLD':'NO_LOSS_IN_TWO_SEQUENCES';
assert.equal(source(root).sha256,current.sha256);assert.equal(source(r8).sha256,clean);
save(join(out,'receipt.json'),report);
console.log(report.contact,report.ground);
