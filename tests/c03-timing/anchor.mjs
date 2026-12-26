// Derive one source anchor without touching a source checkout. The only
// persistent output, when requested, is a new directory containing src/.
import assert from 'node:assert/strict';
import { cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [source, ...args] = process.argv.slice(2);
assert(source && (!args.length || (args[0]==='--export' && args.length===2) ||
  (args[0]==='--check' && args.length===5)), 'anchor.mjs R8 [--export NEW_DIR | --check BASE FINAL AR JOINT]');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const sum=rows=>sha(JSON.stringify(rows));
const inventory = root => {
  const src=join(root,'src');
  const rows=readdirSync(src,{recursive:true}).sort().flatMap(name=>{
    const path=join(src,name), stat=lstatSync(path);
    assert(!stat.isSymbolicLink(),'unexpected link in src');
    return stat.isFile()?[[name.replaceAll('\\','/'),sha(readFileSync(path))]]:[];
  });
  assert.equal(rows.length,273);
  return rows;
};
const checks=fileURLToPath(new URL('../../checks/',import.meta.url));
const earlier='cloud-c03-world-motion-20261224/', control='cloud-c03-control-20261226/';
const touch='cloud-c03-touch-20261226/', current='cloud-c03-timing-20261226/';
const overlay=current+'ar-buffer-only.patch', fix=current+'timing.patch';
const chain=['input-ownership','short-walk','pose-cost','camera-elapsed','foot-transfer','charge-feedback',
  'blade-trace','release-ownership'].map(k=>earlier+k+'.patch').concat(control+'charge-turn.patch',touch+'touch-layout.patch');
const pins=JSON.parse(readFileSync(join(checks,touch+'source-check.json')));
const clean=inventory(resolve(source));
assert.equal(sum(clean),'289775409a9559e0870c404ad9098d01b6cb5f0264090d35fbeb0343c87db3b0','expected clean R8 src');
const dir=mkdtempSync(join(tmpdir(),'c03-anchor-'));
const patch=(name,reverse=false)=>{
  const bytes=readFileSync(join(checks,name));
  const options=['apply','--whitespace=error',...(reverse?['-R']:[])];
  for(const test of [true,false])execFileSync('git',[...options,...(test?['--check']:[]),'-'],{cwd:dir,input:bytes});
};
const delta=(a,b)=>b.filter(([p,h],i)=>a[i][0]!==p||a[i][1]!==h).map(([p])=>'src/'+p);
const describe=rows=>({tree:sum(rows),files:rows.length,selected:Object.fromEntries(rows.filter(([path])=>
  ['game.ts','main.ts','controls.ts','physics.ts','character.ts','style.css','animation/motion.ts',
    'animation/beats.ts','animation/swordAssist.ts'].includes(path)))});
try {
  cpSync(join(resolve(source),'src'),join(dir,'src'),{recursive:true});
  for(const name of chain)patch(name);
  const base=inventory(dir);
  assert.equal(sum(base),pins.afterTree);
  patch(fix);
  const final=inventory(dir);
  assert.deepEqual(delta(base,final),['src/animation/motion.ts','src/game.ts']);
  assert.equal(sum(final),'a8fc8ec213681ccb7744b88583fb909a6eb221a46f2219691141043785835332');
  patch(overlay);
  const joint=inventory(dir);
  assert.deepEqual(delta(final,joint),['src/animation/beats.ts']);
  patch(fix,true);
  const art=inventory(dir);
  assert.deepEqual(delta(base,art),['src/animation/beats.ts']);
  assert.equal(Object.fromEntries(art)['animation/beats.ts'],'05dc17a863800a599e9aef17fcddda8f50c510cffe5825df1267dd02fb5f1fbf');
  patch(fix);
  assert.deepEqual(inventory(dir),joint);
  patch(overlay,true);
  assert.deepEqual(inventory(dir),final);
  patch(fix,true);
  assert.deepEqual(inventory(dir),base);
  for(const name of chain.slice().reverse())patch(name,true);
  assert.deepEqual(inventory(dir),clean);
  if(args[0]==='--check') {
    for(const [i,expected] of [base,final,art,joint].entries())
      assert.deepEqual(inventory(resolve(args[i+1])),expected,'tested sources differ from replay');
  } else if(args[0]==='--export') {
    for(const name of [...chain,fix])patch(name);
    assert.deepEqual(inventory(dir),final);
    const out=resolve(args[1]);
    mkdirSync(out,{mode:0o700});
    cpSync(join(dir,'src'),join(out,'src'),{recursive:true,force:false,errorOnExist:true});
    assert.deepEqual(inventory(out),final);
  }
  const item=path=>({path:'checks/'+path,sha256:sha(readFileSync(join(checks,path)))});
  console.log(JSON.stringify({
    baseCommit:'3ad40a218a1bf1841aa4b461dd1887a3fc82de2e',
    treeFormat:'SHA-256 of compact sorted [path relative to src, SHA-256] rows',
    clean:sum(clean),order:[...chain,fix].map(item),base:describe(base),candidate:describe(final),
    changes:delta(base,final),reverseToBase:true,reverseAllToClean:true,
    compatibilityOnly:{commit:'e74cadf7c0eb07731e58dd8d2f71408d78fbcd33',overlay:item(overlay),
      originalWithBuffers:sum(art),joint:sum(joint),beats:Object.fromEntries(art)['animation/beats.ts'],
      bothOrdersIdentical:true,changes:delta(final,joint)}
  },null,2));
} finally {
  rmSync(dir,{recursive:true,force:true});
}
