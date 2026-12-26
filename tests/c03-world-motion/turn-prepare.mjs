// Recreate only the synthetic yard input or an unsigned, isolated production Web build.
// This operates on existing local private inputs and never downloads a map or a model.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync,readFileSync,writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname,join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const mode=process.argv[2];
assert(['seed','build'].includes(mode) && process.argv.length===6,
  'node turn-prepare.mjs seed|build SOURCE RECOVERY NEW_OUTPUT');
const [root,base,out]=process.argv.slice(3).map(p=>resolve(p));
assert(!existsSync(out) && !existsSync(out+'.receipt.json'),'choose a fresh destination');
const read=p=>readFileSync(join(root,p));
const sha=b=>createHash('sha256').update(b).digest('hex');
const model=join(base,'c03-donor/model/liora.glb');
const district=join(base,'field-habitat-v1/districts.json');
const pins=JSON.parse(readFileSync(new URL('../../checks/cloud-c03-world-motion-20261224/field-2.json',import.meta.url))).inputs;
for(const [p,key] of [[district,'world'],[join(base,'flora.json'),'flora'],[join(base,'shaft.json'),'shaft'],
  [join(base,'return.json'),'cold'],[model,'model']])assert.equal(sha(readFileSync(p)),pins[key],key);

if (mode==='seed') {
  // Same deck and synthetic v2 as the original M02 yard web tests. Reject
  // any changed bytes, including noncanonical whitespace. No player input.
  const req=createRequire(join(root,'package.json'));
  process.env.NODE_ENV='production';
  globalThis.location=new URL('https://appassets.androidplatform.net/index.html');
  const {createServer}=await import(pathToFileURL(join(dirname(req.resolve('vite/package.json')),'dist/node/index.js')));
  const v=await createServer({root,mode:'production',configFile:false,envFile:false,logLevel:'error',
    define:{__WS_PRIVATE_CREEK__:'true',__WS_PRIVATE_FACADES__:'true'},
    plugins:[{name:'r8-district',enforce:'pre',resolveId(id,src){
      return id==='./districts.json' && src?.endsWith('/cartography/active.ts') ? district : null;
    }}],server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
  try {
    const {buildTransferSite}=await v.ssrLoadModule('/studio/forge/m02-transfer-site.ts');
    const recipe=JSON.parse(read('studio/examples/m02/ridge-transfer.candidate.json'));
    const donor=JSON.parse(read('studio/examples/m02/ridge-tide-link.candidate.json')).map.runs.find(q=>q.id===recipe.source.mineLead);
    const site=buildTransferSite(recipe,donor,'2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090');
    const {SITE_IDS,migrate}=await v.ssrLoadModule('/src/core/save.ts');
    const {ground,area}=await v.ssrLoadModule('/src/land.ts');
    const s=migrate({open:[0,1],found:[5,20]});
    const [x,y,z]=site.deck.center;
    assert.equal(area(x,z,y),0);
    Object.assign(s.clock,{hour:10.35,flow:false,mode:0});
    Object.assign(s.prefs,{quality:0,adaptive:false,volume:0,blur:false,shake:false});
    s.position={region:SITE_IDS[0],layer:'L+1',xyz:[x,y+.015-ground(0,115),z-115],yaw:0};
    s.visits=['windstars.test.unmodified'];
    const bytes=JSON.stringify(s);
    assert.equal(sha(bytes),pins.seed);
    writeFileSync(out,bytes,{flag:'wx',mode:0o600});
    console.log('Verified synthetic fixture',pins.seed);
  } finally { await v.close(); }
} else {
  assert.equal(sha(read('tools/m02-unified-web.mjs')),'73cb972374e3e6c4723e0b67a20b388521fe943034266b12fa8a59be3aad93ed');
  assert.equal(sha(read('tools/m02-world-preview.mjs')),'8dcb418869e610a989c86a08ccc451e7da65d45bd41b0020d6f77c7612f8b695');
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^(?:VITE_)?WS_/.test(key)));
  Object.assign(env,{GOMAXPROCS:'2',WS_PRIVATE_C03_MODEL:model,
    WS_RECOVERY_SEALED_FORGE:'1',WS_M02_UNIFIED_YARD_OPTIN:'1',WS_M02_UNIFIED_YARD_DOCK_OPTIN:'1',
    WS_M02_UNIFIED_YARD_BENCH_OPTIN:'1',WS_M02_UNIFIED_YARD_SEAT_OPTIN:'1',WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:'1',
    WS_M02_YARD_SAFE_RELOAD_OPTIN:'1',VITE_WS_PRIVATE_FULL_PERF:'1',VITE_WS_PRIVATE_FORGE_COLD_COHORT:'1',
    VITE_WS_PRIVATE_FORGE_VISUAL_TILES:'1',VITE_WS_PRIVATE_C03_OBSERVER:'1',VITE_WS_PRIVATE_RENDER_OWNER_AUDIT:'1',
    VITE_WS_PRIVATE_YARD_TRACK_REGIONS:'1',VITE_WS_PRIVATE_FORGE_GUARD_PROFILE:'1',VITE_WS_PRIVATE_TURNOUT_INSTANCES:'1',
    VITE_WS_PRIVATE_YARD_OCCUPANCY_BROAD:'1'});
  const run=spawnSync(process.execPath,['tools/m02-unified-web.mjs',
    ...['field-habitat-v1','return.json','shaft.json','flora.json'].map(p=>join(base,p)),out],
    {env,cwd:root,stdio:'inherit'});
  assert.equal(run.status,0);
}
