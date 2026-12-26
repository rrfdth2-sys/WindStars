// Read-only fit check on the pinned M02-48 coach. No builds, writes or playthrough.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
assert.equal(process.argv.length,4,'node bridge.mjs M02_48_DIR PREPARED_COACH');
const [scripts,original]=process.argv.slice(2).map(p=>resolve(p));
const pin='cc86dd39d6e0ac3c615d364d61e8d8b3d30c67b7';
const blobs={'inputs.mjs':'47e9ce26a23cf21dbe51da9488371fd53bc3ddd5','build.mjs':'ddda2c33f6337838b442735aad5144f09c404856',
  'native.mjs':'c947281524b5a58555114076a300279078ad8a49','drive.mjs':'0ac2d79bed6588a126b4d0cb596df33f2c7c0a19',
  'source.json':'e3455430140dde5d69fb5734ed691853822544fe'};
const read=p=>readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const sha=s=>createHash('sha256').update(s).digest('hex');
const get=name=>{
  const b=read(join(scripts,name));
  assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(b)+'\0').update(b).digest('hex'),blobs[name],name);
  return b;
};

for(const k of Object.keys(blobs))get(k);
const prior=JSON.parse(get('source.json')).modes.coach;
assert.equal(prior.sha256,'02212c45830a701d04b14f91fe687ff3c17fef7a50afb5f34ec97ecef1093c29');
const {source}=await import(pathToFileURL(join(scripts,'inputs.mjs')));
const before=source(original);
assert.equal(before.sha256,prior.sha256);
const registration=read(join(original,'src/cartography/m02-unified-yard.local.ts'));
const coachService=read(join(original,'src/cartography/m02-coach-service.local.ts'));
const permission=read(join(original,'src/world/p0-dock55.ts'));
assert.equal(registration.split('registerMine55(w,rig,site.contract.vehicles.mine,').length,2);
assert(!registration.includes('registerMine55(w,rig,site.contract.vehicles.passenger,'));
assert(coachService.includes('rig.openBoarding("passenger",train.point()'));
assert(permission.includes('mine=id+".car.mine"')&&permission.includes('vehicleId===mine&&rig.travel.mine===car'));
assert(permission.includes('c===hull&&change.shapes===0')&&permission.includes('rig.openBoardingRole!=="mine"'));
const roles={registered:'m02.ridge-tide.exchange.car.mine',excluded:'m02.ridge-tide.exchange.car.passenger',
  mineOnly:true,passengerPermit:false};
const patch=read(new URL('query56.patch',import.meta.url));

const apply=(...args)=>execFileSync('git',['-c','core.autocrlf=false','apply','--whitespace=error-all',...args,'-'],
  {cwd:original,env:{PATH:process.env.PATH,GIT_CEILING_DIRECTORIES:dirname(original)},input:patch,encoding:'utf8'});
const paths=apply('--numstat').trim().split('\n').map(r=>r.split('\t')[2]);
assert.deepEqual(paths,['src/world/p0-query56.ts','src/world/local-index.ts','src/world/p0-dock55.ts',
  'src/world/sealed-cells.ts','src/cartography/m02-transfer-native-fixture.ts']);
for(const [f,h] of Object.entries(prior.changes)){
  assert(!paths.includes(f),f);
  assert.equal(before.files[f],h,f);
}
apply('--check');
assert.deepEqual(source(original),before);
console.log(JSON.stringify({state:'PASS_READ_ONLY',pin,blobs,roles,patch:sha(patch),common:prior.reversed,
  coach:before.sha256,count:before.count,checkedPaths:paths,unchangedMain:before.files['src/main.ts'],
  disjoint:Object.keys(prior.changes),build:'NOT RUN',combinedGameplay:'NOT RUN'},null,2));
