// Compile production modules in memory. Borrow read-only, validated files from an extracted 69.
import assert from 'node:assert/strict';
import {join,resolve,dirname} from 'node:path';
import {mkdirSync,readFileSync as read,writeFileSync as write,linkSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
process.umask(0o077);
const [root,base,bundle,rec,out]=process.argv.slice(2).map(p=>resolve(p));
const sha=b=>createHash('sha256').update(b).digest('hex');
const check=(p,h)=>{const b=read(p);assert.equal(sha(b),h,p);return b};
const recp=JSON.parse(check(join(base,'recipe.json'),'ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'));
const manifest=JSON.parse(check(join(base,'source.manifest.json'),'d774f45de7612caf63c8d24f0504d4f0f597d2fe883bd5d9c9a75b3f1866068b'));
const changed='src/cartography/m02-transfer-native-fixture.ts';
for(const [path,h] of Object.entries(manifest)){
 check(join(base,'coach',path),h);
 if(/^(src\/|studio\/|vite\.|index\.html)/.test(path))check(join(root,path),path===changed?'aa7648b68f85be6c4f73900d97a6563f7e3a53c7e2bf969fe81a4c98b4784685':h);
}
const boot=join(bundle,'play.mjs');
const launcher=check(boot,'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf').toString();
const host=await import(pathToFileURL(boot)),rows=host.validate();
assert.equal(host.expected,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
const terrain=join(rec,'field-habitat-v1/districts.json'),flora=join(rec,'flora.json');
for(const k of Object.keys(process.env))if(/^(WS_|VITE_)/.test(k))delete process.env[k];
Object.assign(process.env,recp.flags,{
 NODE_ENV:'production',WS_M02_UNIFIED:'1',WS_M02_DUAL:'1',WS_M02_THROUGH:'1',WS_U01_JOINT:'1',
 WS_U01_G:'1',WS_U01_REGIONAL:'1',WS_U01_NORTH:'1',WS_U01_SIGHT:'1',WS_U01_V2_COPY:'1',
 WS_U01_G_MANUAL_LIFT:'1',WS_U01_G_S43:'1',WS_U01_RETURN_MOUTH_PILOT:'lap',
 WS_U01_RETURN_COLD:'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868',
 WS_M02_SHAFT_PIN:'4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40',
 WS_M02_DISTRICTS:terrain,WS_M02_DISTRICT_SHA256:'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
 WS_M02_PUBLIC:join(bundle,'web'),WS_U01_FLORA_INSTANCES:flora,
 WS_U01_FLORA_SHA256:'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
});
process.env.WS_PRIVATE_C03_MODEL=join(bundle,'web/liora.glb');
check(process.env.WS_PRIVATE_C03_MODEL,'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588');
process.chdir(root);
const req=createRequire(join(root,'package.json'));
const {build}=await import(pathToFileURL(join(dirname(req.resolve('vite/package.json')),'dist/node/index.js')));
const result=await build({configFile:join(root,'vite.m02-world.config.ts'),mode:'production',logLevel:'warn',build:{write:false,copyPublicDir:false,emptyOutDir:false}});
mkdirSync(out);
const files=join(out,'web'),fixed=rows.filter(f=>!f.name.startsWith('assets/')&&f.name!=='index.html');
assert.equal(fixed.length,70);
function borrow(base,to,f){const p=join(base,f.name),q=join(to,f.name);check(p,f.sha256);mkdirSync(dirname(q),{recursive:true});linkSync(p,q)}
for(const f of fixed)borrow(join(bundle,'web'),files,f);
for(const f of host.inventory(join(bundle,'runtime')))borrow(join(bundle,'runtime'),join(out,'runtime'),f);
const delta=[];
for(const item of result.output){
 const name=item.fileName,bytes=Buffer.from(item.type==='chunk'?item.code:item.source);
 assert(name==='index.html'||name.startsWith('assets/'));
 const same=rows.find(f=>f.name===name&&f.sha256===sha(bytes));
 if(same)borrow(join(bundle,'web'),files,same);
 else{
   assert(name==='index.html'||name.endsWith('.js'));
   const path=join(files,name);mkdirSync(dirname(path),{recursive:true});write(path,bytes,{flag:'wx'});
   delta.push({name,size:bytes.length});
 }
}
const inv=host.inventory(files),digest=sha(JSON.stringify(inv));
assert(inv.length===100&&digest!==host.expected);
const updated=launcher.replace(host.expected,digest);
assert(updated!==launcher);
write(join(out,'play.mjs'),updated,{flag:'wx'});
const candidate=await import(pathToFileURL(join(out,'play.mjs')));
assert.equal(candidate.validate().length,host.validate().length);
const proof={base:host.expected,files:inv.length,staticFiles:fixed.length,unchanged:inv.length-delta.length,delta,hash:digest,launcherSHA:sha(updated),
 runtime:host.inventory(join(out,'runtime')).length,flags:Object.keys(recp.flags).length,entry:candidate.entry,changed};
write(join(out,'delta.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(proof));
