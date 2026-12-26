// Pinned joint R8-57.1 inputs. Only read existing private work, never configure a build.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,realpathSync} from 'node:fs';
import {resolve,join,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
export const here=dirname(fileURLToPath(import.meta.url));
export const sha=x=>createHash('sha256').update(x).digest('hex');
export const read=p=>readFileSync(p,'utf8'),json=p=>JSON.parse(read(p));
export const save=(p,x)=>writeFileSync(p,JSON.stringify(x,null,2)+'\n',{flag:'wx',mode:0o600});
export const sub=(s,a,b)=>{assert.equal(s.split(a).length,2,'anchor '+a);return s.replace(a,()=>b)};
export const digest='83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061';
export const prod='115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a';
export function pinned(p,id){const text=read(p);assert.equal(sha(text),id,p);return text}
export const driver={
  dash:'c35ac34ae78afc4d7f8baca68d7112dfec85be52e2fe4ee302eae92589a7d64f',
  spawn:'940f1a7e80131765f0e1dea2f971691391bfa389a073cc7f44eaeadf231c63f9',
  raw:'4729a7d4685cd9fdb729c3e5252894d44650d6c37a73095898ca5dabcc9f4e98',
  fault:'3627049819bb13de5f9cdb5f2b7d253f273c0bac07a02179b41911b5986e293f',
  mine:'70b2793ac697eba82f6ddaf5dcac03321adf251b15e2b0093346ada6650925ff',
  ride:'9a39f3be90c3c368c15e2336d0dc8f79070ee6bfae26fb5f0cdccd9bcf65937a',
  brake:'882cda189ebf973210025247455079c0daba0eb9a4b00a603a5b65c0509b8cdc'
};
export async function load(checks,work,rec,seed){
  process.umask(0o077);
  const module=join(checks,'inputs.mjs');
  pinned(module,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
  pinned(join(checks,'pinned.json'),'c168483b2b0ac7733885117bda3f25fcf459b9ca4cbc7efa6044ce7b0dd69a30');
  const {source,webInventory,seedSHA,baseEnv}=await import(pathToFileURL(module));
  const root=join(work,'coach'),web=join(work,'web-coach');
  const src=source(root);
  assert.equal(src.count,845);assert.equal(src.sha256,digest);
  assert.deepEqual(webInventory(web).manifest,{files:97,bytes:28034021,sha256:prod});
  assert.equal(sha(readFileSync(seed)),seedSHA);
  const args=[root,web,join(rec,'field-habitat-v1/districts.json'),join(rec,'flora.json'),seed];
  function stage(lane,out){
    assert(Object.hasOwn(driver,lane));
    const parent=realpathSync(dirname(out));
    for(const x of [work,rec,checks]){
      const d=relative(realpathSync(x),parent);
      assert(d==='..'||d.startsWith('../')||isAbsolute(d),'use an isolated output parent');
    }
    mkdirSync(out,{mode:0o700});
    const original=json(join(checks,'native-'+lane+'.json'));
    let code=pinned(join(work,lane,'yard.mjs'),driver[lane]);
    const host=pinned(join(work,lane,'host.ts'),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
    assert.equal(sha(code+host),original.test);
    writeFileSync(join(out,'host.ts'),host,{flag:'wx'});
    if(['brake','mine','ride'].includes(lane)){
      const fixture=json(join(work,lane,'input.json'));
      assert.equal(sha(JSON.stringify(fixture)),json(join(checks,'native-survey.json')).fixture);
      save(join(out,'input.json'),fixture);
    }
    code=sub(code,'  configFile: false,','  cacheDir: '+JSON.stringify(join(out,'vite-cache'))+',\n  configFile: false,');
    function run(script){
      const path=join(out,'yard.mjs');
      writeFileSync(path,script,{flag:'wx'});
      const result=spawnSync(process.execPath,[path,...args],{cwd:out,env:baseEnv(),stdio:['ignore','pipe','inherit'],
        encoding:'utf8',maxBuffer:32*1024*1024});
      const row=result.stdout?.split('\n').find(s=>s.startsWith('C03_REPORT '));
      assert(row,'no native result '+(result.signal??result.status));
      const report=JSON.parse(row.slice(11));
      save(join(out,'private.json'),report);
      assert.equal(result.status,0,report.error);
      assert.equal(report.test,sha(script+host));
      assert.deepEqual(report.inputs,original.inputs);
      assert(report.settlement&&report.path.noRescueWarp&&report.path.worldSteps===report.ticks);
      return report;
    }
    return {code,original,run};
  }
  return {root,web,src,stage,baseEnv};
}
