// Apply only the C03 station layout after the verified R8 coach stack.
// No control event handler, position, gate, authority or persistence changes.
import assert from 'node:assert/strict';
import {copyFileSync,mkdirSync,symlinkSync,readdirSync,realpathSync,writeFileSync,existsSync} from 'node:fs';
import {join,dirname,resolve,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
import {here,baseEnv,source,delta,pinned,sha,sub,text,json,save,flags} from './inputs.mjs';
process.umask(0o077);
assert.equal(process.argv.length,5,'node touch.mjs WORK C03_TOUCH_LAYOUT_PATCH NEW_UNION');
const [work,patch,out]=process.argv.slice(2).map(x=>resolve(x)),root=join(work,'coach');
const before=source(root),parent=json(join(work,'source.json')),web=json(join(work,'web-coach.json'));
assert.equal(before.sha256,'02212c45830a701d04b14f91fe687ff3c17fef7a50afb5f34ec97ecef1093c29');
assert.equal(before.sha256,parent.modes.coach.sha256);
assert.equal(web.source,before.sha256);assert.deepEqual(web.allowList,flags('coach'));
assert.equal(web.manifest.sha256,'67caf48aa6a07f92c6d3628ac1b773169acc1e5e340050d7a00a187f29ef151a');
const commit='3ad40a218a1bf1841aa4b461dd1887a3fc82de2e',blob='738cc314c9f3a6cbe5b4c267119c87a6a33f134d';
const css=pinned(patch,blob);
assert.equal(sha(css),'14d8760d2b2b2f451a06dd821313c59f1d713916e2d82fd6cca784ee24eb4f28');
assert(!out.startsWith(work+sep)&&!existsSync(out));
const clone=join(out,'coach');mkdirSync(out,{mode:0o700});mkdirSync(clone,{mode:0o700});
for(const k of Object.keys(before.files)){
  const dst=join(clone,k);
  mkdirSync(dirname(dst),{recursive:true,mode:0o700});
  copyFileSync(join(root,k),dst);
}
mkdirSync(join(clone,'node_modules'),{mode:0o700});
for(const k of readdirSync(join(root,'node_modules')).filter(k=>!k.startsWith('.'))){
  symlinkSync(realpathSync(join(root,'node_modules',k)),join(clone,'node_modules',k),'dir');
}
assert.deepEqual(source(clone),before);
const service='src/cartography/m02-coach-service.local.ts',style='src/style.css';
const code=text(join(clone,service)),id='ui.id="m02-unified-yard-controls";';
assert(code.includes('class="coach-actions"')&&!code.includes('yard-mobile-presentation'));
const tagged=sub(code,id,id+'ui.className="m02-coach-panel";');
// Keep specificity of :not() and every declaration. The two unconditional
// direct-child rules get a zero-specificity class exclusion as well.
const adapted=css.replaceAll('.yard-mobile-presentation)', '.yard-mobile-presentation, .m02-coach-panel)')
  .replaceAll('#m02-unified-yard-controls > ', '#m02-unified-yard-controls:where(:not(.m02-coach-panel)) > ');
const selectors=adapted.split('\n').filter(s=>s.includes('#m02-unified-yard-controls'));
assert(selectors.length>12&&selectors.every(s=>s.includes('.m02-coach-panel')));
assert.equal(adapted.replaceAll(', .m02-coach-panel)',')').replaceAll(':where(:not(.m02-coach-panel))',''),css);
function apply(reverse){
  const a=spawnSync('git',['apply','--whitespace=error-all',...(reverse?['--reverse']:[]),'-'],
    {cwd:clone,env:baseEnv(),input:adapted,encoding:'utf8'});
  assert.equal(a.status,0,a.stderr);
  writeFileSync(join(clone,service),reverse?code:tagged);
}
apply(false);const combined=source(clone),changes=delta(before,combined);
assert.deepEqual(Object.keys(changes).sort(),[service,style]);
apply(true);const reverted=source(clone);assert.deepEqual(reverted,before);
apply(false);assert.deepEqual(source(clone),combined);assert.deepEqual(source(root),before);
const result={base:before.sha256,parentWeb:web.manifest.sha256,commit,blob,raw:sha(css),adapted:sha(adapted),
  selectors:selectors.length,panel:'m02-coach-panel',allowList:flags('coach'),reverted:reverted.sha256,
  modes:{coach:{sha256:combined.sha256,count:combined.count,changes}},generator:sha(text(join(here,'touch.mjs')))};
save(join(out,'source.json'),result);
console.log(JSON.stringify({candidate:combined.sha256,selectors:result.selectors,changes,rollback:result.reverted}));
