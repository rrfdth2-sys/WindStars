// Run once from the private P0 workspace. Does not build, sign or change any runtime code.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const app='WindStars-P0-37', file=app+'.zip', local='checks/p0/work/37-preview', out='checks/p0/37-preview';
const p35='checks/p0/work/35-water', proof='checks/p0/35-water', game=p35+'/opt', source=p35+'/source';
const host='../../Windows-App-Preview-20261223', stage=join(local,app), testDir='W37', test=join(testDir,app);
const commit='f853b82a3d76727992b400f8ae752fe51e89f0f7';
const read=p=>fs.readFileSync(p), sha=b=>createHash('sha256').update(b).digest('hex'), hash=p=>sha(read(p)), get=p=>JSON.parse(read(p));
const put=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:'wx'})};
const json=(p,o)=>put(p,JSON.stringify(o,null,2)+'\n');
const check=(p,h)=>{const stat=fs.lstatSync(p);assert(stat.isFile()&&!stat.isSymbolicLink(),p);assert.equal(hash(p),h,p)};
const pins={
 'WindStarsHost.cs':'2d02fb98ae1d76546870cb704ae148dfd803c815b94a69489ba309c6429758c9',
 'WindStars.exe':'ef641f8d144936a3c9b6a06a12fa505fc488f8027f0dd7d10be0d7514b1849ca',
 'Microsoft.Web.WebView2.Core.dll':'e0d7ce1a7cd11f5ba3ca15986eef8fee405b40b72aa69d0fa98030baa910b9e7',
 'Microsoft.Web.WebView2.WinForms.dll':'8427511721a4cb7ada8d0e4466a46ef34106a20f9dfdf51f3ff0b12d969ec494',
 'WebView2Loader.dll':'aab9cedc175f7c4173a864e4d8b5708ccde7a2bd5fd07ea7365e85944e6aaff3',
 'sdk/package/LICENSE.txt':'0af8f1b807512aae39c2ac1aa4d0cae65cabecb6fd554b8439a5162a0d6eca55',
 'sdk/package/NOTICE.txt':'106423785c5b7eba0a8e61d1837f2132e9c828e20ad530f565d981c1df60dd90'
};
for(const p of [file,file+'.sha256.txt',testDir,stage,local+'/before.json',out+'/archive.json'])assert(!fs.existsSync(p),p);
for(const [k,v] of Object.entries(pins))check(join(host,k),v);
check(proof+'/manifest.json','efd144af839b10d64166f4ae68b7732fe85533e8014f7d1f0989eaa514d15c48');
const manifest=read(proof+'/manifest.json');
assert.equal(createHash('sha1').update('blob '+manifest.length+'\0').update(manifest).digest('hex'),'fb0a1b8e14bfeb2f98c465df89d9e99619cd9de2');
const m=JSON.parse(manifest);
for(const f of ['summary.json','opt.build.json','web-opt-meadow.json','web-opt-tide.json','runtime-from-34.patch'])check(join(proof,f),m.files[f]);
check(p35+'/before.json','6a394ecad68e60442355acec2d41479300b024541ac1d58dbb7a80139a81592e');
check(p35+'/delta.json','f3cb416b9444a0fc609e9236a30161cfbf400d2132a3e476405f27ebf8b09a68');
const {inputs}=get(p35+'/before.json'),delta=get(p35+'/delta.json');
const effective={...inputs};
for(const [p,x] of Object.entries(delta)){assert.equal(x.before,inputs[p]);effective[p]=x.after}
assert.equal(Object.keys(effective).length,882);
for(const [p,v] of Object.entries(effective))check(join(source,p),v);
const {verify,inventory}=await import(pathToFileURL(resolve(source,'tests/m02-r20-summon-build.local.mjs')));
const {inv,receipt}=verify(resolve(game)),build=get(proof+'/opt.build.json'),flags=build.flags;
assert.deepEqual(build,get(p35+'/opt.build.json'));
assert.deepEqual(receipt.result,build.inventory);
assert.equal(build.inventory.sha256,'12a2f4696dfe02a3566dc6b56fcec32708ab666ffbcbe3e5c8698bbd93689897');
assert.equal(inv.length,103);
for(const k of ['P0_FORGE_CIVIL','P0_FORGE_ORDINARY','P0_STATION_SELF','P0_RENDER34','M03_STATIC_SUBMIT','M03_WATER_SAMPLES'])assert.equal(flags['VITE_WS_PRIVATE_'+k],'1');
for(const k of ['M03_FRAME_MATRICES','P0_FIXED33','P0_NEAR','M03_MIRROR_SUBMIT'])assert(!flags['VITE_WS_PRIVATE_'+k]);
const rows=get(proof+'/summary.json').rows.filter(x=>x.mode==='opt');
assert.equal(rows.length,2);
const gate=rows.find(x=>x.site==='tide').guard;
assert.deepEqual(gate.forgeBuffers,[true,true]);
assert(gate.locked&&gate.old===8&&gate.board==='ride'&&gate.exit==='walk'&&gate.playerBody==='true'&&gate.bypass===0);
const old=read('RESULT.md');
put(local+'/prior-RESULT.md',old);
json(local+'/before.json',{commit,result:sha(old),effective:sha(JSON.stringify(effective)),pins,inv});
for(const [p,v] of Object.entries(pins)){
 if(p==='WindStarsHost.cs')continue;
 const name=p.replace('sdk/package/','WebView2-');
 put(join(stage,name),read(join(host,p)));check(join(stage,name),v);
}
for(const {name,sha256} of inv){
 assert(!name.includes('..')&&!name.startsWith('/')&&!name.includes(':'));
 put(join(stage,'game',name),read(join(game,name)));check(join(stage,'game',name),sha256);
}
const start=read(out+'/START.zh-CN.txt').toString('utf8').replace(/\r?\n/g,'\r\n');
put(join(stage,'使用说明.txt'),'\uFEFF'+start);
const config={stage:'P0-37',runtime:'P0-35 opt',commit,flags,disabled:['VITE_WS_PRIVATE_M03_FRAME_MATRICES'],web:receipt.result};
json(join(stage,'BUILD.json'),config);
assert.deepEqual(inventory(join(stage,'game')),inv);
const payload=inventory(stage);assert.equal(payload.length,inv.length+8);
put(join(stage,'SHA256SUMS.txt'),payload.map(x=>x.sha256+'  '+x.name+'\n').join(''));
const exact=inventory(stage);
for(const {name} of exact)assert(!/profile|savebook|\.log$|storage|node_modules|\.key$|\.pfx$|\.keystore$|^sdk\//i.test(name),name);
const archive=resolve(local,file);
const tar=(args,cwd=process.cwd())=>{const r=spawnSync('tar.exe',args,{cwd,encoding:'utf8',windowsHide:true});assert.equal(r.status,0,r.stderr);return r.stdout};
assert(!fs.existsSync(archive));
tar(['-a','-cf',file,app],local);
const listed=tar(['-tf',archive]).trim().split(/\r?\n/);
assert(listed.every(n=>n.startsWith(app+'/')&&!n.includes('..')&&!n.includes(':')&&!n.includes('\\')));
fs.mkdirSync(testDir);
tar(['-xf',archive,'-C',testDir]);
assert.deepEqual(inventory(test),exact);assert.deepEqual(inventory(join(test,'game')),inv);
assert.deepEqual(verify(resolve(game)).inv,inv);
for(const [p,h] of Object.entries(pins))check(join(host,p),h);
fs.copyFileSync(archive,file,fs.constants.COPYFILE_EXCL);check(file,hash(archive));
const zip={file,sha256:hash(file),bytes:fs.statSync(file).size};
put(file+'.sha256.txt',zip.sha256+'  '+file+'\r\n');
const result={...config,scope:'private Windows candidate, no redistribution',host:pins,zip,
 allFiles:exact.length,allSHA256:sha(JSON.stringify(exact)),manifestSHA256:hash(join(stage,'SHA256SUMS.txt')),
 sourceInputs:Object.keys(effective).length,sourceFilesSHA256:sha(JSON.stringify(effective)),baseEvidenceSHA256:hash(proof+'/manifest.json'),
 noncode:build.noncode,noncodeSHA256:build.noncodeSHA256,sourceReceipt:build.input,
 originalWebUnchanged:true,extractedAndRehashed:true,localOnly:true,profiles:0,saves:0,signing:false,android:'NOT RUN'};
json(out+'/archive.json',result);
console.log(JSON.stringify({zip,count:exact.length,web:result.web}));
