// Compare the author's actual isolated private Web entry with and without the candidate.
// Run from the staging root. 'reference' is a clean R20 source, never a second checkout of this branch.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const sha=b=>createHash('sha256').update(b).digest('hex');
const json=p=>JSON.parse(read(p));
const base=process.argv[2];assert(/^private\/[a-z0-9-]+$/.test(base));
const inputs=['field-habitat-v1','return.json','shaft.json','flora.json'].map(n=>resolve('inputs',n));
const entry='tools/m02-unified-web.mjs',flag='VITE_WS_PRIVATE_M03_VAULT_VEIN',marker='m03.vault-link.tide-fold';
const run=(cwd,on,name)=>{
 const cached=name==='clean'?process.argv[3]:null;
 if(cached)assert(/^private\/[a-z0-9-]+\/clean$/.test(cached));
 const dir=resolve(cached||join(base,name));
 if(!cached){
 assert(!existsSync(dir)&&!existsSync(dir+'.receipt.json'));
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_)?WS_/.test(k)));
 Object.assign(env,{WS_PRIVATE_C03_MODEL:resolve('inputs/liora.glb'),WS_RECOVERY_SEALED_FORGE:'1',WS_M02_UNIFIED_YARD_OPTIN:'1',
   WS_M02_UNIFIED_YARD_DOCK_OPTIN:'1',WS_M02_UNIFIED_YARD_BENCH_OPTIN:'1',WS_M02_UNIFIED_YARD_SEAT_OPTIN:'1',
   WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:'1',WS_M02_YARD_SAFE_RELOAD_OPTIN:'1',VITE_WS_PRIVATE_FULL_PERF:'1',
   UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1',GOMAXPROCS:'1'});
 if(on)env[flag]='1';
 const r=spawnSync(process.execPath,[entry,...inputs,dir],{cwd,env,encoding:'utf8',maxBuffer:16*1024*1024});
 if(r.status!==0)console.error(r.stdout?.slice(-1200),r.stderr?.slice(-1350));assert.equal(r.status,0);
 }
 const receipt=json(dir+'.receipt.json');
 const list=readdirSync(dir,{recursive:true}).map(s=>s.replaceAll('\\','/')).sort().flatMap(name=>{
    const s=lstatSync(join(dir,name));assert(!s.isSymbolicLink());
    return s.isFile()?[{name,bytes:s.size,sha256:sha(read(join(dir,name)))}]:[];
 });
 assert.equal(list.length,receipt.result.files);assert.equal(sha(JSON.stringify(list)),receipt.result.sha256);
 if(cached)assert.equal(receipt.result.sha256,'d1670469728319ffb041276bfa50ee6f9534cb08e542d677d85d38560ec21a75');
 const bundles=list.filter(s=>s.name.endsWith('.js')&&read(join(dir,s.name),'utf8').includes(marker));
 const assets=list.filter(s=>!s.name.startsWith('assets/')&&s.name!=='index.html'&&s.name!=='sw.js');
 console.log(name,JSON.stringify(receipt.result),bundles.length,assets.length);
 return {result:receipt.result,marker:bundles.map(s=>s.name),retained:assets.length,assetInventory:sha(JSON.stringify(assets)),list};
};
const a='src/cartography/rock-finish.ts',b='src/cartography/m03-vault-vein.local.ts';
const files=(folder)=>readdirSync(folder,{recursive:true}).filter(p=>!p.startsWith('node_modules/')&&lstatSync(join(folder,p)).isFile()).sort();
const original=files('reference'),added=files('source').filter(f=>!original.includes(f));
const changed=original.filter(p=>sha(read(join('reference',p)))!==sha(read(join('source',p))));
assert.deepEqual(changed,[a]);assert.deepEqual(added.filter(f=>!f.startsWith('tests/m03-')),[b]);
assert.equal(sha(read('reference/'+a)),json('checks/m03-rail-vein/survey.json').files[a]);
const clean=run('reference',false,'clean'),off=run('source',false,'off'),on=run('source',true,'on');
const cleanEqualsOff=JSON.stringify(clean.list)===JSON.stringify(off.list);
const assetIdentity=clean.assetInventory===off.assetInventory&&off.assetInventory===on.assetInventory;
const summary=({list,...rest})=>rest;
const data={scope:'R20 production Web build only. Same local inputs, same original Build-Preview options, no application or APK launched.',
 node:process.version,entry,flag,files:original.length,changed,addition:b,tests:added.filter(k=>k.startsWith('tests/m03-')),
 source:sha(read('source/'+b)),rockFinish:sha(read('source/'+a)),baseRockFinish:sha(read('reference/'+a)),clean:summary(clean),off:summary(off),on:summary(on),cleanEqualsOff,assetIdentity,deltaBytes:on.result.bytes-off.result.bytes};
write(join(base,'build.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
assert(assetIdentity);assert(cleanEqualsOff);assert.equal(clean.marker.length+off.marker.length,0);assert(on.marker.length>0);
console.log('OFF byte-identical, all retained assets unchanged. ON bytes delta',data.deltaBytes);
