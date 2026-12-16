/** Exact unsigned B26 V2 derivative. Never sign/install, upload, or open a real player profile.
 * node tests/u01-privacy-package.mjs ORIGINAL_UNSIGNED EMPTY_NEW_OUT
 * BUILD_TOOLS_DIR from the offline U01 SDK. All other inputs by pin.
 */
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,lstatSync,mkdtempSync,rmSync,realpathSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {localPrivacyCopy} from '../tools/u01-mask-offline-source.mjs';
import {readBadging} from '../android/r01/policy.mjs';

const [input,output]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=(f,h)=>{assert(lstatSync(f).isFile());assert.equal(sha(read(f)),h);return f;};
const p=JSON.parse(read(pin('checks/u01/android-v2-local-unsigned.json','af6593eadebfce133d6624b0bd312212374d35e04dd0fdb895b6405c72a8d488')));
assert(!p.readyForUser&&p.package.signature.startsWith('ABSENT')&&p.release==='HOLD');
const exact=pin(realpathSync(input),p.package.sha256);
const sdk=name=>pin(join(process.env.BUILD_TOOLS_DIR,name),p.sdk.tools[name]);
const zipalign=sdk('zipalign'),badge=sdk('aapt2'),verify=sdk('apksigner');
sdk('lib/apksigner.jar');
const run=(cmd,...args)=>execFileSync(cmd,args,{maxBuffer:32e6});
const names=f=>run('unzip','-Z1',f).toString().trim().split('\n').sort();
const bytes=(f,n)=>run('unzip','-p',f,n);
const getManifest=f=>readBadging(run(badge,'dump','badging',f).toString());
assert.deepEqual(getManifest(exact),p.manifest);
const image='assets/scenery.glb',original=bytes(exact,image);
const {clean,receipt}=localPrivacyCopy(original);
assert.throws(()=>localPrivacyCopy(clean),/unknown scenery revision/);
assert.equal(sha(clean),'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7');
assert(!clean.equals(original));
const all=names(exact);
assert(all.includes(image)&&all.length===85&&new Set(all).size===85);
assert(all.every(n=>!n.includes('..')&&/^[a-zA-Z0-9._/-]+$/.test(n)&&!n.startsWith('/')));
const note={schema:'windstars.u01.privacy-inspection/1',scope:'One reviewed PNG note removed, local unsigned QA only.',
 upstream:p.package.sha256,webControl:p.web,manifest:p.manifest,localOnly:p.localOnly,
 source:sha(read(new URL(import.meta.url))),scrubber:sha(read('tools/u01-mask-offline-source.mjs')),model:receipt,
 signing:'NOT RUN',android:'NOT RUN',overlay:'NOT RUN',rollback:'NOT RUN',release:'HOLD',permissionToDistribute:false};
const dir=resolve(output);mkdirSync(dir,{mode:0o700});assert.equal(realpathSync(dir),dir);
const scratch=mkdtempSync(join(dir,'.verify-'));
const file=join(dir,'WindStars-0.4.0-U01V2P-B26-LOCAL-UNSIGNED.apk');
const wx={flag:'wx',mode:0o600};
try{
 const tmp=join(scratch,'unsigned.apk'),aligned=join(scratch,'check.apk');
 mkdirSync(join(scratch,'assets'),{mode:0o700});
 write(join(scratch,image),clean,wx);
 write(tmp,read(exact),wx);
 const args={cwd:scratch,env:{...process.env,TZ:'UTC'}};
 execFileSync('touch',['-t','200901010000',image],args);
 execFileSync('zip',['-X','-q',tmp,image],args);
 run(zipalign,'-P','16','4',tmp,aligned);
 run(zipalign,'-c','-P','16','4',aligned);run('unzip','-t',aligned);
 assert.deepEqual(names(aligned),all);
 assert.deepEqual(getManifest(aligned),p.manifest);
 const entries=[];
 for(const path of all){
   const data=bytes(aligned,path);
   assert(data.equals(path===image?clean:bytes(exact,path)),path);
   assert(!/(?:[A-Z]:\\Users\\|\/Users\/|\/home\/|\/workspace\/|PRIVATE KEY-----|github_pat_|ghp_[0-9A-Za-z]{20}|libfile_|Bearer |sk-proj-)/i.test(data.toString('latin1')),path);
   if(path.startsWith('assets/'))entries.push({name:path.slice(7),bytes:data.length,sha256:sha(data)});
 }
 assert.equal(entries.length,p.web.files);
 const payload=read(aligned),neg=spawnSync(verify,['verify',aligned],{encoding:'utf8'});
 assert(neg.status===1&&/DOES NOT VERIFY/.test(neg.stderr+neg.stdout));
 assert(!payload.includes('APK Sig Block 42'));
 pin(exact,p.package.sha256);
 Object.assign(note,{status:'PASS scoped, one inherited ancillary field removed',unchangedEntries:all.length-1,
   identicalNativeEntries:4,unchangedWebFiles:entries.length-1,changedEntry:image,
   web:{files:entries.length,bytes:entries.reduce((n,f)=>n+f.bytes,0),sha256:sha(JSON.stringify(entries))},
   package:{bytes:payload.length,sha256:sha(payload),zipAligned:true,signature:'ABSENT',networkPermissions:0},
   negativeRejected:true,webTouch:'NOT RUN'});
 write(file,payload,wx);write(join(dir,'receipt.json'),JSON.stringify(note,null,2)+'\n',wx);
 console.log(note.status,note.package,note.web);
}finally{rmSync(scratch,{recursive:true,force:true});}
