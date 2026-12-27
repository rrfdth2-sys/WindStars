// Recreate the original synthetic fixture only. Refuse any mismatch against both pinned receipts.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {join,resolve,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
process.umask(0o077)
const [root,out]=process.argv.slice(2).map(v=>resolve(v))
const read=p=>readFileSync(join(root,p))
const sha=b=>createHash('sha256').update(b).digest('hex')
const m=JSON.parse(read('../source.manifest.json'))
assert.equal(sha(read('../source.manifest.json')),'d774f45de7612caf63c8d24f0504d4f0f597d2fe883bd5d9c9a75b3f1866068b')
assert.equal(Object.keys(m).length,849)
for(const [name,h] of Object.entries(m))assert.equal(sha(read(name)),h)
const district=join(root,'../inputs/field-habitat-v1/districts.json')
assert.equal(sha(readFileSync(district)),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4')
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

    assert.equal(sha(bytes),'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
    const V=req('three').Vector3
  const deck=new V(...site.deck.center),along=new V(...site.deck.rail.tangent).setY(0).normalize();
  const outer=new V(-along.z,0,along.x).multiplyScalar(site.deck.side),f=outer.clone().negate();
  const r=new V(-f.z,0,f.x),heading=Math.atan2(f.x,-f.z);
  const gate=deck.clone().addScaledVector(along,2.8);
  const point=m=>gate.clone().addScaledVector(outer,m);
  const access=point(12.8);
  access.y=ground(access.x,access.z)+.015;

    const {districtAt}=await v.ssrLoadModule('/src/cartography/active.ts')
    const {networkId}=await v.ssrLoadModule('/src/cartography/layout.ts')
    const d=districtAt(access.x,access.z)
    const position={region:d?networkId(d.id):SITE_IDS[0],layer:'L0',xyz:d?access.toArray():[access.x,access.y-ground(0,115),access.z-115],yaw:heading}
    const fixture={...s,position}
    assert.equal(sha(JSON.stringify(fixture)),'6ab836e1b1041f66968c4847a69d25c2fb04f048a684b34d8f4b5254a92223ab')
    const serialized=JSON.stringify(fixture,null,2)+'\n'
    assert.equal(sha(serialized),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
    writeFileSync(join(out,'input.json'),serialized,{flag:'wx'})
    writeFileSync(join(out,'seed.json'),bytes,{flag:'wx'})
    console.log('PASS 849 files, original synthetic seed and exterior fixture')
  } finally { await v.close() }
