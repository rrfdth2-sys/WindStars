// Attest the complete bundles and keep the unmodified control separate.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const d=__dirname,priv=path.join(d,'private'),prior=require('../m03-frame-matrices/live.json');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f));
const revision=require('./revision.json'),chain=require('./cloud-chain.json'),pins=require('./private/before-pins.json');
assert.equal(sha(read(path.join(d,'runtime.patch'))),revision.patch.sha256);
assert.deepEqual(revision.patch,chain.patch);
for(const [f,h] of Object.entries(revision.files))assert.equal(sha(read(path.join(d,f))),h,f);
const names=['control','inactive','live','paired'],bundles={};
for(const name of names){
 const control=name==='control',audit=name==='paired',enabled=audit||name==='live';
 const host=path.join(priv,control?'reference':'host');
 for(const [f,h]of Object.entries(pins))assert.equal(sha(read(path.join(host,f))),control?h:(revision.patch.after[f]||h),f);
 const base=path.join(host,'checks/p0/work',name),rec=json(path.join(priv,name+'.json'));
 assert.equal(rec.enabled,enabled);assert.equal(rec.world,prior.world);assert.equal(rec.nonCodeDigest,prior.nonCodeDigest);
 assert.equal(rec.nonCodeFiles,prior.nonCodeFiles);assert(!rec.closedReturnAuthorized);
 const inv=fs.readdirSync(base,{recursive:true}).map(f=>f.replaceAll('\\','/')).sort().flatMap(name=>{
   const file=path.join(base,name),st=fs.lstatSync(file);assert(!st.isSymbolicLink());
   return st.isFile()?[{name,bytes:st.size,sha256:sha(read(file))}]:[];
 });
 assert.equal(sha(JSON.stringify(inv)),rec.result.sha256);
 assert.equal(sha(read(base+'.receipt.json')),rec.receiptSHA256);
 if(!enabled){assert.deepEqual(rec.result,prior.result);assert.equal(rec.receiptSHA256,prior.receiptSHA256)}
 const js=inv.filter(k=>k.name.endsWith('.js')).map(k=>read(path.join(base,k.name)).toString());
 const count=s=>js.filter(k=>k.includes(s)).length;
 const draw=count('__m03WaterDraw'),pair=count('__m03Pair');
 assert.equal(draw,enabled?1:0);assert.equal(pair,audit?1:0);
 if(!control)assert.equal(rec.sky,revision.patch.after['src/sky.ts']);
 bundles[name]={...rec,draw,pair};
}
const data={base:revision.base,patch:revision.patch.sha256,originalWindows:prior.result,sourceTreeWindows:chain.windowsParity,
   native:sha(read(path.join(priv,'native.json'))),node:process.version,platform:process.platform,arch:process.arch,
   controlAndInactiveByteIdentity:'PASS',nonCodeIdentity:'PASS',reverseAndReapply:'PASS',bundles};
fs.writeFileSync(path.join(priv,'builds.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
console.log('PASS',names.map(n=>[n,bundles[n].result.sha256,bundles[n].draw,bundles[n].pair]));
