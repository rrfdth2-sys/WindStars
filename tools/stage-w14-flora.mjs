// Reproducible W14 isolated test build input. Use only with the verified
// private exact R2 archive and a disposable production clone. Never copy
// the generated module back to a source checkout or to public/.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
const [source,out] = process.argv.slice(2).map(x=>resolve(x));
assert.equal(process.argv.length,4);
assert(out.includes("/.studio-build/") && !/\/\.git(\/|$)/.test(out));
assert.equal(realpathSync(out),out);
const file=join(out,"src/water/presentation-flora-input.ts");
assert(lstatSync(file).isFile()&&realpathSync(file)===file&&statSync(file).nlink===1);
const original=readFileSync(file,"utf8");
assert(original.includes("return null;")&&original.includes("Sealed private test builds"));
const assets=[
 ["glb","assets/meshes/SM_Flora_ShortGrass_LOD1.glb","e34d6b3bdd3c0a4683a5a0e7d56d06d3d6ef6c86f08ce0a478b241198ac8ca11",4080],
 ["albedo","assets/textures/T_AquaticFlora_Atlas_Albedo.png","9e1965b30e675545cc971a85920c934a2d1286363bccee6e16e74a9a78f832b6",8192],
];
const blobs={};
for(const [name,path,expected,maxBytes] of assets){
 const p=join(source,path);
 assert(lstatSync(p).isFile()&&realpathSync(p)===p);
 const b=readFileSync(p);
 assert.equal(createHash("sha256").update(b).digest("hex"),expected);
 assert(b.length<=maxBytes);
 blobs[name]=b.toString("base64");
}
writeFileSync(file,original.replace("return null;",
  'return import.meta.env.VITE_WS_PRIVATE_AQUATIC==="moon-lake" ? '+JSON.stringify(blobs)+" : null;"),{mode:0o600});
console.log(JSON.stringify({type:"PRIVATE_R2_SINGLE_LOD1_INPUT",admission:"HOLD",
 assets:assets.map(([name,path,sha256])=>({name,path,sha256}))}));
