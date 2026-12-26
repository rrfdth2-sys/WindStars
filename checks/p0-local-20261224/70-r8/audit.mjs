// Local-only offline review of public evidence. Private exports are never read here.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync as read} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=dirname(fileURLToPath(import.meta.url)),get=k=>read(join(root,k),'utf8');
const pins={
 edges:'b25fae417977d025a7b0e4b8275b33f38cb4ce1ee7887e764abd0c9cb3d2494d',
 'lift-full':'c3167dc9b4eeadd69dcb49623d7764a8fa5ab244b43a4d2c5a3d04d4782567b5',
 regions:'dff789c34493b261d4177cc707d00f25f3cb4338dbd6a4fbce431fb6fd586c61',
 web:'d931c654caffcd9cd4856a15c229d5196b19087dd20ec8200948bebc6a9e94e7',
 inventory:'1072d6a6b5a4f593d66e400095d5dc27964f1db40f2fd7ae2aa62a590ad89d69',
 windows:'d0edd0d7dcbff1d0286221a13f8d2f397d1e38e5cefa9c4848054bcedbef4f51',
 summary:'5a11c3cfefb70f917e733e0b9c07ab637c95c1d564d7b67941e6e16e1ff731ae'};
const m={};
for(const [name,pin] of Object.entries(pins)){
 const s=get(name+'.json');assert.equal(createHash('sha256').update(s).digest('hex'),pin,name);
 m[name]=JSON.parse(s);
}
assert.equal(m.regions.pairs.length,11);
const [blocked,travel]=m['lift-full'].checks;
assert.deepEqual(blocked.obstructionSteps,[34,41]);assert(!blocked.moved&&blocked.steps===90);
assert(travel.steps===3300&&travel.firstMovingStep===99&&travel.firstUpperDock===3179&&travel.lastPhase==='dock');
for(const s of [blocked,travel]){
 assert(s.noMotionWithPin&&s.stepsRestored===s.steps&&s.extraAtEnd>0);
 assert.deepEqual(s.remotePlateEnabledDuringSolve,[true,false]);
}
assert.equal(m.summary.consistent,false);
for(const key of ['grass','lower']){
 const q=m.windows.groups[key];
 assert(q.B.cpu.mean<q.A.cpu.mean&&q.B.cpu.p95>q.A.cpu.p95);
 assert.equal(m.summary.wins[key].solve,3);
}
assert.equal(m.summary.wins.Q.p95,0);
for(const key of ['verify','windows','edges','web']){
 const run=spawnSync(process.execPath,[join(root,key+'.mjs')],{encoding:'utf8'});
 assert.equal(run.status,0,run.stderr.slice(-640));console.log(key,run.stdout.split('\n')[0]);
}
console.log('PASS offline evidence review. HOLD candidate. No hardware inference.');
