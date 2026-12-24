// Run only in a separate copy of the private R8 source tree, with the public additions overlaid.
import {readFileSync as read,writeFileSync as write,existsSync,realpathSync} from "node:fs";
import {resolve} from "node:path";
import assert from "node:assert/strict";
import {hash} from "./pins.mjs";
const exact=(name,sha)=>{
  assert.equal(realpathSync(name),resolve(name),"No symlink for host source");
  const src=read(name,"utf8");
  assert.equal(hash(src),sha,"Host version mismatch "+name);
  return src;
};
const replace=(src,needle,value)=>{
  assert.equal(src.split(needle).length,2,"Missing or duplicated hook");
  return src.replace(needle,()=>value);
};
for(const p of ["tools/m04-a/overlay.mjs","src/cartography/m04-a-surface.ts","studio/forge/m04-a-habitat.ts"])
  assert(existsSync(p),"Overlay missing "+p);
assert.deepEqual(process.argv.slice(2),["--private-r8-copy"]);
exact("src/main.ts","173f581c41e59ff63540a9fa376f3b7df232fb09056382a9ff31cb9a9f8fc835");
exact("tools/m02-unified-web.mjs","73cb972374e3e6c4723e0b67a20b388521fe943034266b12fa8a59be3aad93ed");
exact("tools/m02-world-preview.mjs","8dcb418869e610a989c86a08ccc451e7da65d45bd41b0020d6f77c7612f8b695");
const vite="vite.m02-world.config.ts";
const body=exact(vite,"a8abf1633a409e73ad59be55409c12276b036e09526fd39287a317aed1548a84");
const next='import {habitatPlugin} from "./tools/m04-a/overlay.mjs";\n'+
  replace(body,"  plugins:[{","  plugins:[...habitatPlugin(process.env),{");
write(vite,next);
console.log("Private R8 copy ready. Default OFF.",hash(next));
