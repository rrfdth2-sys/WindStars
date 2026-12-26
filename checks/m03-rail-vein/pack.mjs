// Run once on a new receipt directory. The private input paths are never recorded.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {clearance} from './clearance.mjs';
const [geometry,webDir]=process.argv.slice(2);assert(/^private\/[a-z0-9-]+\.json$/.test(geometry)&&/^private\/[a-z0-9-]+$/.test(webDir));
const geo=JSON.parse(read(geometry)),web=JSON.parse(read(webDir+'/web.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const a='src/cartography/rock-finish.ts',b='src/cartography/m03-vault-vein.local.ts';
const old='private/original/'+a;
const git=(args,code=0)=>{const r=spawnSync('git',args,{encoding:'utf8'});assert.equal(r.status,code,r.stderr);return r.stdout};
assert.equal(git(['hash-object',old]).trim(),'81e035293f17549cab43b239d9a33c152c9c5b4d');
const diff=(f,t)=>git(['diff','--no-index','--full-index','--no-color','--',f,'source/'+t],1)
 .replaceAll('a/private/original/src/','a/src/').replaceAll('b/source/src/','b/src/').replaceAll('a/source/src/','a/src/');
const patch=diff(old,a)+diff('/dev/null',b);
assert(!patch.includes('private/original')&&!patch.includes('/source/src/'));
const site=clearance(geo.box);
assert(site.after1_28m>10&&site.buffer3d>50&&site.sites.every(m=>m.gap>35));
assert.equal(geo.source,sha(read('source/'+b)));assert.equal(geo.rockFinish,sha(read('source/'+a)));
for(const [key,h] of Object.entries(web.hashes))assert.equal(sha(read(webDir+'/'+key+'.png')),h);
for(const v of web.results){
 const visible=v.key!=='away';
 assert.equal(v.on.triangles-v.off.triangles,visible?geo.triangles:0);
 assert.equal(v.on.calls-v.off.calls,visible?1:0);
 assert.equal(v.on.programs,v.off.programs);
 assert.equal(v.delta.changed>0,visible);
}
assert.equal(web.repeat.changed,0);
const buildDir=process.argv[4];assert(/^private\/[a-z0-9-]+$/.test(buildDir));
const build=JSON.parse(read(buildDir+'/build.json'));
assert(build.cleanEqualsOff&&build.assetIdentity);
assert.equal(build.rockFinish,geo.rockFinish);assert.equal(build.source,geo.source);
const receipt={scope:'Private R20 gallery WebGL2 and isolated native contact fixtures. Only two application files.',
 base:'5199ac4c8317842474c47dfaadbc929b450591b1',runtime:[a,b],patchSHA256:sha(patch),sourceSHA256:geo.source,rockFinishSHA256:geo.rockFinish,
 originalRockFinishSHA256:sha(read(old)),webSHA256:sha(read(webDir+'/web.json')),geometrySHA256:sha(read(geometry)),site,
 tsc:'node ../node_modules/typescript/bin/tsc --noEmit --incremental false',
 flags:'VITE_WS_PRIVATE_M03_VAULT_VEIN=1 AND VITE_WS_M02_UNIFIED=1 AND VITE_WS_RECOVERY_SEALED_FORGE=1 AND no Android rail preview'};
const put=(file,content)=>write(new URL(file,import.meta.url),content,{flag:'wx'});
put('build.json',read(buildDir+'/build.json'));put('runtime.patch',patch);put('geometry.json',read(geometry));put('web.json',read(webDir+'/web.json'));
put('assembly.json',JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify({site,patchSHA256:receipt.patchSHA256,model:web.model}));
