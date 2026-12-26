// Offline verification of the published stage. Restrict the file list,
// verify the Git blob IDs and recompute the entire measured summary.
import assert from 'node:assert/strict';
import {readFileSync,lstatSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const base=fileURLToPath(new URL('.',import.meta.url));
const entries=[
  'README.zh-CN.md','query56.patch','replay.sh',
  ...'prepare types build gates native reads safety field ties roles web bridge review verify'.split(' ').map(k=>k+'.mjs'),
  ...'source types tiles gates slope-56 raw-56 safety-main safety-faults safety-dock safety-proof roles review walk-off bridge'.split(' ').map(k=>k+'.json'),
  ...['55','56'].flatMap(v=>['audit','short','block','reads','ties'].map(k=>k+'-'+v+'.json')),
  ...['55a','56a','56b','55b'].map(id=>'web-'+id+'.json')
].sort();
assert.deepEqual(readdirSync(base).filter(k=>k!=='manifest.json').sort(),entries);
const hash=(kind,s)=>createHash(kind).update(s).digest('hex');
const prior={
  "55-r8/cause.json":"226519a00d7a5d50fc4f1d968d291d5ce384a128",
  "55-r8/prepare.mjs": "895850147cb84464a089ffab6832c43670395219",
  "55-r8/owner55.patch": "8c4c5882abb24bf7471df99496f192e9574728cd",
  "55-r8/native.mjs": "82b7d1ba88989c964765b930b482bd5968d6d292",
  "55-r8/reads.mjs": "cc59f95e21c381797fc2620207111d649d45a2bc",
  "55-r8/slope.mjs": "710457d3dd0cf2ba9f81845f4d8a28099f472d45",
  "55-r8/web.mjs": "014e534cfac6e94ee37511c2deee3c4192c9305a",
  "54-retirement/retirement.mjs": "531dca914b41b76aca52f49cb4cc215a05c48d9c",
  "54-r8/web.mjs": "958861b9b7bb99158de1bf015ac2b65f3084b1b9",
  "54-r8/tiles.mjs": "9c6f1d5413ad778eafd4e24b8dfb589c4a98bf80",
  "54-r8/prepare.mjs": "34f4a14202918083e99bc08d68c3668abeae4ddb",
  "55-r8/native-55.json": "daca9d0850b1abb2e7fa15b90434b9bcfb629433",
  "55-r8/native-raw55.json": "a4e22c8869438b15cb4e2107cfa4e7dc3d3ed63a",
  "55-r8/reads-55.json": "4c8c0ab8430750ee7277209722cdf94dc57fbe68",
  "55-r8/source.json": "24f169f1d5dfac5d8ab9a049f8006eb9ac191141",
  "55-r8/tiles.json": "3c50c23fb77bf91e6dee79f969a2ca42e750ddd4",
  "55-r8/gates.json": "eca554970ca9a823027b44ec608c659bdb18d0b6",
  "55-r8/safety-main.json": "5774a8383a2b0d1737dd831706aba97370ea389d",
  "55-r8/safety-dock.json": "43d9ce9cdc4e0a194b7ce15de58c59edcf818f98",
  "55-r8/safety-faults.json": "e0e549358302f8f655f483bf2d33ed01fd6b7b4c",
  "55-r8/slope-55.json": "1b4342267884bebe03e3b6e8fb44be0928d499ac",
  "55-r8/types.json": "34ec282308b6908981af3d7d58530a781ccbc26b",
  "55-r8/walk-off.json": "1d729ac3151d375aca82022e8c0a53d10044f943"
};
for(const [name,expected] of Object.entries(prior)){
  const b=readFileSync(join(base,'..',name),'utf8').replace(/\r\n/g,'\n');
  assert.equal(hash('sha1','blob '+Buffer.byteLength(b)+'\0'+b),expected,name);
}
const files={};
for(const k of entries){
  const path=join(base,k);assert(lstatSync(path).isFile(),k);
  const b=readFileSync(path,'utf8').replace(/\r\n/g,'\n');
  assert(!b.includes('\0')&&b.endsWith('\n'),k);
  assert(!/\/(?:workspace\/scratch|home\/agent)\/|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|data:[^,\r\n]+;base64,[A-Za-z0-9/+]{100}/.test(b),k);
  if(k.endsWith('.json')){
    JSON.parse(b);
    assert(!/"(?:privateFixture|saveSchemaVersion|localStorage|approach|authToken|password)"\s*:/.test(b),k);
  }
  const bytes=Buffer.byteLength(b);
  files[k]={bytes,sha256:hash('sha256',b),gitBlob:hash('sha1','blob '+bytes+'\0'+b)};
}
const patch=readFileSync(join(base,'query56.patch'),'utf8');
assert.deepEqual([...patch.matchAll(/^diff --git a\/(\S+) b\/\1\r?$/gm)].map(m=>m[1]),
  ['src/world/p0-query56.ts','src/world/local-index.ts','src/world/p0-dock55.ts','src/world/sealed-cells.ts',
    'src/cartography/m02-transfer-native-fixture.ts']);
const actual=execFileSync(process.execPath,[join(base,'review.mjs')],{cwd:base,encoding:'utf8'});
assert.deepEqual(JSON.parse(actual),JSON.parse(readFileSync(join(base,'review.json'))));
const manifest={scope:'P0-56 staged evidence, LF, excludes manifest.json',
  parent:'f5d454bc5481c2fcc1abbd7da3e1cc658c7d148d',checkedPriorFiles:Object.keys(prior).length,count:entries.length,files};
if(process.argv[2]==='--emit')console.log(JSON.stringify(manifest,null,2));
else{
  assert.equal(process.argv.length,2);
  assert.deepEqual(manifest,JSON.parse(readFileSync(join(base,'manifest.json'))));
  console.log(actual.trim());
}
