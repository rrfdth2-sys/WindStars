// Tests the actual frozen V1 reader with actual committed V1 packs.
// No fake V2-to-V1 reinterpretation, no site or app installation.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { inspect, registry, acceptsBase, CORE, CONTENT_ABI, API, BASE } from "../../src/core/protocol.ts";
const src = new URL("../../updates/",import.meta.url);
const names = [
  "windstars.aurora-garden-0.3.4",
  "windstars.cloud-harbor-0.3.1",
  "windstars.cloud-harbor-0.3.2",
  "windstars.cloudridge-inn-0.3.1",
  "windstars.moon-spire-0.3.1",
];
const raw = await Promise.all(names.map(n=>readFile(new URL(n+".wind.json",src),"utf8")));
const legacy = await Promise.all(raw.map(inspect));
const catalog = JSON.parse(await readFile(new URL("index.json",src),"utf8")).catalog;
assert.equal(catalog.protocolVersion, 1);
assert.deepEqual([CORE, CONTENT_ABI, API, BASE],["0.4.0","0.3.5",1,"windstars.base"]);
for (const [i, f] of legacy.entries()){
  const row = catalog.releases.find(a=>a.url===names[i]+".wind.json");
  assert(row, "exact catalog row missing");
  assert.deepEqual([f.hash,f.size],[row.sha256,row.bytes]);
  assert(acceptsBase(f.manifest) && acceptsBase(row));
}
assert.equal(registry(legacy.filter((_,i)=>i!==2)).length,4);
assert.equal(registry(legacy.filter((_,i)=>i!==1)).length,4);
for(const change of [
  m => m.protocolVersion=2,
  m => m.requiresCore="0.4.0",
  m => m.requires.find(d=>d.packId===BASE).versionRange="0.4.0",
  m => m.newCapability="zone-stream-r1",
]){
  const p=JSON.parse(raw[0]);
  change(p["manifest.json"]);
  await assert.rejects(inspect(JSON.stringify(p)));
}
await assert.rejects(inspect(JSON.stringify({kind:"windstars.world-v2.catalog",protocolVersion:2})));
console.log("PASS frozen parser: five exact V1 pack SHA/size pairs, both sets of historical package versions, strict sole ABI 0.3.5");
console.log("PASS V1 refuses V2 and unknown capabilities; no runtime loading or Android v2 install performed");
