// Use C03's reviewed synthetic yard seed and production build in a disposable
// copy. Reject a changed harness or input. No asset download or APK commands.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
const mode=process.argv[2];
assert(['seed','clean','53','54','55'].includes(mode)&&process.argv.length===7,
  'node build.mjs seed|clean|53|54|55 C03_ROOT R8_SOURCE RECOVERY NEW_OUTPUT');
const [c03,source,recovery,out]=process.argv.slice(3).map(p=>resolve(p));
const work=out+'.driver';
assert(!existsSync(out)&&!existsSync(out+'.receipt.json')&&!existsSync(work));
const sourcePath='tests/c03-world-motion/turn-prepare.mjs';
const pins='checks/cloud-c03-world-motion-20261224/field-2.json';
const read=(path,id)=>{
  const b=readFileSync(join(c03,path),'utf8').replace(/\r\n/g,'\n');
  assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(b)+'\0').update(b).digest('hex'),id,path);
  return b;
};
let driver=read(sourcePath,'29b3a48fbec2b9386c4b0e6e6206e9cdba69a1a1');
const evidence=read(pins,'27f2fa496f7b7bfbbc8fb960f782d5a078378146');
if(['53','54','55'].includes(mode)){
  const anchor="VITE_WS_PRIVATE_FORGE_COLD_COHORT:'1'";
  assert.equal(driver.split(anchor).length,2);
  const flags=['SEALED_CELLS','FINE_SEALED','SOLVER_REGIONS','LOCAL_INDEX',
    'LOCAL_RAYS','DOCK_SWEEP','DOCK_LEAVES','FORGE_51','FORGE_52','BENCH55'];
  if(mode!=='53')flags.push('FORGE_54');
  if(mode==='55')flags.push('FORGE_55');
  driver=driver.replace(anchor,flags.map(n=>'VITE_WS_PRIVATE_P0_'+n+":'1'").join(','));
}
const names=[...driver.matchAll(/\bVITE_WS_PRIVATE_P0_(\w+):'1'/g)].map(m=>m[1]);
assert.equal(names.length,({seed:0,clean:0,'53':10,'54':11,'55':12})[mode]);
assert.equal(new Set(names).size,names.length);
assert.equal(driver.includes("VITE_WS_PRIVATE_FORGE_COLD_COHORT:'1'"),!names.length);
assert(driver.includes("filter(([key])=>!/^(?:VITE_)?WS_/.test(key))"));
for(const [name,contents] of [[sourcePath,driver],[pins,evidence]]){
  const path=join(work,name);mkdirSync(dirname(path),{recursive:true,mode:0o700});
  writeFileSync(path,contents,{flag:'wx',mode:0o600});
}
const run=spawnSync(process.execPath,[join(work,sourcePath),mode==='seed'?'seed':'build',source,recovery,out],{stdio:'inherit'});
assert.equal(run.status,0);
