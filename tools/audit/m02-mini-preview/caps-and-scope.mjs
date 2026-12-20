import assert from "node:assert/strict";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {readFileSync} from "node:fs";
import {Scene} from "three";
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,mode:"production",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 plugins:[{name:"native-proof-only",transform(code,id){if(id.endsWith("/m02-android-preview-sealed-caps.local.ts")||id.endsWith("/m02-android-preview-scope.ts"))return code.replaceAll("import.meta.env.VITE_WS_RECOVERY_SEALED_FORGE",'"1"').replaceAll("import.meta.env.VITE_WS_M02_UNIFIED",'"1"').replaceAll("import.meta.env.VITE_WS_ANDROID_RAIL_PREVIEW",'"shaft"');}}],
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await v.ssrLoadModule(es)).default;await R.init();
 const w=new R.World({x:0,y:-9.81,z:0}),scene=new Scene(),canvas={dataset:{m02Unified:JSON.stringify({owners:[1,2,3]})}};
 const {mountRecoveredSealedForge}=await v.ssrLoadModule("/src/cartography/m02-android-preview-sealed-caps.local.ts");
 mountRecoveredSealedForge({scene,phys:{world:w},canvas});
 const old=JSON.parse(readFileSync("../ws-preview-envelope-audit/swing-proof/shaft-post-install.json")).forge.filter(x=>x.at(-1)).map(x=>x.slice(1,-1));
 const out=[];w.forEachCollider(c=>{const p=c.translation(),r=c.rotation(),h=c.halfExtents();out.push([p.x,p.y,p.z,r.x,r.y,r.z,r.w,h.x,h.y,h.z,c.isEnabled(),c.isSensor()]);});
 assert.deepStrictEqual(out,old);
 const mesh=scene.children[0].children[0];assert.equal(mesh.count,2);
 assert.equal(JSON.parse(canvas.dataset.m02RecoveredForge).routable,false);
 const {previewContains}=await v.ssrLoadModule("/src/cartography/m02-android-preview-scope.ts");
 const stops=f=>JSON.parse(readFileSync(f)).construction.stops;
 const q=[...stops("studio/examples/m02/tide-ledge.route.json").slice(1),
  ...stops("studio/examples/m02/silver-ridge.route.json")];
 const by=q.map((x)=>[x.id,previewContains({x:x.platform.center[0],y:x.platform.center[1]+.058,z:x.platform.center[2]})]);
 assert.deepEqual(by,[["m02.tide-ledge.b",true],["m02.silver-ridge.a",true],["m02.silver-ridge.b",false]]);
 const built=readFileSync("private/shaft-final.receipt.json","utf8");
 assert(JSON.parse(built).result.files===91);
 console.log(JSON.stringify({status:"PASS",fullPrecisionNativeCapMatches:2,worldParts:out.length,visualCaps:mesh.count,routable:false,sourceStationPointNegative:by,sourceBoundsOnly:true}));
 w.free();
}finally{await v.close();}
