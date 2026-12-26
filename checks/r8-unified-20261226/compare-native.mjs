// Compare only the 57 baseline and the 12-line panel revision. Reuse archived
// receipts at their Git blob IDs. Optional validation of the generated drivers
// needs the private run directories, which must remain outside Git.
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {here,json,sha,save,text,sub,pin,pinned} from './inputs.mjs';
assert([3,5,6].includes(process.argv.length),'node compare-native.mjs RECEIPTS_57 [WORK_57 WORK_57_1 [NEW_REPORT]]');
const [old,one,two,out]=process.argv.slice(2).map(p=>resolve(p));
const archive='1721f7ee1776c265394e8f72b60ab42722b830e7';
const ids={
  "native-survey.json": "85e76be4290c9b20e0057e51097f561e101212b1",
  "native-brake.json": "b4b61816eb37a72d32d62ef52204cea01c129646",
  "native-ride.json": "4c9a85f4df2b312161efafcc3aec293abd21c7cb",
  "native-mine.json": "a446cb88cf4f1952d3840630b2457ddcf56a5117",
  "native-dash.json": "e7f6b4f484ed562363af1fcf3ed89e40d43630f1",
  "native-fault.json": "783bb4d264c584762673fc2edaf0dac4dfde20ce",
  "native-raw.json": "2de457160281f91283dcd64d8a7bb42ed6f1cc4f",
  "native-spawn.json": "818bfa354cb5ab94b196878f4babbe78d8e521c3",
  "web-coach.json": "80aa736a5f652768f5a853436727028e038be91d",
  "source.json": "f8ac2b95fbbbd66b70fa0256ca21849e2b0e6380"
};
const was=k=>JSON.parse(pinned(join(old,k),ids[k])),now=k=>json(join(here,k));
const [base,build]=[was('web-coach.json'),now('web-coach.json')];
assert.equal(base.source,pin.before49.sha256);assert.equal(build.source,pin.result.sha256);
assert.deepEqual(base.allowList,build.allowList);
const [a,b]=[was('source.json'),now('source.json')];
assert.deepEqual(a.control,b.control);assert.deepEqual(a.queryPaths,b.queryPaths);
const delta=Object.keys(b.modes.coach.changes).filter(k=>a.modes.coach.changes[k]!==b.modes.coach.changes[k]);
assert.deepEqual(delta,[pin.focus.file]);
assert.deepEqual(Object.keys(a.modes.coach.changes),Object.keys(b.modes.coach.changes));
const result={archive,source:[base.source,build.source],web:[base.manifest.sha256,build.manifest.sha256],delta,lanes:{}};
for(const name of Object.keys(ids).filter(k=>k.startsWith('native-'))){
  const a=was(name),b=now(name),lane=a.lane;
  assert.equal(b.lane,lane);assert.equal(b.state,'PASS_'+lane.toUpperCase());
  for(const [r,v] of [[a,base],[b,build]]){
    assert.equal(r.source,v.source);assert.equal(r.inputs.manifest,v.manifest.sha256);
  }
  const normalize=({source,scope,test,inputs:{manifest,...other},...row})=>({...row,inputs:other});
  const canonical=normalize(a);
  assert.deepEqual(canonical,normalize(b),lane);
  const pair=[a.test,b.test];
  if(one){
    const runDir=(root,key)=>{
      const legacy=({fault:'fault-public',raw:'fault-cached'})[key];
      for(const k of [key,legacy].filter(Boolean)){
        const f=join(root,k,'receipt.json');
        if(existsSync(f)&&json(f).state===a.state)return join(root,k);
      }
      assert.fail('Missing completed private lane '+key);
    };
    const [before,after]=[runDir(one,lane),runDir(two,lane)];
    const driver=(p,r)=>{
      const yard=text(join(p,'yard.mjs')),host=text(join(p,'host.ts'));
      assert.equal(sha(yard+host),r.test);
      return {yard,host};
    };
    const u=driver(before,a),v=driver(after,b);
    assert.equal(u.host,v.host);
    let code=sub(u.yard,a.scope,b.scope);
    code=sub(code,a.source,b.source);code=sub(code,a.inputs.manifest,b.inputs.manifest);
    assert.equal(sha(code),sha(v.yard),lane);
  }
  result.lanes[lane]={steps:b.ticks,drivers:pair,unchanged:sha(JSON.stringify(canonical)),trace:b.path.trace};
}
if(out)save(out,result);
else assert.deepEqual(result,now('native-regression.json'));
console.log('PASS panel-only source delta and',Object.keys(result.lanes).length,'unchanged native reports',one?'with driver checks':'using pinned receipts');
