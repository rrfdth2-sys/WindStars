/** Offline package inspection. No signing, installation, distribution,
 * private key or real save access. All input references remain unchanged.
 * Required env: WS_U01_UNSIGNED_LOCAL=1 BUILD_TOOLS_DIR ECJ_JAR ANDROID_JAR.
 * node tests/u01-g-unsigned-apk.mjs WEB V2P_UNSIGNED B25_SIGNED B25_ITEM_REVIEW NEW_PRIVATE_OUT
 * Add WS_U01_G_LAKE_APK_PRECHECK=1 and exact earlier C5D unsigned B26 as final
 * arg for the published 30ebb37 Web payload. No generalized admission mode.
 */
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync as read,lstatSync,readdirSync,mkdirSync,mkdtempSync,
 realpathSync as real,rmSync,writeFileSync as write} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {readBadging,readSignedCert} from '../android/r01/policy.mjs';

const [webArg,v2pArg,b25Arg,itemArg,destination,gB26Arg]=process.argv.slice(2);
assert(process.env.WS_U01_UNSIGNED_LOCAL==='1'&&destination,'explicit private unsigned inspection only');
const edition=process.env.WS_U01_G_LAKE_APK_PRECHECK??"";
assert(["","1"].includes(edition)&&Boolean(edition)===Boolean(gB26Arg)&&process.argv.length<=(edition?8:7),
 'the exact new Web payload requires the explicit local Lake inspection mode and previous B26');
const lake=edition==="1";
const sha=b=>createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f));
function pin(f,h){
 const a=resolve(f);assert.equal(real(a),a);assert(lstatSync(a).isFile());
 assert.equal(sha(read(a)),h,'input fingerprint: '+a.split(sep).at(-1));return a;
}
const g=JSON.parse(read(pin('checks/u01/g-field-margin.json','c6fb304a544ef73442e6d95dd925d202c8ae71150fb327b948b8f6c5241a490c')));
const rail=JSON.parse(read(pin('checks/u01/g-rail-players.json','3322d47c81b2407c79237ebdcefef581e24dcb52fdba220be00c6ba7bdabcec6')));
const clean=JSON.parse(read(pin('checks/u01/android-v2-privacy-package.json','8fc2f38bef8c85ba5bfb40e727af0267ce53ac9d64f5af627b65762da1237b48')));
const host=JSON.parse(read(pin('checks/u01/android-v2-local-unsigned.json','af6593eadebfce133d6624b0bd312212374d35e04dd0fdb895b6405c72a8d488')));
const review=JSON.parse(read(pin(itemArg,'4821ccaa951c7933ed3808b63b981a92c435acc63c15d6ea459687f9cfdb07bd')));
assert(g.status.startsWith('PASS')&&rail.status.startsWith('PASS')&&clean.status.startsWith('PASS'));
assert.equal(clean.model.derivative,g.stockSceneryGLB);
assert.equal(clean.permissionToDistribute,false);
assert.equal(review.externalAssetDistribution,false);
assert.equal(review.formalRelease,'HOLD');
assert.equal(review.runtimeAdmission,'HOLD');

const localLake=lake?json(pin('checks/u01/g-lake-optics-local.json','c5ff55cb43c5380fef069a5f6f0b29334db40c47c95aff49a2260e645becbc27')):null;
const touchLake=lake?json(pin('checks/u01/g-lake-optics-touch.json','365a3f4444ea1b5d209017a4bd7d6119e7ce6fad000be488e458f97692aae555')):null;
const oldB26=lake?json(pin('checks/u01/g-field-unsigned-apk.json','0f2636e38f7901e4800a856e53312906ebd77f011be918805183384daceed559')):null;
const witnessedCourt=lake?json(pin('checks/u01/g15-court-prop-verified.json','c5e2b271cc2ae3cd1d5db755644c43651b2a14cf4a2a7e1808ea3105b960a2aa')):null;
const prop=lake?json(pin('studio/forge/g15-court-prop.json','58a1fe5630e09a2a4ff4354bbca031399dee055d0caf64e90406400cc4237ca6')):null;
const earlierB26=oldB26?pin(gB26Arg,oldB26.package.sha256):null;
if(lake){
 assert.deepEqual(localLake.trial,touchLake.tested);
 assert.equal(touchLake.labSHA256,sha(read('checks/u01/g-lake-optics-local.json')));
 assert.equal(touchLake.stage,'PASS isolated exact production Web / Mirror Lake bank-to-bank touch');
 assert.equal(touchLake.saves.originalSyntheticKeysPreserved,5);
 assert.equal(touchLake.release,'HOLD');assert.equal(oldB26.release,'HOLD');assert(!oldB26.readyForUser);
 assert.equal(localLake.protectedInputs.authoredResourcesAdded,0);
 assert.equal(prop.licenseDeclaration,'WindStars Internal / CC0');
 assert.equal(prop.role,'private decoration, no collision');
 assert.equal(witnessedCourt.media.bundledGLB,prop.sha256);
 assert.equal(witnessedCourt.media.originalPack,prop.sourceArchiveSha256);
 assert.equal(witnessedCourt.media.originalPNG,prop.atlasSha256);
 assert.equal(witnessedCourt.release,'HOLD');
}

const apk0=pin(v2pArg,clean.package.sha256),b25=pin(b25Arg,host.reference.signed),web=real(webArg);
const dir=resolve(destination),source=real('.');
assert(dir!==source&&!dir.startsWith(source+sep),'archive must live in a new private non-source folder');
const sdk=real(process.env.BUILD_TOOLS_DIR),tool=n=>pin(join(sdk,n),host.sdk.tools[n]);
const aapt=tool('aapt2'),d8=tool('d8'),zipalign=tool('zipalign'),verify=tool('apksigner');
tool('lib/d8.jar');tool('lib/apksigner.jar');
assert.equal(/^Pkg.Revision=(.*?)\r?$/m.exec(read(join(sdk,'source.properties'),'utf8'))?.[1],host.sdk.revision);
const jar=pin(process.env.ANDROID_JAR,host.sdk.androidJar),ecj=pin(process.env.ECJ_JAR,host.sdk.ecj);
const game=pin('android/Game.java',host.source.nativeSource),
 manifest=pin('android/AndroidManifest.xml','a23474c5faebf6ccdd0d4e1ec488b61bda4804057a1667cb28f7dd0f9a7611ad');
pin('android/res/drawable/star.xml','c58748df05b28a2aa5924bbff23beae7ca8e16c7b16b59f64975127181594910');
pin('src/core/installed-build.ts','a4b90bebef9de1f9bd81e8c3f0a9d98d645787a7e8e5ecc80cdf52697f2ce307');
const run=(cmd,...args)=>execFileSync(cmd,args,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
const bytes=(apk,n)=>execFileSync('unzip',['-p',apk,n],{maxBuffer:32*1024*1024});
const safe=n=>/^[A-Za-z0-9._/-]+$/.test(n)&&!n.startsWith('/')&&!n.endsWith('/')&&!n.split('/').some(v=>v==='.'||v==='..');
const list=apk=>{
 const a=run('unzip','-Z1',apk).split('\n').sort();
 assert(a.every(safe)&&new Set(a).size===a.length);
 return a;
};
const item=(name,b)=>({name,bytes:b.length,sha256:sha(b)});
const stats=files=>({files:files.length,bytes:files.reduce((a,r)=>a+r.bytes,0),sha256:sha(JSON.stringify(files))});
const folder=dir=>readdirSync(dir,{recursive:true}).sort().flatMap(n=>{
 const p=join(dir,n),s=lstatSync(p);
 if(s.isDirectory())return [];assert(s.isFile()&&safe(n));return [item(n,read(p))];
});
const payload=apk=>list(apk).filter(n=>n.startsWith('assets/')).map(n=>item(n.slice(7),bytes(apk,n)));
const badge=(apk,v)=>{
 const text=run(aapt,'dump','badging',apk);
 assert.deepEqual(readBadging(text),{...clean.manifest,versionCode:v});
 assert.match(text,/^launchable-activity: name='art\.windstars\.realm\.Game'/m);
 assert.equal(run(aapt,'dump','permissions',apk),'package: '+clean.manifest.applicationId);
 return run(aapt,'dump','xmltree',apk,'--file','AndroidManifest.xml');
};
const unsigned=apk=>{
 const r=spawnSync(verify,['verify',apk],{encoding:'utf8'});
 assert(r.status===1&&/DOES NOT VERIFY/.test(r.stderr+r.stdout));
 assert(!read(apk).includes('APK Sig Block 42'));
 assert(list(apk).every(n=>!n.startsWith('META-INF/')));
};
const oldXML=badge(b25,25),v2pXML=badge(apk0,26);
assert.equal(v2pXML,oldXML.replace(':versionCode(0x0101021b)=25',':versionCode(0x0101021b)=26'));
assert.equal(sha(v2pXML),host.manifestTreeSha256);
assert.equal(readSignedCert(run(verify,'verify','--verbose','--print-certs',b25),true),host.reference.oldCert);
run(zipalign,'-c','-P','16','4',apk0);unsigned(apk0);
const earlier=payload(apk0),previous=payload(b25),live=folder(web),known=json(web+'.receipt.json');
assert.deepEqual(stats(earlier),clean.web);
assert.deepEqual(stats(previous),host.reference.web);
const expected=lake?touchLake.tested:g.runtime.candidate;
assert.deepEqual(stats(live),expected);assert.deepEqual(known.result,expected);
assert.equal(known.source.world,g.protectedTerrainAndWater);
assert.equal(known.source.saveScope,g.runtime.privateSaveCopy);
assert.equal(known.source.surfaceFlora,g.plantBindings.combinedPayload);
assert.equal(known.source.sceneryDerivative,clean.model.derivative);
const raw=a=>a.filter(e=>e.name!=='index.html'&&e.name!=='sw.js'&&!e.name.startsWith('assets/'));
const propPath=lake?'v01f/facades/'+prop.file:null;
const newProp=lake?{name:propPath,sha256:prop.sha256,bytes:prop.bytes}:null;
const originalResourceList=raw(live).filter(x=>x.name!==propPath);
assert.deepEqual(raw(earlier),originalResourceList);assert.equal(originalResourceList.length,68);
if(lake){
 assert.deepEqual(raw(live).filter(x=>x.name===propPath),[newProp]);
 assert.equal(known.source.lakeOptics,'moon-lake-L0-existing-S4-render-budget-v1');
 assert.equal(known.source.fieldSceneryComposition,'G-field-margin+F08-dwellings+G15-one-court-v1');
 assert.equal(known.source.dwellingPixels,'F08-shared-dwelling-PNG-v1');
 assert.equal(known.source.courtG15.sha256,prop.sha256);
 assert.equal(known.source.courtG15.collision,false);
 assert.equal(known.source.courtG15.scope,'private scenery only, official admission HOLD');
 const glb=read(join(web,propPath)),len=glb.readUInt32LE(12);
 assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);
 assert.equal(glb.readUInt32LE(8),glb.length);
 const embedded=JSON.parse(glb.subarray(20,20+len));
 assert.equal(embedded.asset.copyright,prop.licenseDeclaration);
 assert(embedded.images.every(i=>i.mimeType==='image/png'&&typeof i.bufferView==='number'&&!i.uri));
 assert.equal(badge(earlierB26,26),v2pXML);unsigned(earlierB26);
 run(zipalign,'-c','-P','16','4',earlierB26);
 const prior=payload(earlierB26);assert.deepEqual(stats(prior),oldB26.containedWeb);
 assert.deepEqual(raw(prior),originalResourceList);
 for(const [name,hash] of Object.entries(host.unchangedNative))assert.equal(sha(bytes(earlierB26,name)),hash);
}
const rural=review.items.map(q=>{
 assert(q.decision.packagingInspection==='Allowed as exact local unsigned test input only'&&q.decision.installAndDistribution==='HOLD');
 return {name:q.file,bytes:q.bytes,sha256:q.sha256};
});
assert(rural.length===38&&sha(JSON.stringify(rural))===clean.localOnly.original38);
for(const q of rural)assert.deepEqual(previous.find(v=>v.name===q.name),q);
const local=[...rural,...clean.localOnly.exterior].sort((a,b)=>a.name<b.name?-1:1);
assert.deepEqual(live.filter(e=>e.name.startsWith('v01f/')&&e.name!==propPath),local);
assert.equal(local.length,41);
assert(!live.some(e=>e.name==='__windstars_installed_build.json'));
assert.equal(live.find(e=>e.name==='scenery.glb')?.sha256,clean.model.derivative);
const entry=live.find(e=>/^assets\/index-.*\.js$/.test(e.name));assert(entry);
for(const marker of ['windstars.u01-g-copy-v2.', 'windstars.u01-g-copy-v2.wayfinding.1','已从旧进度创建体验副本'])
 assert(read(join(web,entry.name)).includes(marker),'missing pinned private G copy witness');
let guard=null;
if(lake){
 const legacyReads=['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import'];
 const webCode=read(join(web,entry.name));
 for(const key of legacyReads)assert(webCode.includes(key),'missing original-save input name');
 const oldWayfinding='windstars.wayfinding.1',privateWayfinding='windstars.u01-g-copy-v2.wayfinding.1';
 assert(!webCode.includes(oldWayfinding)&&webCode.includes(privateWayfinding),'candidate cannot read or write the old waypoint store');
 const transfer={
  'src/core/u01-v2-copy.ts':'f1b9c92242de2725e9e5c28fd87142c46f11912a6bcdd52a155bb7678c4f6445',
  'src/core/save.ts':'f4d499313a275ac851865afacda5a8de9ecf3c6b2a7dbd5d23c464c7a227d371',
  'src/core/m02-save-scope.ts':'4a56a093bff470525b0577de36cd799d0e1598c1d78fc8bb05d04d6cb5cfffc9',
  'src/exploration/wayfinding.ts':'cd2cc14f552a29e548cacf9d6b11da46242c312ff0cf08d51d3a1e184af8a955',
 };
 for(const [name,hash] of Object.entries(transfer))pin(name,hash);
 const l1=JSON.parse(run(process.execPath,'tests/u01-v2-scope.mjs','--g'));
 assert.equal(l1.status,'PASS');assert.equal(l1.candidatePrefix,'windstars.u01-g-copy-v2.');
 assert.equal(l1.cases.length,30);
 guard={sourceFingerprints:transfer,allowedLegacySaveReadKeys:legacyReads,excludedOldWayfindingKey:oldWayfinding,compiledWayfindingKey:privateWayfinding,compiledSaveNamespace:l1.candidatePrefix,
  syntheticGuardCases:l1.cases.length,samePayloadOldKeysUnmodifiedInPriorWebTouch:touchLake.saves.originalSyntheticKeysPreserved,
  newNativeCoverageNotRun:true,realUserSaveRead:false};
}

process.umask(0o077);mkdirSync(dir,{mode:0o700});assert.equal(real(dir),dir);
const stage=mkdtempSync(join(dir,'.and-')), exact=join(dir,lake?
 'WindStars-0.4.0-U01GLake-B26-LOCAL-UNSIGNED.apk':'WindStars-0.4.0-U01GF-B26-LOCAL-UNSIGNED.apk');
const wx={flag:'wx',mode:0o600};
try{
 const jav=join(stage,'classes'),dex=join(stage,'classes.dex'),axml=join(stage,'AndroidManifest.xml'),
    res=join(stage,'res.zip'),linked=join(stage,'raw.apk'),aligned=join(stage,'aligned.apk');
 mkdirSync(jav,{mode:0o700});
 run('java','-jar',ecj,'-8','-bootclasspath',jar,'-d',jav,game);
 const pkg=join(jav,'art/windstars/realm');
 run(d8,'--lib',jar,'--min-api','26','--output',stage,...readdirSync(pkg).filter(s=>s.endsWith('.class')).sort().map(n=>join(pkg,n)));
 const compiled=read(dex);
 assert.equal(sha(compiled),host.reference.dex);
 assert(compiled.equals(bytes(apk0,'classes.dex'))&&compiled.equals(bytes(b25,'classes.dex')));
 for(const token of ['getPackageInfo','getLongVersionCode','__windstars_installed_build.json'])
  assert(compiled.includes(token));
 run(aapt,'compile','--dir','android/res','-o',res);
 write(axml,read(manifest,'utf8')
    .replace('package="art.windstars.realm"','package="'+clean.manifest.applicationId+'"')
    .replace('android:name=".Game"','android:name="art.windstars.realm.Game"'),wx);
 run(aapt,'link','-I',jar,'--manifest',axml,'--replace-version','--version-code','26','-A',web,'-o',linked,res);
 const utc={cwd:stage,env:{...process.env,TZ:'UTC'}};
 execFileSync('touch',['-t','200901010000','classes.dex'],utc);
 execFileSync('zip',['-X','-q',linked,'classes.dex'],utc);
 run(zipalign,'-P','16','4',linked,aligned);run(zipalign,'-c','-P','16','4',aligned);
 run('unzip','-t',aligned);
 assert.equal(badge(aligned,26),v2pXML);
 const native=Object.keys(host.unchangedNative);
 assert.deepEqual(list(aligned),[...native,...live.map(e=>'assets/'+e.name)].sort());
 for(const n of native){
  const actual=bytes(aligned,n);
  assert(actual.equals(bytes(apk0,n)));assert.equal(sha(actual),host.unchangedNative[n]);
 }
 const lint=/(?:[A-Z]:\\Users\\|\/Users\/|\/home\/|\/workspace\/|PRIVATE KEY-----|github_pat_|ghp_[0-9A-Za-z]{20}|libfile_|Bearer |sk-proj-)/i;
 for(const n of list(aligned))assert(!lint.test(bytes(aligned,n).toString('latin1')),'metadata privacy match in '+n);
 assert.deepEqual(payload(aligned),live);unsigned(aligned);
 pin(apk0,clean.package.sha256);pin(b25,host.reference.signed);
 const pack=read(aligned),archiveEntries=list(aligned);
 const abis=archiveEntries.filter(n=>/^lib\/[^/]+\//.test(n));assert.equal(abis.length,0);
 if(lake)pin(earlierB26,oldB26.package.sha256);
 const receipt={schema:lake?'windstars.u01.g-lake-android-offline/1':'windstars.u01.g-field-android-offline/1',
  source:lake?'30ebb373ca775147a649e6ec15d2fa75a543a5d5':'896451e9e173e03d2be98baa5baece54d8d03d1e',
  parents:{B25:host.reference.signed,V2P:clean.package.sha256,G:g.frozenG,...(lake?{earlierGUnsigned:oldB26.package.sha256}:{})},
  manifest:clean.manifest,manifestTree:host.manifestTreeSha256,oneVersionChangeOnlyRelativeToB25:true,
  method:'Recompile pinned ECJ/D8/AAPT2 host. Native bytes equal V2P. No key read/signing code invoked.',
  sdk:host.sdk,identicalNativeEntries:host.unchangedNative,
  metadata:'PackageManager metadata endpoint preserved; no static version file in bundle',
  containedWeb:stats(live),approvedPublicStock:originalResourceList.length,
  ...(lake?{approvedPrivateAddition:{...newProp,license:prop.licenseDeclaration,scope:'local inspect only; no redistribution',
   sourceArchive:prop.sourceArchiveSha256},expectedOnlyAuthoredMediaChange:true,
   oldB26Comparison:{bytes:oldB26.package.bytes,deltaBytes:pack.length-oldB26.package.bytes,sameNative:true,
     webBytesDelta:stats(live).bytes-oldB26.containedWeb.bytes},
   originalB25Comparison:{bytes:read(b25).length,deltaBytes:pack.length-read(b25).length,
     dexSame:true,packageNameSame:true,manifestOnlyVersionCodeDiff:true,originalCertVerifyOnly:true},
   saveGuard:guard,nativeLibraryABIs:[],newW14OrR2Assets:0,
   launchMetadata:'Actual packed Manifest 0.4.0 B26; pinned DEX provides package identity through PackageManager; device UI not run.'}:{}),
  privacy:{cleanGLB:clean.model.derivative,
    itemByteScan:archiveEntries.length,notes:lake?'Privacy-clean V2P originals retained and exact internal woodpile only':'matched existing V2P asset seal; no native or model/texture modifications' },
  visualScope:{railM:g.rideStatus.M02Metres,stations:g.rideStatus.stops,physicalLoops:0,manualLift:false,
    scenery:g.plantBindings.total,newModelFiles:lake?1:0},
  localOnly:{originalB25FileCount:rural.length,threeFacadeFiles:clean.localOnly.exterior,
    heldManifestDigest:sha(JSON.stringify(local)),license:clean.localOnly.license,approval:'HOLD',approvedToDistribute:false},
  saveScope:known.source.saveScope,
  package:{sha256:sha(pack),bytes:pack.length,entries:archiveEntries.length,crc:'PASS',zipAlignment16KiB:true,
    signing:'ABSENT, verify-only negative confirmed',networkPermissions:0},
  oldImmutable:true,android:'NOT RUN',deviceMigration:'NOT RUN',nativePerformance:'NOT RUN',signing:'NOT RUN',
  jointFromApkWeb:'NOT RUN by this packaging check',release:'HOLD',readyForUser:false};
 write(exact,pack,wx);write(join(dir,'inspection.json'),JSON.stringify(receipt,null,2)+'\n',wx);
 console.log(JSON.stringify({manifest:receipt.manifest,package:receipt.package,containedWeb:receipt.containedWeb}));
}finally{rmSync(stage,{recursive:true,force:true});}
