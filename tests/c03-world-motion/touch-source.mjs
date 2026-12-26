// Verify that the touch candidate changes only the CSS of c8c6189.
// Run once after a private rebuild, native entry replay and reverse check.
import {readFileSync as read,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
const [before,final,reversed,webA,webB,skills]=process.argv.slice(2).map(p=>resolve(p));
assert(skills,'provide BEFORE FINAL REVERSED WEB_BEFORE WEB_FINAL SKILL_REPORT');
const sha=b=>createHash('sha256').update(b).digest('hex');
const file=p=>read(new URL('../../checks/'+p,import.meta.url));
const control='cloud-c03-control-20261226/';
const prev=JSON.parse(file(control+'source-check.json'));
const inventory=path=>readdirSync(path,{recursive:true}).sort().flatMap(rel=>{
  const name=join(path,rel),s=statSync(name);
  return s.isFile() ? [[rel,sha(read(name))]]:[];
});
const tree=dir=>inventory(join(dir,'src'));
const a=tree(before),b=tree(final);
const changed=b.filter(([p,h],i)=>a[i][0]!==p||a[i][1]!==h).map(([p])=>'src/'+p);
const hashRows=rows=>sha(JSON.stringify(rows));
assert.equal(hashRows(a),prev.candidate.finalTree);
assert.equal(a.length,b.length);assert.equal(b.length,273);
assert.deepEqual(changed,['src/style.css']);
assert.deepEqual(tree(reversed),a);
const receipt=p=>JSON.parse(read(p+'.receipt.json'));
const invA=inventory(webA), invB=inventory(webB);
const statics=rows=>rows.filter(([p])=>p!=='index.html'&&!p.startsWith('assets/'));
assert.deepEqual(statics(invA),statics(invB));
assert.equal(statics(invA).length,70);
// Vite hashes transitively linked files. Substitute only exact names found
// in each build's own inventory. No broad edits to the JS or HTML.
function modules(dir,rows) {
  const names=rows.filter(([p])=>p.startsWith('assets/')).map(([p])=>p.slice(7));
  const plain=n=>n.replace(/-[a-zA-Z0-9_-]{8}\.(css|js)$/,'.$1');
  assert.equal(names.length,24);
  assert.equal(new Set(names.map(plain)).size,24);
  const js=names.filter(n=>n.endsWith('.js'));
  assert.equal(js.length,23);
  const linked=[...js.map(n=>'assets/'+n),'index.html'];
  return linked.map(p=>{
    let text=read(join(dir,p),'utf8');
    for(const n of names)text=text.replaceAll(n,plain(n));
    return [plain(p),sha(text)];
  }).sort(([p],[q])=>p<q?-1:p>q?1:0);
}
const linked=modules(webA,invA);
assert.deepEqual(modules(webB,invB),linked);
const raw=inv=>inv.filter(([p])=>p.startsWith('assets/') && p.endsWith('.js'));
const rawEqual=raw(invB).filter(([p,h])=>Object.fromEntries(raw(invA))[p]===h).length;
const entry=inv=>inv.find(([p])=>/^assets\/index-.*\.js$/.test(p))[1];
assert.equal(receipt(webA).result.sha256,prev.fullWorld.builds.final.sha256);
assert.deepEqual(receipt(webA).source,receipt(webB).source);
const meta=JSON.parse(read(skills));
const previous=JSON.parse(file(control+'skills-final.json'));
// c8c6189 also introduced the turn suite. Pin both runner signatures,
// compare every field apart from that signature, including all case details.
const currentDriver=sha(['entry-loader.mjs','run.mjs','host.ts','entry.ts'].map(name=>read(new URL(name,import.meta.url),'utf8')).join(''));
assert.equal(meta.tests,currentDriver);
assert.equal(previous.tests,'48c8cddb209117da1aa0e8e5052f3a9fb526d2f94ee4ab33a878b502e5083081');
assert.deepEqual(meta,{...previous,tests:currentDriver});
assert.equal(meta.pass,54);assert.equal(meta.total,54);
const out={
  base:'c8c61898c7af9cd48c63b5fa64318d73b519f88a',
  patch:sha(file('cloud-c03-touch-20261226/touch-layout.patch')),
  changes:changed,sourceFiles:a.length,beforeTree:hashRows(a),afterTree:hashRows(b),
  style:[a,b].map(rows=>Object.fromEntries(rows)['style.css']),reverseIdentical:true,
  manifest:receipt(webB).result.sha256,entry:[entry(invA),entry(invB)],
  scriptCount:linked.length-1,rawScriptsIdentical:rawEqual,normalizedModulesAndHTML:hashRows(linked),
  exactOutputFilenamesOnly:true,staticIdentical:statics(invA).length,
  skills:sha(read(skills)),skillDrivers:[previous.tests,currentDriver],skillCasesIdentical:true,android:'NOT RUN',signing:'NOT RUN'
};
console.log(JSON.stringify(out,null,2));
