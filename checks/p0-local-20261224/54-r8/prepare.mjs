// Offline reconstruction from a pinned, private, clean R8 and 54-retirement.
// Writes only to a new directory. Never overlay an installed game or a checkout.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

assert.equal(process.argv.length,4,'node prepare.mjs R8_CLEAN NEW_DIRECTORY');
const src=realpathSync(process.argv[2]), out=resolve(process.argv[3]), dst=join(out,'candidate');
const here=dirname(fileURLToPath(import.meta.url));
const read=file=>readFileSync(file,'utf8');
const sha=b=>createHash('sha256').update(b).digest('hex');
const pinned=resolve(here,'../54-retirement/prepare.mjs');
assert.equal(sha(read(pinned).replace(/\r\n/g,'\n')),'1fc473d2c7e75833f4e8ddf13edffa45793230a68846d0d8f3d9996bc87823b2');
const inventory=root=>{
  const files=['src','studio','tools','checks','tests'].flatMap(d=>{
    assert(lstatSync(join(root,d)).isDirectory());
    return readdirSync(join(root,d),{recursive:true}).map(k=>d+'/'+k.replaceAll('\\','/'));
  }).concat(['index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','vite.m02-world.config.ts','README.md','AGENTS.md'])
    .filter(k=>{const s=lstatSync(join(root,k));assert(s.isFile()||s.isDirectory());return s.isFile()}).sort();
  const hash=createHash('sha256');
  for(const k of files)hash.update(k+'\0').update(readFileSync(join(root,k))).update('\0');
  return {files,sha256:hash.digest('hex')};
};
const base=inventory(src);
assert.equal(base.files.length,829);
assert.equal(base.sha256,'5fcf8b23357958b9d89dd1c897358a4b7b6500cf6c1c034c9e6e21048f075381','need exact R8 input');
assert(!existsSync(out));
mkdirSync(out,{mode:0o700});
const prior=JSON.parse(execFileSync(process.execPath,[pinned,join(out,'reconstruct')],{encoding:'utf8'}));
assert.equal(prior.verifiedModules,22);
const host=join(out,'reconstruct','host'), p0=k=>read(join(host,k)), r8=k=>read(join(src,k));
const changes=new Map();
const add=(k,bytes)=>{assert(!base.files.includes(k)&&!changes.has(k),k);changes.set(k,bytes)};
const edit=(k,bytes)=>{assert(base.files.includes(k)&&!changes.has(k)&&bytes!==r8(k),k);changes.set(k,bytes)};
const sub=(s,a,b,count=1)=>{assert.equal(s.split(a).length,count+1,a);return s.replaceAll(a,()=>b)};
const slice=(s,a,b)=>{
  assert.equal(s.split(a).length,2,a);
  const i=s.indexOf(a),j=s.indexOf(b,i+a.length);
  assert(j>i,b);return s.slice(i,j);
};
const cart='src/cartography/m02-',forge='studio/forge/';
for(const name of ['dock-sweep','local-index','p0-bend-window','p0-owner53','sealed-cells','solver-regions']){
  const k='src/world/'+name+'.ts';add(k,p0(k));
}
for(const name of ['civil','guarded','registry']){
  const k=forge+'p0-playable-'+name+'.ts';add(k,p0(k));
}
// Reuse the live R8 tile emitter verbatim apart from keeping its materials
// reachable by the candidate's original failed-install cleanup.
const batch=r8(forge+'m02-underground-batch.ts');
let tile=slice(batch,' for(const [c,items] of boxes){',' phys.world.updateSceneQueries();');
tile=sub(tile,'const material=new T.MeshLambertMaterial({color:c});','const material=new T.MeshLambertMaterial({color:c});materials.push(material);');
tile=sub(tile,'root.add(inst);\n  }','root.add(inst);materials.push(inst.material);\n  }');
const adapter=forge+'p0-playable-forge.ts', old=p0(adapter);
add(adapter,sub(old,slice(old,'  for(const [color,items] of boxes){','  scene.add(root);'),tile));
add(cart+'forge-p054.local.ts',p0(cart+'forge-co-install-recovery.local.ts'));
// Three P0 hook inputs match the original tree exactly. Only transplant
// the two new P0 spans for the fourth so the R8 yard presentation survives.
for(const name of ['world-ride','loaded-lift-device','jade-mirror-entry']){
  const k=cart+name+'.ts';
  assert.equal(r8(k),read(resolve(here,'../../..',k)).replace(/\r\n/g,'\n'),k);
  edit(k,p0(k));
}
const yard=cart+'unified-yard.local.ts', y=p0(yard);
const hook=slice(y,'  if(useForge52){','  host.phys.world.updateSceneQueries();mounted=true;');
const anchor='  host.phys.world.updateSceneQueries();mounted=true;';
edit(yard,y.slice(0,y.indexOf('\n')+1)+sub(r8(yard),anchor,hook+anchor));
// One installer and one owner. The old cold cohort is excluded on the
// candidate branch, even when another builder supplies its legacy flag.
const on=['SEALED_CELLS','FORGE_51','FORGE_52'].map(k=>'import.meta.env.VITE_WS_PRIVATE_P0_'+k+'==="1"').join('&&');
const dual=cart+'dual-entry.ts',call='await import("./m02-forge-co-install-recovery.local")';
edit(dual,sub(r8(dual),call,on+'?await import("./m02-forge-p054.local"):'+call));
const main='src/main.ts', arm='if(import.meta.env.VITE_WS_PRIVATE_FORGE_COLD_COHORT==="1")';
edit(main,sub(r8(main),arm,'if('+on+') (await import("./world/sealed-cells")).armSealedCells(phys,canvas); else '+arm,2));

for(const k of new Set([...base.files,...changes.keys()])){
  const target=join(dst,k);
  mkdirSync(dirname(target),{recursive:true,mode:0o700});
  writeFileSync(target,changes.get(k)??readFileSync(join(src,k)),{mode:0o600,flag:'wx'});
}
// Local dependency targets only. Vite's own cache directory is private.
const deps=join(dst,'node_modules');
mkdirSync(deps,{mode:0o700});
for(const name of readdirSync(join(src,'node_modules')).filter(n=>!n.startsWith('.'))){
  const parent=realpathSync(join(src,'node_modules',name));
  if(lstatSync(parent).isDirectory())symlinkSync(parent,join(deps,name),'junction');
}
const candidate=inventory(dst);
assert.equal(inventory(src).sha256,base.sha256);
console.log(JSON.stringify({scope:'R8 isolated source only',inputs:base.files.length,source:base.sha256,
  verifiedModules:prior.verifiedModules,candidate:candidate.sha256,changed:changes.size,
  files:Object.fromEntries([...changes].map(([k,b])=>[k,sha(b)]))},null,2));
