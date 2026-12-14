/**
 * Install-identity calibration against a pinned B24 reference. NOT an RC builder.
 * Only the verified B24 map + installed-version UI is eligible. No signer input.
 * The private fixture (including any APK) is removed on exit.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, mkdirSync, mkdtempSync,
  rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { readBadging, readSignedCert } from "../android/r01/policy.mjs";

const sdkOnly=process.argv.length===3 && process.argv[2]==="--sdk-only";
assert(sdkOnly || process.argv.length===2,"usage: node tests/b25-package-probe.mjs [--sdk-only]");
const source = "294264c3788ac6511e1318cb859633afb8957daf";
const app = "art.windstars.realm.release";
const refSha = "7450f311861139f418a50fd06a62f0dab7ad19bb8cda4a19b3cb13f4c8e68658";
const cert = "1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393";
const sha = b => createHash("sha256").update(b).digest("hex");
const digest = f => sha(readFileSync(f));
const run = (cmd, args, opts={}) => execFileSync(cmd, args, {encoding:"utf8", ...opts}).trim();
const env = key => { assert(process.env[key], key + " is required"); return resolve(process.env[key]); };
const jar = env("ANDROID_JAR"), ecj = env("ECJ_JAR"), sdk = env("BUILD_TOOLS_DIR");
const reference = env("WS_B24_SIGNED");
const tool = name => join(sdk,name);
const web = resolve(".studio-build/production-probe/web");
const identity = (archive, code) => {
  const info = run(tool("aapt2"), ["dump","badging",archive]);
  const decoded = readBadging(info);
  assert.deepEqual(decoded,{applicationId:app,versionCode:code,versionName:"0.4.0",minSdk:26,targetSdk:35,declaresNetwork:false});
  assert.match(info, /^launchable-activity: name='art\.windstars\.realm\.Game'/m);
  assert.equal(run(tool("aapt2"), ["dump","permissions",archive]), "package: " + app);
  run(tool("zipalign"), ["-c","-P","16","4",archive]);
  return { ...decoded, permissions:[], aligned16KiB:true,
    sha256:digest(archive), bytes:lstatSync(archive).size };
};
const tree = dir => {
  const files = {};
  for (const name of readdirSync(dir,{recursive:true}).sort()) {
    const path = join(dir,name);
    const st = lstatSync(path);
    if (st.isDirectory()) continue;
    assert(st.isFile() && !st.isSymbolicLink() && /^[\w.\-/]+$/.test(name), name);
    files[name] = digest(path);
  }
  return files;
};
const extract = (apk, dest) => {
  const list = run("unzip",["-Z1",apk]).split("\n");
  assert.equal(list.length,new Set(list).size);
  assert(list.every(s=>s && !s.startsWith("/") && !s.includes("\\") && !s.split("/").includes("..")));
  run("unzip",["-q",apk,"assets/*","-d",dest]);
  return join(dest,"assets");
};
const files=run("git",["ls-files","-z","--","android","src","tools/forge.mjs",
  "tools/e10b-build.mjs","tools/offline.mjs","public","studio","index.html","package.json",
  "package-lock.json","tsconfig.json","vite.config.ts","tests/prism-bay-bundle.mjs",
  "tests/prism-support-candidate.mjs"]).split("\0").filter(Boolean).sort();
const sourceClosure=sha(JSON.stringify(files.map(f=>[f,digest(f)])));
assert.equal(sourceClosure,"ea3afb5b242d787ff07460f7f4af3e663838a3b61ec9a65670e5da6154e67868","not the pinned label-only source");
assert.equal(digest(reference),refSha,"signed reference is not B24");
assert.equal(digest(jar),"4566663c3876e022b4fa4ced8c8697c4ab1688267f090114fd92d027b32e619b");
assert.equal(digest(ecj),"01f5a92ac19bb2b3bf85e295a68f2c73c264369109158b566ce9b490af982948");
const proof = run(tool("apksigner"),["verify","--verbose","--print-certs",reference]);
assert.equal(readSignedCert(proof,true),cert);
const old = {...identity(reference,24),v2:true,v3:true,singleCertificateSha256:cert};
const receipt = JSON.parse(readFileSync("checks/b24/unsigned-extracted-production.json"));
const districts = JSON.parse(readFileSync(".studio-build/production-probe/districts.json"));
assert.equal(sha(JSON.stringify(districts)),receipt.forgeDigest);
const revision=readFileSync(join(sdk,"source.properties"),"utf8").match(/^Pkg.Revision=(.*)$/m)?.[1];
assert.equal(revision,"35.0.0");
const output = resolve(".studio-build/b25-review");
mkdirSync(output,{recursive:true,mode:0o700});
const root = mkdtempSync(join(output,".calibration-"));
try {
  const baseAssets = extract(reference,join(root,"old"));
  const prior = tree(baseAssets), now = tree(web);
  assert.equal(prior["sw.js"],receipt.offlineSwSha256);
  assert.equal(Object.keys(prior).length,33);
  const unchanged = o => Object.entries(o).filter(([f])=>!/^((index\.html|sw\.js)|assets\/index-[\w-]+\.(js|css))$/.test(f));
  assert.equal(unchanged(prior).length,29);
  assert.deepEqual(unchanged(now),unchanged(prior),"unexpected payload change");
  const payloadDigest=sha(JSON.stringify(now));
  assert.equal(payloadDigest,"e70cdf1173578505063fe80eebc4b89fd914ca5781284556502d07954eb1d91e","expected label-only production asset tree");
  const classes = join(root,"classes");
  mkdirSync(classes);
  run("java",["-jar",ecj,"-8","-bootclasspath",jar,"-d",classes,"android/Game.java"]);
  const activity = join(classes,"art/windstars/realm");
  run(tool("d8"),["--lib",jar,"--min-api","26","--output",root,
    ...readdirSync(activity).filter(f=>f.endsWith(".class")).sort().map(f=>join(activity,f))]);
  const dex=readFileSync(join(root,"classes.dex"));
  for (const s of ["getLongVersionCode","getPackageInfo","__windstars_installed_build.json"]) assert(dex.includes(s),s);
  const res=join(root,"res.zip"), raw=join(root,"raw.apk"), probe=join(root,"identity-only-unsigned.apk");
  run(tool("aapt2"),["compile","--dir","android/res","-o",res]);
  const manifest=join(root,"AndroidManifest.xml");
  writeFileSync(manifest,readFileSync("android/AndroidManifest.xml","utf8")
    .replace('package="art.windstars.realm"','package="'+app+'"')
    .replace('android:name=".Game"','android:name="art.windstars.realm.Game"'),{flag:"wx"});
  run(tool("aapt2"),["link","-I",jar,"--manifest",manifest,"--replace-version",
    "--version-code","25","-A",web,"-o",raw,res]);
  const utc = {cwd:root,env:{...process.env,TZ:"UTC"}};
  run("touch",["-t","200901010000","classes.dex"],utc);
  run("zip",["-X","-q",raw,"classes.dex"],utc);
  run(tool("zipalign"),["-P","16","4",raw,probe]);
  const test = identity(probe,25);
  const unsigned = spawnSync(tool("apksigner"),["verify",probe],{encoding:"utf8"});
  assert.equal(unsigned.status,1);
  assert.match(unsigned.stderr+unsigned.stdout,/DOES NOT VERIFY/);
  const checkAssets = extract(probe,join(root,"new"));
  assert.deepEqual(tree(checkAssets),now,"compiled asset parity");
  const result = { schema:"windstars.b25.identity-probe.v1", source, sourceClosure, old,
    probe:{...test, signature:"UNSIGNED fixture only", payloadDigest, files:Object.keys(now).length,
      untouchedFiles:unchanged(now).length,extractedParity:true,forgeDigest:receipt.forgeDigest},
    sdk:{androidJar:digest(jar),ecj:digest(ecj),revision},
    village:"NOT RUN", rail:"NOT RUN", androidInstall:"NOT RUN", release:"HOLD" };
  writeFileSync(join(output,"identity.json"),JSON.stringify(result,null,2)+"\n");
  console.log(JSON.stringify(result));
  if (sdkOnly) {
    console.log("Replay NOT RUN by --sdk-only; previous replay receipts are not replaced.");
  } else {
    const {replay}=await import("./b25-production-replay.mjs");
    const trace=await replay(baseAssets,checkAssets,{versionCode:test.versionCode,versionName:test.versionName});
    writeFileSync(join(output,"replay.json"),JSON.stringify({ ...trace,source,payloadDigest,probeSha256:test.sha256 },null,2)+"\n");
    console.log(JSON.stringify(trace));
  }
} finally {
  rmSync(root,{recursive:true,force:true});
}
