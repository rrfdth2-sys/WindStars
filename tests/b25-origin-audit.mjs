/**
 * Read the checked-in F private-set contract rather than creating another
 * importer. Raw sources and candidate files never go in this repository.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { lstatSync, realpathSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const h=b=>createHash("sha256").update(b).digest("hex");
const checked=(f,sha)=>{
  assert.equal(realpathSync(f),f);
  assert(lstatSync(f).isFile());
  const raw=readFileSync(f);
  assert.equal(h(raw),sha,"input differs from reviewed source");
  return raw;
};
const required=k=>{assert(process.env[k],k+" is required");return resolve(process.env[k]);};
const base=required("WS_V01_F");
const proofB=required("WS_B_PROOF"),proofG=required("WS_G_PROOF");
const sources=[required("WS_B_ARCHIVE"),required("WS_G_ARCHIVE")];
const compiler=join(base,"tools/creekwind-private.mjs");
// Pin reviewed bytes before any import. An upstream change requires review.
const helperSha256="38e67e767e04c77c41422ff8e3f32e87acb7a0db7ff8a1168c406320f1b908d1";
checked(compiler,helperSha256);
const {loadSet,contract}=await import(pathToFileURL(compiler));
const previous=process.cwd();
let scope;
try {process.chdir(base);scope=loadSet(proofB,proofG);}finally{process.chdir(previous);}
const {b,g,blobs}=scope;
const declarations=[b.licensePath,g.noticePath].map((name,i)=>{
  const upstream=i===0?contract.b:contract.g;
  assert.equal(name,"windstars_v01"+(i===0?"b":"g")+"/LICENSE_AND_PROVENANCE.md");
  const f=sources[i];
  checked(f,upstream.archive);
  const list=execFileSync("unzip",["-Z1",f],{encoding:"utf8"}).split("\n");
  assert.equal(list.filter(x=>x===name).length,1);
  const notice=execFileSync("unzip",["-p",f,name]);
  assert.equal(h(notice),upstream.license);
  assert.match(notice.toString("utf8"),/CC0-1\.0/);
  return {archive:upstream.archive,notice:name,licenseSha256:h(notice),provenanceSha256:upstream.provenance,
    declaration:"CC0-1.0 / WindStars internal",admission:i===0?b.admission:g.status};
});
const rows=Array.from(blobs,([path,bytes])=>[path,h(bytes),bytes.length]).sort(([a],[b])=>a<b?-1:a>b?1:0);
const result={
  schema:"windstars.b25.private-sources.1",helperSha256,declarations,
  inspectScope:contract.scope,manifest:contract.manifest,
  assetsSha256:h(JSON.stringify(rows)),files:rows.length,bytes:rows.reduce((n,r)=>n+r[2],0),
  approval:contract.admission,gReleaseAllowed:g.releaseAllowed,
  originalNoticesVerified:true,
  limits:"Only local unsigned tests. License evidence is not production admission, signing authority or permission to publish private files."
};
assert.equal(result.files,contract.count); assert.equal(result.bytes,contract.bytes);
console.log(JSON.stringify(result,null,2));
