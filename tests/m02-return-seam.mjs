import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {join,dirname} from "node:path";
import {createServer} from "vite";
const rapier=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const vite=await createServer({configFile:false,resolve:{alias:{"@dimforge/rapier3d-compat":rapier}},server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {compileReturnFit,auditReturnRunningHeads,guardReturnProbe}=await vite.ssrLoadModule("/src/cartography/m02-return-seam.ts");
 const R=(await vite.ssrLoadModule(rapier)).default;await R.init();
 const world=new R.World({x:0,y:-9.81,z:0}),other=new R.World({x:0,y:-9.81,z:0});
 const piece=(id,start)=>({id,mode:"ISOLATED_CONSTRUCTION",revision:1,geometrySha256:"a".repeat(64),gaugeM:1.06,ends:{start:id+".in",end:id+".out"},
  limits:{grade:.16,radiusM:6,bankDeg:0},edges:[{id:id+".001",points:[0,1,2,3].map(i=>[start+i,0,0])}]});
 const a=piece("bench.a",0),b=piece("bench.b",3),pins=[{id:a.ends.end,revision:1,geometrySha256:a.geometrySha256},{id:b.ends.start,revision:1,geometrySha256:b.geometrySha256}];
 const fit=compileReturnFit(a,b,pins);assert.equal(fit.gapM,0);assert.equal(fit.tangentDot,1);
 assert.throws(()=>compileReturnFit(a,piece("bench.b",3.002),pins),/pose mismatch/);
 assert.throws(()=>compileReturnFit(a,b,[pins[0],{...pins[1],revision:2}]),/pin/);
 assert.throws(()=>compileReturnFit(a,{...b,gaugeM:.75},pins),/bounds/);
 const rail=(w,x,z,width=.055)=>w.createCollider(R.ColliderDesc.cuboid(1.5,.046,width/2).setTranslation(x,.16,z));
 const before=[rail(world,1.5,-.53),rail(world,1.5,.53)],after=[rail(world,4.5,-.53),rail(world,4.5,.53)];
 world.updateSceneQueries();
 const ok=auditReturnRunningHeads(world,fit,{before,after});assert(ok.proved,JSON.stringify(ok));assert.equal(ok.checks,16);
 assert.equal(auditReturnRunningHeads(world,fit,{before,after:[]}).reason,"MISSING_STEEL");
 assert.equal(auditReturnRunningHeads(world,fit,{before,after:[before[0],after[1]]}).reason,"STALE_OR_FOREIGN_STEEL");
 assert.equal(auditReturnRunningHeads(world,fit,{before,after:[rail(other,4.5,-.53),after[1]]}).reason,"STALE_OR_FOREIGN_STEEL");
 const broad=rail(world,4.5,-.53,.42);
 world.updateSceneQueries();
 assert.equal(auditReturnRunningHeads(world,fit,{before,after:[broad,after[1]]}).reason,"FLANGE_FILL");
 after[1].setEnabled(false);assert.equal(auditReturnRunningHeads(world,fit,{before,after}).reason,"STALE_OR_FOREIGN_STEEL");
 const empty=rail(world,12,.53);world.updateSceneQueries();
 assert.equal(auditReturnRunningHeads(world,fit,{before,after:[after[0],empty]}).reason,"SUPPORT_GAP");
 let tick=9,read=null;
 const cart="cart.candidate",allow=guardReturnProbe({boundaryM:3,vehicleId:cart,tick:()=>tick,read:()=>read,
   forward:(a,b)=>({freeM:Math.abs(b-a),blockerId:null})});
 const fresh={tick,vehicleId:cart,receiverInstalled:true,headsProved:true,clearanceProved:true,lockProved:true,direction:1,occupiedBy:null};
 assert.equal(allow(0,.9,"main").blockerId,null);
 assert(allow(0,2,"main").blockerId);assert(Math.abs(allow(0,2,"main").freeM-1.3)<1e-8);
 assert.equal(allow(2,2.5,"main").freeM,0);
 read=fresh;assert.equal(allow(1,4,"main").blockerId,null);
 for(const invalid of [{tick:8},{direction:-1},{occupiedBy:"cart.foreign"},{lockProved:false},{receiverInstalled:false},{clearanceProved:false},{headsProved:false}]){
  read={...fresh,...invalid};assert(allow(1,4,"main").blockerId);
 }
 read={...fresh,direction:-1};assert.equal(allow(5,2,"main").blockerId,null);
 tick=10;assert(allow(5,2,"main").blockerId);
 world.free();other.free();
 console.log("PASS 16 true Rapier running-head reads, physical flange-fill/foreign/missing/disabled/short-stock rejections and fail-closed typed admission; isolated lab only.");
}finally{await vite.close();}
