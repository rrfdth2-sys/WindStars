import assert from "node:assert/strict";
import {createServer} from "vite";
const server=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {classifyS43AutomaticMarker:classify,s43GuardM,s43RequestWindowM,makeS43ScopedRoute}=await server.ssrLoadModule("/src/cartography/m02-s43-scoped-route.ts");
 const {createRailCart}=await server.ssrLoadModule("/src/cartography/rail-cart.ts");
 const {createHoldDriver}=await server.ssrLoadModule("/src/cartography/rail-hold.ts");
 assert.equal(s43GuardM,1.7);assert.equal(s43RequestWindowM,1);
 const joinM=203.5077016863459, lead=joinM-s43GuardM, initial=200.64457894218918;
 const native=(s,v=0,brakeHeld=true)=>({tick:11775,vehicleId:"same-cart",cartM:s,speedMps:v,brakeHeld,occupied:false,seated:"main",locked:"main",moving:false,railProved:true});
 const read=(s=initial,v=0,brakeHeld=true)=>({joinM,vehicle:"same-cart",s,v,dry:true,blocker:"s43.stop-select",selected:"main",pending:null,authorized:true,observation:native(s,v,brakeHeld)});
 const forward=(a,b)=>b<=lead&&Math.abs(b-a-.30)<1e-9;
 assert.equal(classify(read(),forward),"creep");assert.equal(classify(read(lead-1),forward),"request");assert.equal(classify(read(lead-.01),forward),"request");
 assert.equal(classify(read(lead-1,.1,false),forward),"hold");assert.equal(classify(read(lead-1,0,false),forward),"hold");
 assert.equal(classify(read(lead+1e-6),forward),"hold");assert.equal(classify(read(lead-1.251),forward),"hold");
 assert.equal(classify(read(),()=>false),"hold");
 for(const p of [{occupied:true},{moving:true},{railProved:false},{locked:"west"},{vehicleId:"new-cart"},{cartM:initial+.001},{tick:0}]){
   const z=read();assert.equal(classify({...z,observation:{...z.observation,...p}},forward),"hold");
 }
 for(const p of [{dry:false},{blocker:"foreign-body"},{blocker:null},{pending:"west"},{authorized:false}]){
  assert.equal(classify({...read(),...p},forward),"hold");
 }
 const lane=(len,offset=0)=>({branch:"main",edges:[],lengthM:len,berthM:len,at:s=>({position:[offset+s,0,0],tangent:[1,0,0],bankRad:0,edgeId:"fixture"})});
 const stock=lane(220),west=lane(15,joinM),line={homeM:5.03,routes:{main:stock,siding:stock},switchM:220};
 const probe=(a,b)=>b>=lead?{freeM:Math.max(0,lead-a),blockerId:"s43.stop-select"}:{freeM:b-a,blockerId:null};
 const cart=createRailCart(line,probe,{fixedLane:"main",startM:initial,speedLimitMps:1.15,endContinuous:true});
 cart.step(1/60);assert.equal(cart.view().blockedBy,"s43.stop-select");
 let throwCount=0;const scope=makeS43ScopedRoute({vehicleId:"same-cart",stock,west,joinM,testEndM:218,carrierEndM:5,observer:()=>{const v=cart.view();return {...native(v.s,v.v,v.arm==="brake"),tick:11775+v.tick};},nativeThrow:()=>{throwCount++;return true},stockProbe:probe,westProbe:probe});
 assert.equal(scope.command("west"),false);
 const status=v=>classify(read(v.s,v.v,v.arm==="brake"),forward);
 const driver=createHoldDriver(cart,undefined,v=>status(v)==="creep");
 for(let i=0;i<480;i++){
  const v=cart.view(),q=status(v);
  driver.apply(q==="creep"?1:0,1/60);cart.step(1/60);assert(cart.view().s<=lead);
  if(q==="request"){
   assert.equal(v.v,0);assert(v.s>initial);assert(scope.command("west"));assert(!scope.command("west"));break;
  }
 }
 assert.equal(throwCount,1);
 console.log("real production cart/selector modules: exact stopped position creeps under old probe, one in-window request; refusal matrix passed");
}finally{await server.close();}
