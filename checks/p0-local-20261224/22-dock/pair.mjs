// One measured baseline and two candidates. Run from the second app root,
// with the first controlled A+B log and the second B-only log as arguments.
// Only the baseline is reused. Check every baseline file from both builds.
import fs from "node:fs";
import {resolve,dirname} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const load=p=>JSON.parse(fs.readFileSync(p));
const hash=b=>createHash("sha256").update(b).digest("hex");
const [one,two]=process.argv.slice(2),first=load(one),second=load(two);
assert.equal(first.status,"COLLECTED");assert.equal(second.status,"COLLECTED");
assert.equal(first.browser,second.browser);
assert.deepEqual(first.samples.map(s=>s.tag),["a21","b22"]);
assert.deepEqual(second.samples.map(s=>s.tag),["b22"]);
const [a,old]=first.samples,[b]=second.samples;
const [ca,cb]=load("checks/p0/22-build.json");
assert.deepEqual(a.inventory,ca.inventory);
assert.deepEqual(b.inventory,cb.inventory);
assert.notEqual(old.inventory.sha256,b.inventory.sha256);
assert.equal(ca.assets,cb.assets);
assert.equal(a.seed,b.seed);assert.deepEqual(a.before,b.before);
assert.deepEqual(a.boot.res,b.boot.res);assert.equal(a.boot.gpu,b.boot.gpu);
const roots=["dock-audit","dock-confirm-audit"].map(name=>resolve("..",name,"checks/p0/work/a21"));
const measure=root=>{
  const list=fs.readdirSync(root,{recursive:true}).sort().flatMap(name=>{
    const f=resolve(root,name),stat=fs.lstatSync(f);assert(!stat.isSymbolicLink());
    return stat.isFile()?[{name,bytes:stat.size,sha256:hash(fs.readFileSync(f))}]:[];
  });
  assert.equal(list.length,a.inventory.files);assert.equal(hash(JSON.stringify(list)),a.inventory.sha256);
  return list;
};
const base=measure(roots[0]);assert.deepEqual(base,measure(roots[1]));
for(const {name} of base)assert(fs.readFileSync(resolve(roots[0],name)).equals(fs.readFileSync(resolve(roots[1],name))));
const pairing={baseline:"first run a21",candidate:"second run b22",baseFiles:base.length,
  byteMatch:a.inventory.sha256,firstCandidate:old.inventory.sha256,candidateInventory:b.inventory.sha256,
  firstLogSHA256:hash(fs.readFileSync(one)),secondLogSHA256:hash(fs.readFileSync(two))};
const out={status:"COLLECTED",scope:"Independent P0 cloud, sequential A, first B, refined B. A reused after byte equality. No desktop FPS.",
  browser:first.browser,pairing,samples:[a,b]};
fs.writeFileSync(resolve(dirname(two),"paired.json"),JSON.stringify(out),{flag:"wx"});
console.log(pairing);
