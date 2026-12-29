// Verify actual production observer hashes and compare the transformed main in memory.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const [base,inputs]=process.argv.slice(2).map(s=>resolve(s));
const json=p=>JSON.parse(read(p));
const sha=b=>createHash('sha256').update(b).digest('hex');
const data={};
const flag='VITE_WS_PRIVATE_P0_FOUR_MAIN';
const get=async k=>{
  const dir=join(base,k),coach=join(dir,'coach');
  process.chdir(coach);
  const file=resolve('src/main.ts'),src=read(file,'utf8'),o=json(join(dir,'observed.json')),proof=json(join(dir,'proof.json'));
  const {tour69}=await import(pathToFileURL(resolve('tools/m04-69.mjs')));
  const {pins}=await import(pathToFileURL(resolve('tools/m04-a/pins.mjs')));
  const env={...json(join(dir,'flags.json')),WS_M04_69:'1',WS_M02_UNIFIED:'1',WS_M02_DISTRICT_SHA256:pins.field,
    WS_M02_DISTRICTS:join(inputs,'field-habitat-v1/districts.json'),WS_U01_FLORA_SHA256:pins.surface,
    WS_M02_SHAFT_PIN:pins.shaft,WS_U01_RETURN_COLD:pins.cold};
  const [p]=tour69(env);const out=await p.transform(src,file);p.buildEnd(null);
  assert.equal(typeof out,'string');
  const transformed=sha(out);assert.equal(transformed,o.transformedMain);
  if(k==='on')for(const key of ['flags','effective']){
    assert.equal(o[key][flag],'1');delete o[key][flag];
  }
  assert.equal(sha(JSON.stringify(o)),proof.observed);
  delete o.transformedMain;
  data[k]={source:sha(src),transformed,normalized:sha(JSON.stringify(o)),flagStripped:proof.observed};
  return out;
};
const a=await get('on'),b=await get('off'),c=await get('reverse');
assert.equal(b,c);
const line='    Reflect.get(renderer,"__fourMainOwner")?.permit(quality===2&&!lens&&!underground&&!indoor&&aboveWater&&!game.fly&&!game.swim&&!rail?.mounted());\n';
assert.equal(a.split(line).length,2);assert.equal(a.replace(line,''),b);
assert.equal(new Set(Object.values(data).map(v=>v.normalized)).size,1);
console.log(JSON.stringify({data,insertedLines:1,removedOnlyPermission:true}));
