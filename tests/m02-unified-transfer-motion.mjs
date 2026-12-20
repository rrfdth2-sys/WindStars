import assert from "node:assert/strict";
import {createServer} from "vite";
const v=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts");
 const {createRailCart,railCartPreset}=await v.ssrLoadModule("/src/cartography/rail-cart.ts");
 const {SURFACE_PASSENGER_PROFILE}=await v.ssrLoadModule("/src/cartography/m02-vehicle-profile.ts");
 const r=compileFixedRailLane("main",[{id:"profile",points:[[0,0,0],[20,0,0],[40,0,0],[60,0,0]]}],.15,5,5);
 const line={schema:"windstars.rail.gameplay.v1",id:"transfer-profile-test",gaugeM:1.06,maxGrade:.15,routes:{main:r,siding:r},homeM:2,switchM:r.lengthM};
 const free=(a,b)=>({freeM:Math.abs(b-a),blockerId:null});
 function drive(options){
  const c=createRailCart(line,free,{fixedLane:"main",...options});
  assert(c.input("power"));const samples=[];
  for(let i=0;i<240;i++){c.step(1/60);samples.push(c.view().v);}
  return samples;
 }
 assert.deepEqual(drive({}),drive({motion:railCartPreset}),"default running semantics unchanged");
 const motion=SURFACE_PASSENGER_PROFILE.motion;
 assert.notEqual(motion.tractionMps2,railCartPreset.tractionMps2);
 const profile=drive({motion,speedLimitMps:2.2});
 assert.notDeepEqual(profile,drive({speedLimitMps:2.2}),"distinct motion must not be silently ignored");
 const limited=drive({motion,speedLimitMps:2.2,requestedSpeedMps:()=>.55});
 assert(Math.max(...limited)<=.57&&Math.max(...limited)>.45, String(Math.max(...limited)));
 assert.deepEqual(profile,drive({motion,speedLimitMps:2.2,requestedSpeedMps:()=>9}));
 console.log(JSON.stringify({status:"PASS_MOTION_AND_EXISTING_RIDER_CAP",model:motion.id,defaultCurveUnchanged:true,upperClamp:Math.max(...profile),reduced:Math.max(...limited)}));
}finally{await v.close();}
