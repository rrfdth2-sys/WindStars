// Materialize a second test directory without disturbing the two-file 58 control.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {here,sha,sub,json,read} from './host.mjs';
assert.equal(process.argv.length,3,'node prepare-58.1.mjs NEW_DIR');
const out=resolve(process.argv[2]);mkdirSync(out,{mode:0o700});
const text=f=>read(join(here,f)),get=f=>json(join(here,f));
const write=(f,data)=>writeFileSync(join(out,f),data,{flag:'wx',mode:0o600});
const initial=get('overlay.json'),plus=get('overlay-58.1.json');
assert.equal(initial.source,plus.source);
assert.equal(sha(text('player58.1.patch')),plus.patchSHA);
write('player58.patch',text('player58.1.patch'));
// The loader and all original gameplay assertions are shared. Only patch IDs,
// the expected source digest and the new zero-bypass assertion change.
const code=text('overlay.mjs'),start=code.indexOf('export const files={'),end=code.indexOf('export function view');
assert(start>0&&end>start);
const overlay=sub(code.slice(0,start)+'export const files='+JSON.stringify(plus.files,null,2)+';\n'+code.slice(end),
  initial.patchSHA,plus.patchSHA).replace('two changed TS files','four changed TS files')
  .replace('two read results','four read results').replace('two-file-overlay','four-file-overlay');
assert.equal(sha(overlay),'98071855350d9a91d9c617ae754a5f6dc082cc0521b4341765e454abcddea74d');
write('overlay.mjs',overlay);
write('compare.mjs',sub(text('compare.mjs'),initial.candidate,plus.candidate));
write('review.mjs',sub(text('review.mjs'),'.map(s=>s.tick),[40]);\n    row.solverBypassTicks=[40];',
  '.map(s=>s.tick),[]);\n    assert.equal(b.samples[39].masked,4670);\n    row.solverBypassTicks=[];'));
for(const f of ['host.mjs','meter.mjs','native.mjs','field.mjs','replay.sh','safety.mjs','regions.mjs','short-58.1.mjs'])write(f,text(f));
// replay.sh compares the fresh host outputs to the frozen control, including
// every event and counter. Write the expected values only to this script directory.
for(const name of ['native.json','gameplay.json']){
  const expected=get(name);expected.candidate=plus.candidate;
  if(name==='native.json'){
    const d=expected.dash;
    assert.deepEqual(d.solverBypassTicks,[40]);d.solverBypassTicks=[];
    for(const x of [d.candidate,d.windows.action.candidate,d.windows.afterTrigger.candidate]){
      assert.equal(x.solverBypass,1);x.solverBypass=0;
    }
  }
  write(name,JSON.stringify(expected,null,2)+'\n');
}
console.log(plus.candidate);
