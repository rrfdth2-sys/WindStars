// Stage archived source modules in a fresh directory. No network, Git writes or generated assets.
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
const here=dirname(fileURLToPath(import.meta.url)),repo=resolve(here,"../../..");
const pins={
  "src/cartography/rail-line.ts": "cd4f6bb677476d5e0e681ded46583e07ba323d7a",
  "src/cartography/rail-volume.ts": "54bf9a369adb9f171e713f688b11bd2cec1c5654",
  "src/cartography/rail-cart.ts": "174956f22cbb583908dfa634f87f6172cb2c21f9",
  "src/cartography/rail-fixed-track.ts": "f9b5a93acd187872ab2e79a229ad3266a64fc565",
  "studio/forge/m02-underground-batch.ts": "3054d3b339e45aafe9e7800e183486706101d338",
  "studio/examples/m02/bluedepth-west-trunk.candidate.json": "d55f1b5323e1a21fa3a55e910c615a49f8fbda04",
  "studio/examples/m02/bluedepth-northwest-arc.candidate.json": "39ec3f7b24f51823d287a0161091ac0317fc6847",
  "src/cartography/m02-jade-mirror-entry.ts": "b456431874e6b011ab155788f216658c3620f764",
  "src/cartography/m02-unified-yard.local.ts": "92011d7b777ffe775fbbde8f092fa76264551894",
  "src/cartography/m02-loaded-lift-device.ts": "d434754f16adc0f979b657f5745deccb0a597992",
  "src/cartography/m02-forge-co-install-recovery.local.ts": "32cbaf5d6837eacd54e7586f791f21e89c899bc3",
  "src/cartography/m02-world-ride.ts": "273e56863e8060eedc97700ca358bfa17139ad17",
  "checks/p0-local-20261224/08-sealed/changes.patch": "a7fbde9c3a464e14745d9505399264a2010bc4ae",
  "checks/p0-local-20261224/15-fine/changes.patch": "aa146992487bcadd02fa924724972537c556706e",
  "checks/p0-local-20261224/16-local/changes.patch": "df85ecae1de647b2160fd4f5b6f36313845a47e5",
  "checks/p0-local-20261224/17-solver/changes.patch": "15f921681785e7516dd4fff25d7a978aa101bad5",
  "checks/p0-local-20261224/19-wake/changes.patch": "9b167b9abbc16266278a0c60aad08bbcbd4203e8",
  "checks/p0-local-20261224/21-queries/changes.patch": "f8632a26b5c23c97cca640b3d99c459a04454bc7",
  "checks/p0-local-20261224/22-dock/runtime.patch": "1dba83d245eae080ba5f7210a3a2bd5f16bbf91b",
  "checks/p0-local-20261224/23-leaves/runtime.patch": "507bec82832c6349602e0820ae56dec17f029c03",
  "checks/p0-local-20261224/29-forge/runtime-from-23.patch": "8bf6f8b45dec67c46338de62b1667f824f2a153e",
  "checks/p0-local-20261224/30-civil/runtime-from-29.patch": "1fceaa6bec2b1eae399ac1bcc983d56d6aff887c",
  "checks/p0-local-20261224/51-register/adapter.patch": "a95d48987eaf14e9482c22faf3d3ef37022a8be7",
  "checks/p0-local-20261224/52-guarded/supplement.patch": "aad4f216e412e103945d6e2c6339392d024223eb"
};
const assemble=(read,delta)=>{
  const files=[
  "src/cartography/rail-line.ts",
  "src/cartography/rail-volume.ts",
  "src/cartography/rail-cart.ts",
  "src/cartography/rail-fixed-track.ts",
  "studio/forge/m02-underground-batch.ts",
  "studio/examples/m02/bluedepth-west-trunk.candidate.json",
  "studio/examples/m02/bluedepth-northwest-arc.candidate.json",
  "src/cartography/m02-jade-mirror-entry.ts",
  "src/cartography/m02-unified-yard.local.ts",
  "src/cartography/m02-loaded-lift-device.ts",
  "src/world/sealed-cells.ts",
  "src/world/solver-regions.ts",
  "src/world/local-index.ts",
  "src/world/dock-sweep.ts",
  "src/cartography/m02-forge-co-install-recovery.local.ts",
  "studio/forge/p0-playable-forge.ts",
  "studio/forge/p0-playable-registry.ts",
  "studio/forge/p0-playable-civil.ts",
  "studio/forge/p0-playable-guarded.ts",
  "src/world/p0-bend-window.ts",
  "src/cartography/m02-world-ride.ts",
  "src/world/p0-owner53.ts"
];
  const history=[
  "checks/p0-local-20261224/08-sealed/changes.patch",
  "checks/p0-local-20261224/15-fine/changes.patch",
  "checks/p0-local-20261224/16-local/changes.patch",
  "checks/p0-local-20261224/17-solver/changes.patch",
  "checks/p0-local-20261224/19-wake/changes.patch",
  "checks/p0-local-20261224/21-queries/changes.patch",
  "checks/p0-local-20261224/22-dock/runtime.patch",
  "checks/p0-local-20261224/23-leaves/runtime.patch",
  "checks/p0-local-20261224/29-forge/runtime-from-23.patch",
  "checks/p0-local-20261224/30-civil/runtime-from-29.patch"
];
  const adapters=[
  "checks/p0-local-20261224/51-register/adapter.patch",
  "checks/p0-local-20261224/52-guarded/supplement.patch"
];
  function apply(src,p,file) {
    const parts=p.split(/^diff --git /m).filter(x=>x.split("\n",1)[0]==="a/"+file+" b/"+file);
    if(!parts.length)return src;
    if(parts.length!==1)throw Error("Duplicate diff "+file);
    const chunks=parts[0].split(/^@@ [-+0-9, ]+@@.*\n/m).slice(1);
    if(!chunks.length)throw Error("Missing hunks "+file);
    for(const chunk of chunks) {
      const rows=chunk.split("\n").filter(x=>x&&" +-".includes(x[0]));
      const before=rows.filter(x=>x[0]!=="+").map(x=>x.slice(1)+"\n").join("");
      const after=rows.filter(x=>x[0]!=="-").map(x=>x.slice(1)+"\n").join("");
      if(before?src.split(before).length!==2:!!src)throw Error("Source drift "+file);
      src=before?src.replace(before,()=>after):after;
    }
    return src;
  }
  const output={};
  for(const file of files) {
    let src=pins[file]?read(file):"";
    if(file.startsWith("src/world/")||file.endsWith("/m02-forge-co-install-recovery.local.ts"))
      for(const k of history)src=apply(src,read(k),file);
    if(file.startsWith("studio/forge/p0-playable-"))
      for(const k of adapters)src=apply(src,read(k),file);
    output[file]=apply(src,delta,file);
    if(!output[file])throw Error("Missing "+file);
  }
  return output;
};
const text=p=>readFileSync(p,"utf8").replace(/\r\n/g,"\n");
const sha=x=>createHash("sha1").update("blob "+Buffer.byteLength(x)+"\0").update(x).digest("hex");
const inputs=new Map();
for(const [file,pin] of Object.entries(pins)){
  const src=text(resolve(repo,file));
  if(sha(src)!==pin)throw Error("Base blob mismatch at "+file);
  inputs.set(file,src);
}
const files=assemble(k=>inputs.get(k),text(resolve(here,"owner.patch")));
const expected=JSON.parse(text(resolve(here,"owner.json"))).sources;
for(const [k,value] of Object.entries(expected)){
  if(createHash("sha256").update(files[k]).digest("hex")!==value)throw Error("Module hash mismatch "+k);
}
if(process.argv.length!==3)throw Error("Pass one new working directory");
const dest=resolve(process.argv[2]);
mkdirSync(dest); // refuses existing destinations, including the original workspace
function save(rel,src){
  const k=resolve(dest,rel);
  mkdirSync(dirname(k),{recursive:true});
  writeFileSync(k,src,{flag:"wx"});
}
for(const [file,src] of Object.entries(files))save("host/"+file,src);
save("host/tests/p0-53-owner.mjs",text(resolve(here,"p0-53-owner.mjs")));
save("evidence/typecheck.mjs",text(resolve(here,"typecheck.mjs")));
console.log(JSON.stringify({verifiedInputs:inputs.size,modules:Object.keys(files).length,executionHashes:Object.keys(expected).length}));
