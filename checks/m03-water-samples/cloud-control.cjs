// Build unmodified e47e999 from pinned bytes, separately from the candidate.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const priv=path.join(__dirname,'private'),ref=path.join(priv,'reference');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const pins=require('./private/before-pins.json'),base=require('./checkpoint.json');
assert.equal(sha(JSON.stringify(pins)),require('./before.json').sourceDigest);
assert.equal(Object.keys(pins).length,810);
fs.mkdirSync(ref);
const put=(p,b)=>{const f=path.join(ref,p);assert(f.startsWith(ref+path.sep));
  fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b,{flag:'wx'})};
for(const [f,hash] of Object.entries(pins)){
  const content=fs.readFileSync(path.join(priv,base.patch.before[f]?'stock':'host',f));
  assert.equal(sha(content),hash,f);put(f,content);
}
put('checks/p0/original.sha256.json',JSON.stringify({original:pins}));
fs.mkdirSync(path.join(ref,'node_modules'));
const original=fs.readFileSync(path.join(__dirname,'build.cjs'),'utf8');
assert.equal(sha(original),base.files['build.cjs']);
const src=original.replace("path.resolve('../../inputs')",'path.resolve("inputs")')
  .replace("'private/host'","'private/reference'");
assert.deepEqual(process.argv.slice(2),['control=off']);
Function('require','__dirname',src)(require,__dirname);
