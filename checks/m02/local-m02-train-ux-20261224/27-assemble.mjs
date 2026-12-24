// Run from the M02 private Windows workspace. Only a fresh sibling copy may be created.
// Inputs: pinned 8528b7a core + adjacent M03 patch + GitHub M04 source subset (see 27-map.md).
import fs from "node:fs";import {spawnSync} from "node:child_process";import {resolve,dirname,join,relative} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",core="Unified-Core-7ee4e10-M02",root="evidence/map-p014/",next="Unified-Map-7ee4e10-M02",m3="../M03-Exploration-Art/checks/m03-preview-content/runtime.patch",dep=root+"abd/";
const write=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:"wx"})},out=(p,b)=>write(p,JSON.stringify(b,null,2)+"\n");

const base="8528b7a89cd5fca35e9eb45ced9a402fa0f15d5f",s3="8fc40fa6e84131661f7182e5595266795b9b0295",s4="68fba3883efae8b87afbae7d980cad8742a45209";
const pkg=process.argv[2]||dep,patch=resolve(process.argv[3]||m3);
const meta=join(pkg,"checks/m04-ab/manifest.json"),manifest=json(meta),paths=["src/cartography/m04-a-surface.ts","checks/m04-a/receipts/pair/habitat.plan.json","src/cartography/m04b-lamina.local.ts","studio/forge/m04b-relief.ts","studio/examples/m04b-lamina.json","src/preview/m04-d/art.ts","src/preview/m04-d/ground.ts","src/preview/m04-d/index.ts","src/preview/m04-d/plan.ts","src/preview/m04-d/ridge-cloth.ts","src/preview/m04-d/ridge-dye.generated.json","src/preview/m04-d/ridge-tour.ts","src/preview/m04-d/ridge.ts","src/preview/m04-d/session.ts","src/preview/m04-d/swallow-pass.generated.json","src/preview/m04-d/visual.ts"];
const prior=json(d+"25-build.json"),inv=json("evidence/core-p014/final-files.json");
const inventory=m=>sha(JSON.stringify(Object.entries(m).sort(([a],[b])=>a<b?-1:a>b?1:0)));
assert.equal(inventory(inv),prior.inputTreeSHA256);
assert.equal(prior.p0,"7ee4e106d897eaca7d7da8b48dea2b1641c50a6f");
assert.equal(prior.inventory.sha256,"94f965e644df8a116e9f28feefaeea9dd4c37aa3339cd57844877f2ce94f6280");
assert.equal(hash(meta),"4787a0452ca34878cb894978ab37443089438e40b421ca2d730844e4492c8470");
assert.equal(hash(patch),"4269f316df47cae39142f50f7bb36a235daff9e5c05d17891782ca43b132e79b");
assert.equal(blob(read(patch)),"71dea4049bb7d70fd06a87af5b9ae6b2c325df41");
for(const [p,h] of Object.entries(inv))assert.equal(hash(join(core,p)),h,p);
for(const [p,h] of Object.entries(prior.originalInputs))assert.equal(hash("../../"+p),h,p);
for(const [p,h] of Object.entries(manifest.inputs))assert.equal(hash("../../inputs/"+(p.endsWith("/liora.glb")?"liora.glb":p)),h,p);
assert.equal(hash(core+"/evidence/web-core/scenery.glb"),manifest.scenerySHA256);
const changed=Object.keys(manifest.host).filter(p=>inv[p]!==manifest.host[p]);
const reasons={"src/physics.ts":"P0 stream query refresh proof","src/land.ts":"P0 sampler pages and solid-floor registration",
 "src/main.ts":"P0-14 render path, M02 rider hooks, C03 control ownership","tools/m02-world-preview.mjs":"private R20 builder and P0 cache",
 "src/cartography/m02-dual-entry.ts":"M02 rider and carrier rules","src/cartography/m02-world-ride.ts":"M02 speed, boarding and camera",
 "src/cartography/m02-shaft-entry.ts":"M02 and P0 unified yard"};
assert.deepEqual(changed.sort(),Object.keys(reasons).sort());
for(const p of paths){assert.equal(hash(join(pkg,p)),manifest.modules[p],p);assert(!inv[p],p)}
const index=paths.find(p=>p.endsWith("habitat.plan.json"));
assert.equal(sha(JSON.stringify(json(join(pkg,index)))),manifest.planSHA256);
assert.equal(sha(JSON.stringify(manifest.sites)),manifest.sitesSHA256);
const three=[...str(patch).matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(m=>m[1]);
assert.equal(three.length,12);assert(three.every(p=>!p.includes("..")&&/^(?:src\/|studio\/forge\/|vite\.config\.ts$)/.test(p)));
assert.deepEqual(three.filter(p=>inv[p]).sort(),["src/cartography/miner-lanterns.ts","src/main.ts","studio/forge/settlement-trial.ts","vite.config.ts"]);
assert(!fs.existsSync(next),"Fresh sibling copy required");
for(const p of Object.keys(inv))write(join(next,p),read(join(core,p)));
const git=(cwd,args,status=0)=>{const r=spawnSync("git",["-c","core.autocrlf=false",...args],{cwd,encoding:"utf8",windowsHide:true});assert.equal(r.status,status,r.stderr);return r.stdout};
const apply=(cwd,file,reverse=false)=>{const a=["apply","--whitespace=error-all",...(reverse?["--reverse"]:[])];git(cwd,[...a,"--check",file]);git(cwd,[...a,file])};
apply(next,patch);
for(const p of paths)write(join(next,p),read(join(pkg,p)));
// Recompute B with the original studio compiler in this host, before it can be linked.
const {createServer}=await import("vite");
const server=await createServer({configFile:false,define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"},root:resolve(next),cacheDir:resolve(root,".forge-cache"),logLevel:"error",appType:"custom",
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
let sites;
try{
 const {compileRelief}=await server.ssrLoadModule("/studio/forge/m04b-relief.ts");
 sites=compileRelief(json(next+"/studio/examples/m04b-lamina.json"),json("../../inputs/field-habitat-v1/districts.json")).sites;
 assert.equal(sha(JSON.stringify(sites)),manifest.sitesSHA256);// Compare the serialized runtime input (JSON canonically emits -0 as 0).
 assert.deepEqual(JSON.parse(JSON.stringify(sites)),manifest.sites);
}finally{await server.close()}
const siteFile="src/preview/m04b-sites.local.json";
out(join(next,siteFile),sites);
const work=fs.mkdtempSync(resolve(root,"hooks-"));
let delta="";
function edit(p,fn){
 const old=str(join(next,p)),text=fn(old);assert.notEqual(text,old);
 write(join(work,"a",p),old);write(join(work,"b",p),text);
 const part=git(work,["diff","--no-index","--no-prefix","--","a/"+p,"b/"+p],1);
 assert(part.startsWith("diff --git a/"+p+" b/"+p));delta+=part;
}
function once(code,marker,after){assert.equal(code.split(marker).length,2,"Hook drift "+marker);return code.replace(marker,()=>marker+"\n"+after)}
edit("vite.config.ts",code=>once(code,'  define: { __WS_PRIVATE_CREEK__: "false", __WS_PRIVATE_FACADES__: "false",',"    // The R20 private unified Web preview is the only eligible host. Default off.\n    \"import.meta.env.VITE_WS_PRIVATE_M04_MAP\": JSON.stringify(\n      process.env.WS_M02_UNIFIED===\"1\" && process.env.WS_RECOVERY_SEALED_FORGE===\"1\" &&\n      process.env.WS_M02_YARD_SAFE_RELOAD_OPTIN===\"1\" && process.env.WS_PRIVATE_R20_CABIN_VIEW===\"1\" &&\n      !process.env.WS_ANDROID_RAIL_PREVIEW && !process.env.WS_M03_RIVER_LOOKOUT_RECEIPT &&\n      [\"ab\",\"abd\"].includes(process.env.VITE_WS_PRIVATE_M04_MAP ?? \"\")\n        ? process.env.VITE_WS_PRIVATE_M04_MAP : \"off\"),"));
edit("src/main.ts",code=>{
 assert(!/mountRidge\(|mountHabitat\(|mountRelief\(/.test(code));
 code=once(code,"  const rockQuality=paintWorld(scene, assets.paint, assets.scenery.scene, quality);","  const mapMode = import.meta.env.VITE_WS_PRIVATE_M04_MAP;\n  const meadow04 = (mapMode === \"ab\" || mapMode === \"abd\") && __WS_PRIVATE_CREEK__ &&\n    import.meta.env.VITE_WS_M02_UNIFIED === \"1\" && !import.meta.env.VITE_WS_ANDROID_RAIL_PREVIEW\n    ? await (async () => {\n        const { mountHabitat } = await import(\"./cartography/m04-a-surface\");\n        const { mountRelief } = await import(\"./cartography/m04b-lamina.local\");\n        const plan = (await import(\"../checks/m04-a/receipts/pair/habitat.plan.json\")).default;\n        const sites = (await import(\"./preview/m04b-sites.local.json\")).default;\n        const surface = mountHabitat(scene, assets.scenery.scene, plan as Parameters<typeof mountHabitat>[2]);\n        mountRelief(scene, sites as Parameters<typeof mountRelief>[1]);\n        return surface;\n      })()\n    : undefined;");
 code=once(code,"  const route = pilgrimage(world, book.data, p);","  // Both routes share this single observer. It has no vehicle or player setters.\n  const m04d = mapMode === \"abd\" && meadow04\n    ? (await import(\"./preview/m04-d/ridge\")).mountRidge({\n        scene, collection: assets.scenery.scene, height, world, toast,\n        clearance: (o,d,l) => lod.clearance(o,d,phys.ray(o,d,l))\n      }, {visual:true, discovery:true}, canvas.dataset)\n    : undefined;");
 code=once(code,"    world.tick(p);","    m04d?.step(p, !transported && !rail?.busy() && phys.grounded && !game.air &&\n      !game.climb && !game.glide && !game.fly && !game.swim);");
 code=once(code,"    lod(camera, quality, underground);","    meadow04?.update(camera, quality, underground);\n    m04d?.draw(camera, quality, underground, !paused && !lens && !rail?.busy(), dt);");
 for(const k of ["mountRidge(","mountRelief(","mountHabitat(","m04d?.step(","m04d?.draw(","creekwindFork?.(","mirrorNorthArc?.(","jadeLink(p,","if (transported && !rail?.busy()) pad.clear();"])assert.equal(code.split(k).length,2,k);
 return code;
});
const hp=resolve(work,"27-hooks.patch");write(hp,delta);apply(next,hp);
const touched=[...new Set([...three,...paths,siteFile])];assert.equal(touched.length,29);
const final={...inv},files={};
const scratch=join(work,"undo");
for(const p of touched){final[p]=hash(join(next,p));files[p]={before:inv[p]||null,after:final[p]};write(join(scratch,p),read(join(next,p)))}
apply(scratch,hp,true);apply(scratch,patch,true);
for(const p of three)assert.equal(fs.existsSync(join(scratch,p))?hash(join(scratch,p)):null,inv[p]||null,p);
for(const p of Object.keys(final))assert.equal(hash(join(next,p)),final[p],p);
const proof={status:"PASS",base,p0:prior.p0,input:inventory(inv),sourceCount:Object.keys(final).length,output:inventory(final),
 m03c:{commit:s3,patch:hash(patch),files:three},m04abd:{commit:s4,manifest:hash(meta),files:paths,plan:manifest.planSHA256,
 recomputed:manifest.sitesSHA256,hostMatches:Object.keys(manifest.host).length-changed.length,drift:reasons,
 config:{original:manifest.config.r8,retained:inv["vite.m02-world.config.ts"]},entry:"one mountRidge, one step and one draw"},
 hooks:sha(delta),files,rollback:"reverse both patches restored 12/12 M03+C source states; discard isolated overlay for 17 additions",
 newTrackM:0,p0Fine:false,edge:"NOT RUN",android:"NOT RUN"};
if(fs.existsSync(d+"27-hooks.patch"))assert.equal(hash(d+"27-hooks.patch"),proof.hooks);else write(d+"27-hooks.patch",delta);
if(fs.existsSync(d+"27-map.json"))assert.deepEqual(json(d+"27-map.json"),proof);else out(d+"27-map.json",proof);
out(join(next,"evidence/map-files.json"),final);
console.log({status:proof.status,sourceCount:proof.sourceCount,output:proof.output,hooks:proof.hooks,rollback:proof.rollback});
