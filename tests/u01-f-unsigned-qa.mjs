// Unsigned packaging inspection ONLY. No device, network upload or signing
// action. B25's read-only pins and tests/b25-unsigned-qa.mjs conventions are
// preserved. A probe compiles native resources but may not bundle the game.
// Required: ANDROID_JAR, ECJ_JAR, BUILD_TOOLS_DIR, WS_B25_SIGNED (read only).
// node tests/u01-f-unsigned-qa.mjs probe    OUTSIDE_DIR U01_ROOT B25_CHECKOUT
// node tests/u01-f-unsigned-qa.mjs unsigned OUTSIDE_DIR U01_ROOT B25_CHECKOUT TAKE
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,lstatSync,readFileSync as read,readdirSync,mkdirSync,mkdtempSync,
 realpathSync as real,rmSync,writeFileSync as write} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {readBadging,readSignedCert} from '../android/r01/policy.mjs';

const [kind,target,webRoot,basis,take]=process.argv.slice(2);
// The two additional modes are explicit and scoped to an independently
// verified Web payload. No signing, auto-selecting an input, or overwrites.
// v2-probe / v2-unsigned also require WS_U01_V2_WEB and WS_U01_F_UNSIGNED.
const isolated=kind==='v2-probe'||kind==='v2-unsigned';
assert(isolated||kind==='probe'||kind==='unsigned');
const inspecting=kind==='probe'||kind==='v2-probe', output=real(target), app=real('.'), root=real(webRoot),rc=real(basis);
assert(output!==app&&!output.startsWith(app+sep)&&output===resolve(target));
assert((lstatSync(output).mode&0o077)===0,'choose a new, private directory outside the game');
process.umask(0o077);
const cfg=k=>{assert(process.env[k],k+' required');return real(process.env[k])};
const sdk=cfg('BUILD_TOOLS_DIR'), ecj=cfg('ECJ_JAR'), jar=cfg('ANDROID_JAR'), old=cfg('WS_B25_SIGNED');
const sdkTool=n=>join(sdk,n);
const run=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
const unpack=(apk,item)=>execFileSync('unzip',['-p',apk,item],{maxBuffer:32*1024*1024});
const list=apk=>run('unzip','-Z1',apk).split('\n');
const sha=b=>createHash('sha256').update(b).digest('hex');
const digest=f=>sha(read(f)),json=f=>JSON.parse(read(f));
const pin=(path,hash)=>{assert.equal(real(path),resolve(path));assert.equal(digest(path),hash,'source pin: '+path);return hash};
const pinned=(p,h)=>{pin(p,h);return json(p)};
const inB25=(p,h)=>pinned(join(rc,'checks/b25',p+'.json'),h);
const reference=inB25('identity','40e2fd901f28540dd82bab3d92b8d073e9a8f97ac1e1057ca06b06fdd0479a90');
const android=inB25('android-local-unsigned-qa','14aaf56b1ea7e9ba7670518522cec13ac070d3fe9940502eb56d441414f719fa');
const review=inB25('item-review','4821ccaa951c7933ed3808b63b981a92c435acc63c15d6ea459687f9cfdb07bd');
const priorScript=pin(join(rc,'tests/b25-unsigned-qa.mjs'),'e215919a0b4a00b22501049d6d2597bfb401d1c9f89c8adb344b781be2466c46');
const nativeSource=pin('android/Game.java','f836c26793e335e279c006f2650d52000629a7d07f4a6552a94ad3b72cf55600');
pin(join(rc,'android/Game.java'),nativeSource);
pin('android/AndroidManifest.xml','a23474c5faebf6ccdd0d4e1ec488b61bda4804057a1667cb28f7dd0f9a7611ad');
pin('android/res/drawable/star.xml','c58748df05b28a2aa5924bbff23beae7ca8e16c7b16b59f64975127181594910');
pin('src/core/installed-build.ts','a4b90bebef9de1f9bd81e8c3f0a9d98d645787a7e8e5ecc80cdf52697f2ce307');
pin('android/r01/policy.mjs','7b48f8ef47a86de6a9bef1a89cf10f558b3640cce41488ecd34965eee158841c');
pin(jar,reference.sdk.androidJar);pin(ecj,reference.sdk.ecj);
assert.equal(/^Pkg.Revision=(.*)$/m.exec(read(sdkTool('source.properties'),'utf8'))?.[1],reference.sdk.revision);
const sdkPins={
 'aapt2':'d1096e11aba9c974644369ee3c50d239acac3f3428ffa928e5b9c14dfb7a57de',
 'd8':'b773a721be3d4988dea9660815a9e441b76100e5b0f5c72b5893cfadadc76c6f',
 'lib/d8.jar':'305622ad00535684534eb8f742cbf5e628a9abc09d8ea4d39d1babb95bf0cee5',
 'apksigner':'b47549e373b895ce6ca620d0c7887e674d9615ffa837a86ac601dcfd04adb0f0',
 'lib/apksigner.jar':'00ef9948f843fe395d2440ae3ef41405b8040a6d5d46493bd1902ac0ee6deae7',
 'zipalign':'a205d94a45c8522ca1b571dcbe190df145c818f0a29dfb366e4dd78eef4f56a7',
};
for(const [n,h] of Object.entries(sdkPins))pin(sdkTool(n),h);
const aapt=sdkTool('aapt2'),zipalign=sdkTool('zipalign'),verify=sdkTool('apksigner');
const ota={applicationId:'art.windstars.realm.release',versionName:'0.4.0',versionCode:26,
 minSdk:26,targetSdk:35,declaresNetwork:false};
const badges=(f,v)=>{
 const raw=run(aapt,'dump','badging',f),actual=readBadging(raw);
 assert.deepEqual(actual,{...ota,versionCode:v});
 assert.match(raw,/^launchable-activity: name='art\.windstars\.realm\.Game'/m);
 assert.equal(run(aapt,'dump','permissions',f),'package: '+ota.applicationId);
 return run(aapt,'dump','xmltree',f,'--file','AndroidManifest.xml');
};
const oldAPK=pin(old,'e391b257e5479dda5035544612cfefb075524c5004a12295d79c6c08656a169c');
const oldXML=badges(old,25), oldCert=readSignedCert(run(verify,'verify','--verbose','--print-certs',old),true);
assert.equal(oldCert,reference.old.singleCertificateSha256);
assert.equal(android.package.signed,false);
assert.equal(sha(unpack(old,'classes.dex')),android.dexSha256);
const oldEntries=list(old).filter(s=>s.startsWith('assets/')).sort().map(path=>{
 const b=unpack(old,path);return {name:path.slice(7),bytes:b.length,sha256:sha(b)};
});
const stats=rows=>({files:rows.length,bytes:rows.reduce((n,f)=>n+f.bytes,0),sha256:sha(JSON.stringify(rows))});
assert.deepEqual(stats(oldEntries),android.web);assert.deepEqual(android.web,review.web);
const accepted=pinned('checks/u01/scope-f.json','9c40149e9b6ec6454625dba9de40face7c5cff94508ed3c331417186de037dea');
const game=pinned('checks/u01/player-f.json','e4fd690760496a868dcc44bea99680052079480175b97c098555593f4f414c55');
const sight=pinned('checks/u01/rider-sight.json','e3cf94d98e6acb498bdafae2c750c7d0cc5caeb197eb7bd22a52172adf3aeff5');
assert.deepEqual(game.web,accepted.web);assert.deepEqual(sight.builder.result,game.web);
assert(game.status.startsWith('PASS')&&sight.status.startsWith('PASS')&&!game.unfulfilled.length);
const frozenWeb=join(root,'web-f');assert.equal(real(frozenWeb),frozenWeb);
const scan=web=>readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const p=join(web,name),s=lstatSync(p);
 if(s.isDirectory())return [];
 assert(s.isFile()&&/^[a-zA-Z0-9._/-]+$/.test(name)&&!name.split('/').includes('..'));
 return [{name,bytes:s.size,sha256:digest(p)}];
});
const frozenFiles=scan(frozenWeb);
assert.deepEqual(stats(frozenFiles),accepted.web);
const web=isolated?cfg('WS_U01_V2_WEB'):frozenWeb;
const live=isolated?scan(web):frozenFiles;
const control=isolated?cfg('WS_U01_F_UNSIGNED'):null;
let transfer;
if(isolated){
 const proofSHA='78f5972c653f3847cc94a2097a200378ec6df5bf446f277aeff3f142e4327d92';
 const proof=pinned('checks/u01/v2-isolated-profile.json',proofSHA);
 const f=pinned('checks/u01/android-f-local.json',proof.prerequisites['checks/u01/android-f-local.json']);
 assert(proof.release==='HOLD'&&proof.signing==='NOT RUN'&&proof.android==='NOT RUN');
 assert(f.package.signature==='ABSENT, negative verification confirmed'&&!f.readyForUser&&f.release==='HOLD');
 pin(control,f.package.sha256);assert.equal(badges(control,26),oldXML.replace(':versionCode(0x0101021b)=25',':versionCode(0x0101021b)=26'));
 for(const [name,h] of Object.entries({...proof.sourceHashes,...proof.l1.inputs}))pin(name,h);
 pin('vite.m02-world.config.ts',proof.build.selector.config);
 assert(proof.l1.status==='PASS'&&proof.l1.cases.length===30);
 const p=proof.productionWeb, steps=p.steps, fresh=steps.find(s=>s.name==='first-copy');
 assert.equal(steps.length,7);assert(steps.every(s=>s.status==='PASS'));
 assert(fresh.exactInitialCopy&&fresh.stars===2&&fresh.restoreErrorM<.05&&fresh.walkedM>.2);
 assert(steps.find(s=>s.name==='private-restart').restoreErrorM<.05);
 assert(steps.slice(-3).every(s=>s.denied&&s.writes.length===0));
 assert.deepEqual(accepted.web,p.web.F);assert.deepEqual(android.web,p.web.b25);
 assert.deepEqual(stats(live),p.web.trial);
 const stamp=json(web+'.receipt.json');
 assert.equal(stamp.source.saveScope,'read-only-v2-to-sandbox-v1');
 assert.deepEqual(stamp.source,proof.build.profile);assert.deepEqual(stamp.result,p.web.trial);
 assert.equal(stamp.source.world,accepted.district);
 const unchanged=rows=>rows.filter(e=>e.name!=='index.html'&&!e.name.startsWith('assets/'));
 assert.deepEqual(unchanged(live),unchanged(frozenFiles));
 const previous=new Map(frozenFiles.map(f=>[f.name,f]));
 const changed=live.filter(r=>r.sha256!==previous.get(r.name)?.sha256);
 assert(changed.every(r=>r.name==='index.html'||/^assets\/[\w.-]+\.js$/.test(r.name)));
 const entry=changed.find(r=>r.name.startsWith('assets/index-')&&r.name.endsWith('.js'));
 assert(entry);
 const main=read(join(web,entry.name));
 for(const token of ['windstars.u01-copy-v2.', 'windstars.u01-copy-v2.wayfinding.1','已从旧进度创建体验副本'])assert(main.includes(token),token);
 transfer={proofSHA,source:proof.source,previous:f.package.sha256,changed,unchanged:live.length-changed.length,
   policy:stamp.source.saveScope,completed:'Web transfer only, prior to packaging',postPackage:'NOT RUN'};
}
assert(!live.some(f=>f.name==='__windstars_installed_build.json'));
const files=live.filter(q=>q.name.startsWith('v01f/'));
assert.equal(files.length,41);assert.equal(review.items.length,38);
assert(review.formalRelease==='HOLD'&&review.runtimeAdmission==='HOLD'&&review.externalAssetDistribution===false);
const oldMap=new Map(oldEntries.map(f=>[f.name,f]));
const shared=live.filter(f=>oldMap.get(f.name)?.sha256===f.sha256);
assert(oldEntries.every(f=>f.name==='index.html'||f.name.startsWith('assets/')||shared.some(g=>g.name===f.name)));
const rural=review.items.map(q=>{
 assert.equal(q.decision.packagingInspection,'Allowed as exact local unsigned test input only');
 assert.equal(q.decision.installAndDistribution,'HOLD');
 const {file:name,bytes,sha256}=q,entry={name,bytes,sha256};
 assert.deepEqual(oldMap.get(name),entry);
 return entry;
});
const fronts=pinned('studio/forge/rustic-fronts.json','7ce760cf664944ec5a38a61cb88d0bf905c4aed30187f6cda5d2470eb484aa55');
assert(fronts.rows.length===3&&fronts.license==='CC0-1.0'&&fronts.admission==='HOLD');
assert.equal(fronts.archive.sha256,accepted.village.V01B.archive);
const exterior=fronts.rows.map(q=>{
 const {file,bytes,sha256}=q.visual;
 assert(accepted.village.V01B.plots.some(([lot,id,usage])=>lot===q.plot&&id===q.asset&&usage==='exterior'));
 return {name:'v01f/facades/'+file,bytes,sha256};
});
assert.deepEqual([...rural,...exterior].sort((a,b)=>a.name<b.name?-1:1),files);
const note={schema:'windstars.u01.android-inspection/1',scope:'OFFLINE PRIVATE INSPECTION ONLY. No delivery or installation.',
 source:{baseline:'1b49c75c7992c2616f25cbfef6fa22e4b5e25571',host:'45959a051310fc05e6fc990846a8dcca967be2a9',
   b25:'b5f3f4dffd46c92927a308e423f1d7d2d5a2e234',nativeSource,priorScript},
 sdk:{...reference.sdk,tools:sdkPins},
 reference:{versionCode:25,signed:oldAPK,bytes:lstatSync(old).size,oldCert,unsignedInput:android.package.sha256,
  unsignedInputBytes:android.package.bytes,web:android.web,dex:android.dexSha256},
 web:accepted.web,oldWebMatches:shared.length,
 localOnly:{original38:sha(JSON.stringify(rural)),exterior,license:fronts.license,provenance:fronts.archive,approval:'HOLD'},
 manifest:ota,oneVersionChangeOnly:true,networkPermission:false,
 save:'isolated sessionStorage; no automatic old-save migration or process-death persistence claim',
 android:{installation:'NOT RUN',versionOnDevice:'NOT RUN',overlay:'NOT RUN',restore:'NOT RUN',performance:'NOT RUN',haptics:'NOT RUN'},
 release:'HOLD',signing:'NOT RUN',readyForUser:false};

if(isolated){
 note.schema='windstars.u01.android-v2-inspection/1';
 note.web=stats(live);note.transfer=transfer;
 note.save='Eligible v2 is read once into the private persistent copy on first successful restore. No writes to B25 slots; Android NOT RUN.';
}
function journey(){
 assert(/^[a-z][a-z0-9-]{1,31}$/.test(take??''));
 const stem=join(root,'village-'+take,'continuous-'+take);
 const q=json(stem+'.json');
 assert.equal(q.schema,'windstars.u01.village-touch/1');
 assert.equal(q.status,'PASS one continuous production Web journey');
 assert(!q.failure&&!q.pending&&q.release==='HOLD'&&q.android==='NOT RUN');
 // The new optional B26 replay adapts only startup and storage. Previously
 // frozen F evidence must match the *entire* original receipt and original
 // observer, not a changed replay script or a similar-looking result.
 const lockedF='d4865ca0f032a103401bc6422f8b3fac722b19bf184e45e67ac6cb4238634b97';
 if(digest(stem+'.json')===lockedF){
  assert.deepEqual(q,pinned('checks/u01/continuous-f.json',lockedF));
  assert.equal(q.observer,'8ccb8856e04191ee663c856a08711108cfb972d1c42e9474fedf318f52a587ab');
 }else assert.equal(q.observer,digest('tests/u01-village-touch.mjs'));
 const raw=read(stem+'-trace.json');
 assert.equal(q.upstream,sight.source);
 assert.equal(q.entry,'https://appassets.androidplatform.net/index.html');
 assert.deepEqual(q.web,accepted.web);
 assert.equal(q.terrain,'47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b');
 assert.equal(q.privateScope,'LOCAL UNSIGNED ONLY');
 assert(q.formalSlotsUnchanged&&q.versionRequests>0&&q.endpoint.versionName===ota.versionName&&q.endpoint.versionCode===ota.versionCode);
 assert(q.requestedPrivateFiles===files.length&&q.consumedSHA===sha(JSON.stringify(files.map(q=>q.name))));
 assert.deepEqual(q.house.map(r=>[r.id,r.opened,r.walkedThrough,r.closed]),
  [['cw-home',true,true,true],['cw-loft',true,true,true]]);
 assert.deepEqual(q.operations.map(r=>r.label),
  ['cw-home open','cw-home close','cw-loft open','cw-loft close','garden gate open','garden gate close']);
 assert(q.garden.opened&&q.garden.closed&&q.garden.dry);
 assert(q.bridge.deck.xyz[1]>17.6&&q.bridge.far.region==='windstars.base.network.creekwind');
 assert(q.end.region==='windstars.base.site.meadow'&&q.start.region===q.end.region);
 assert(q.legs.length>=31&&q.legs.every(x=>x.endpointM<=x.gateM));
 assert.equal(q.trace.bytes,raw.length);assert.equal(q.trace.sha256,sha(raw));
 const {rows,touches}=JSON.parse(raw);
 assert.equal(q.trace.samples,rows.length);
 const spans=rows.slice(1).map((r,i)=>Math.hypot(r[1]-rows[i][1],r[2]-rows[i][2]));
 const pathM=spans.reduce((n,m)=>n+m,0);
 assert(rows.every(q=>q[5]==='奔跑'&&q[6]===1.75&&q[4].startsWith('L0')));
 assert.deepEqual(rows.slice(1).filter((r,i)=>(r[1]>248)!==(rows[i][1]>248)).map(r=>r[3]),['溪风村','风语草原']);
 assert(Math.hypot(q.start.xyz[0]-q.end.xyz[0],q.start.xyz[2]-q.end.xyz[2])<.3);
 assert(Math.abs(q.trace.actualPathM-pathM)<1e-6&&pathM>235);
 assert(Math.abs(q.trace.maxGapM-Math.max(...spans))<1e-6&&q.trace.maxGapM<.85);
 assert(q.trace.trustedPressAndRelease&&touches.length>0&&touches.every(t=>t[4]===true)&&q.trace.disallowedMotion===0);
 assert.deepEqual(q.trace.seam.map(x=>x[2]),['溪风村','风语草原']);
 return {receiptSHA:digest(stem+'.json'),traceSHA:q.trace.sha256,observer:q.observer,
  pathM,legs:q.legs.length,samples:rows.length,maxGapM:q.trace.maxGapM,
  returnDeltaM:Math.hypot(...q.start.xyz.map((x,i)=>x-q.end.xyz[i])),
  house:q.house.map(x=>x.id),operations:q.operations.map(x=>x.label),
  privateFiles:q.requestedPrivateFiles,version:'Endpoint stand-in checked against native badging, not Android'};
}

const outFile=join(output,inspecting?'probe.json':'local-unsigned.json');
const apk=join(output,isolated?'WindStars-0.4.0-U01V2-B26-LOCAL-UNSIGNED.apk':'WindStars-0.4.0-U01F-B26-LOCAL-UNSIGNED.apk');
assert(!existsSync(outFile)&&!existsSync(apk),'refusing to overwrite another study');
if(!inspecting){
 const probe=json(join(output,'probe.json'));
 for(const [k,v] of Object.entries(note))assert.deepEqual(probe[k],v);
 assert.equal(probe.result,'PASS static host, DEX, version and payload inputs only');
 // Retain *all* previous controls. Do not claim the F continuous route
 // was re-run on a build with a different save policy.
 if(isolated){note.frozenFJourney=journey();note.currentFullJourney='NOT RUN';}
 else note.journey=journey();
}
const stage=mkdtempSync(join(output,'.android-compile-'));
try{
 const dex=join(stage,'classes.dex'),classes=join(stage,'classes'),res=join(stage,'res.zip'),
   xml=join(stage,'AndroidManifest.xml'),linked=join(stage,'raw.apk'),aligned=join(stage,'aligned.apk');
 mkdirSync(classes,{mode:0o700});
 run('java','-jar',ecj,'-8','-bootclasspath',jar,'-d',classes,'android/Game.java');
 const bin=join(classes,'art/windstars/realm');
 run(sdkTool('d8'),'--lib',jar,'--min-api','26','--output',stage,
  ...readdirSync(bin).filter(s=>s.endsWith('.class')).sort().map(n=>join(bin,n)));
 const compiled=read(dex);
 assert.equal(sha(compiled),android.dexSha256,'B25 native host mismatch');
 for(const marker of ['getLongVersionCode','getPackageInfo','__windstars_installed_build.json'])
  assert(compiled.includes(marker));
 run(aapt,'compile','--dir','android/res','-o',res);
 const manifest=read('android/AndroidManifest.xml','utf8')
   .replace('package="art.windstars.realm"','package="'+ota.applicationId+'"')
   .replace('android:name=".Game"','android:name="art.windstars.realm.Game"');
 write(xml,manifest,{flag:'wx'});
 run(aapt,'link','-I',jar,'--manifest',xml,'--replace-version','--version-code','26',
   ...(inspecting?[]:['-A',web]),'-o',linked,res);
 const xmlTree=badges(linked,26);
 assert.equal(xmlTree,oldXML.replace(':versionCode(0x0101021b)=25',':versionCode(0x0101021b)=26'));
 for(const f of ['resources.arsc','res/drawable/star.xml'])assert(unpack(linked,f).equals(unpack(old,f)));
 note.dexSha256=sha(compiled);note.manifestTreeSha256=sha(xmlTree);note.bridgeMethod='PackageManager, no copied version file';
 if(inspecting){
  assert(list(linked).every(n=>!n.startsWith('assets/')&&n!=='classes.dex'));
  note.result='PASS static host, DEX, version and payload inputs only';
  note.apkbuilt=false;
 }else{
  const utc={cwd:stage,env:{...process.env,TZ:'UTC'}};
  execFileSync('touch',['-t','200901010000','classes.dex'],utc);
  execFileSync('zip',['-X','-q',linked,'classes.dex'],utc);
  run(zipalign,'-P','16','4',linked,aligned);
  run(zipalign,'-c','-P','16','4',aligned);
  run('unzip','-t',aligned);
  assert.equal(badges(aligned,26),xmlTree);
  assert.deepEqual(list(aligned).sort(),['AndroidManifest.xml','res/drawable/star.xml','resources.arsc','classes.dex',
   ...live.map(r=>'assets/'+r.name)].sort());
  assert(unpack(aligned,'classes.dex').equals(compiled));
  if(isolated){
   note.unchangedNative={};
   for(const path of ['AndroidManifest.xml','res/drawable/star.xml','resources.arsc','classes.dex']){
    const b=unpack(aligned,path);assert(b.equals(unpack(control,path)),path);note.unchangedNative[path]=sha(b);
   }
   pin(control,transfer.previous);
  }
  for(const f of live){
   const b=unpack(aligned,'assets/'+f.name);
   assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256,f.name);
  }
  const negative=spawnSync(verify,['verify',aligned],{encoding:'utf8'});
  assert(negative.status===1&&/DOES NOT VERIFY/.test(negative.stderr+negative.stdout));
  const payload=read(aligned);
  assert(!payload.includes('APK Sig Block 42'));
  note.result='PASS private unsigned envelope inspection only; not installable';
  note.apkbuilt=true;
  note.package={bytes:payload.length,sha256:sha(payload),assetParity:live.length,alignment16KiB:true,
   signature:'ABSENT, negative verification confirmed',networkPermissions:0};
  assert.equal(digest(old),oldAPK);
  write(apk,payload,{flag:'wx',mode:0o600});
 }
 write(outFile,JSON.stringify(note,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log(note.result,note.web, note.package??note.manifest);
}finally{rmSync(stage,{recursive:true,force:true});}
