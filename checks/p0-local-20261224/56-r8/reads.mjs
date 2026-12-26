// Preserve all service probes, including every repeated one. In a separate
// untimed run, require an actual native hit and a translated same-leaf miss
// for every tagged ray. The additional direct casts never feed the caller.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
const [version,...paths]=process.argv.slice(2);
assert(['55','56'].includes(version)&&paths.length===6,
 'node reads.mjs 55|56 C03 CANDIDATE CLEAN_WEB RECOVERY SEED NEW_WORK');
const [c03,root,web,rec,seed,work]=paths.map(s=>resolve(s));
const parent=(k,digest)=>{
  const s=readFileSync(new URL('../55-r8/'+k,import.meta.url),'utf8').replace(/\r\n/g,'\n');
  assert.equal(createHash('sha256').update(s).digest('hex'),digest);return s;
};
const native=parent('native.mjs','b31467a14ca140b94597e7740038e9ed8067385345b05a73000861537e82e972');
let driver=parent('reads.mjs','4f9299ad2e8d924cc24bcdf45ef9f66af645415f5424c10ee70012cb24abbbb7');
const sub=(a,b)=>{assert.equal(driver.split(a).length,2,a);driver=driver.replace(a,()=>b)};
sub("['53','54','55']","['55','56']");
sub('[file,version,c03',"[file,'55',c03");
if(version==='56')sub("const before=","sub(\"flags.push('FORGE_55');\",\"flags.push('FORGE_55','FORGE_56');\");\nconst before=");
sub('let active,context=', 'let witness,active,context=');
sub('    active=calls;', '    active=calls;witness=[];');
sub('      try{return native.apply(this,a)}finally{depth--}',String.raw`
      try{
        const hit=native.apply(this,a);
        if(key==="roster-services/castRay"||key==="service-4/castRay"){
          const ray=a[2],max=a[3],solid=a[4],id=hit?.collider?.handle??hit?.colliderHandle;
          assert(hit&&id!==undefined,key);
          const c=w.colliders.get(id);
          assert(c&&c.isValid()&&c.isEnabled()&&!c.isSensor(),key);
          assert(c.intersectsRay(ray,max));
          const at=c.castRay(ray,max,solid);
          assert(at>=0&&at<=max&&Math.abs(at-hit.timeOfImpact)<1e-5,key);
          const p=ray.origin,d=ray.dir;
          const empty=new ray.constructor({x:p.x,y:p.y+64,z:p.z},d);
          const clear=!c.intersectsRay(empty,max);
          assert(clear,key);
          witness.push({key,id,p:[p.x,p.y,p.z],dir:[d.x,d.y,d.z],max,solid,at,hit:hit.timeOfImpact,clear});
        }
        return hit;
      }finally{depth--}`);
sub('    return calls;',[
  '    const heights=witness.map(v=>v.at);',
  '    return {calls,evidence:{hits:witness.length,misses:witness.filter(v=>v.clear).length,',
  '      minImpact:Math.min(...heights),maxImpact:Math.max(...heights),',
  '      unique:new Set(witness.map(v=>v.id)).size,',
  '      ordered:createHash("sha256").update(JSON.stringify(witness)).digest("hex")}};'
].join('\n'));
sub('  const calls=sampleReads(', '  assert.equal(!!canvas.__p0Query56,'+(version==='56')+');\n  const {calls,evidence}=sampleReads(');
sub('  report.readWindows.push({label,start,steps,',[
 '  assert.equal(calls["roster-services/castRay"],18*steps);',
 '  assert.equal(calls["service-4/castRay"],12*steps);',
 '  assert.equal(tagged,30*steps);assert.equal(evidence.hits,tagged);assert.equal(evidence.misses,tagged);',
 '  report.readWindows.push({label,start,steps,evidence,'
].join('\n'));
mkdirSync(work,{mode:0o700});
for(const [k,s] of [['native.mjs',native],['driver.mjs',driver]])writeFileSync(join(work,k),s,{mode:0o600,flag:'wx'});
const proc=spawnSync(process.execPath,[join(work,'driver.mjs'),version,c03,root,web,rec,seed,join(work,'run')],{stdio:'inherit'});
if(proc.status!==0)process.exitCode=proc.status??1;
