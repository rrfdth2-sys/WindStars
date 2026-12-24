// From a clean P0-30 corrected diagnostic host or its P0-32 runtime overlay.
// No test hook changes native filters, poses, registration or caller arguments.
import fs from "node:fs";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const root=resolve("checks/p0/work/32-query"),s=resolve(root,"source");
const hash=x=>createHash("sha256").update(x).digest("hex"),get=k=>fs.readFileSync(resolve(s,k),"utf8");
const {inputs}=JSON.parse(fs.readFileSync(resolve(root,"before.json")));
const delta={},mode=process.argv[2],target="src/cartography/m02-world-ride.ts";
assert(["civil","query"].includes(mode));
const first=mode==="civil",old=first?{}:JSON.parse(fs.readFileSync(resolve(root,"audit.json")));
const put=(k,x)=>{
 const name=resolve(s,k),before=inputs[k]??null;
 if(first){
   if(before)assert.equal(hash(get(k)),before);else assert(!fs.existsSync(name));
 }else assert.equal(hash(get(k)),old[k].after);
 delta[k]={before,after:hash(x)};
 if(first||k===target)fs.writeFileSync(name,x);
 else assert.equal(old[k].after,hash(x));
};
const work=(k,f)=>{
 if(!first&&k!==target){assert.equal(hash(get(k)),old[k].after);delta[k]=old[k];return}
 const src=first?get(k):fs.readFileSync(resolve(root,"runtime",k),"utf8");
 let x=src;
 const change=(a,b)=>{assert.equal(x.split(a).length,2,k+": "+a);x=x.replace(a,b)};
 const names=f(change);
 put(k,'import {'+names+'} from "'+(k.startsWith("src/world/")?"./":"../world/")+'p0-clock";\n'+x);
};
put("src/world/p0-clock.ts","// Test-only cumulative CPU wall times. A parent bucket can contain children.\nexport const t32={step:0,native:0,mask:0,tree:0,builds:0,warm:0,control:0,motion:0,\n stream:0,kinematic:0,writes:0,sim:0,render:0,frame:0,frames:0,queries:0,controllerCalls:0,\n demand:0,contact:0,foot:0,free:0,other:0,player:0,unbounded:0,\n contactCalls:0,footCalls:0,freeCalls:0,hitTime:0};\ntype Reason=\"contact\"|\"foot\"|\"free\"|\"other\";\nlet label:Reason=\"other\";\nexport function site32<T>(reason:Reason,fn:()=>T):T{\n const old=label;label=reason;\n if(reason!==\"other\")t32[(reason+\"Calls\") as \"contactCalls\"|\"footCalls\"|\"freeCalls\"]++;\n try{return fn()}finally{label=old}\n}\nconst trace:any[]=[];\nexport function note32(name:string,age:number,player:boolean,box:unknown,excluded:boolean,duration:number){\n const c=t32;\n c.demand++;c[label]++;c.player+=Number(player);c.unbounded+=Number(!box);c.hitTime+=duration;\n if(trace.length<256)trace.push([c.step,name,label,age,+player,+excluded,+!!box,duration]);\n}\nexport function install32(canvas:HTMLCanvasElement,phys:any){\n function measure(obj:any,name:string,key:\"motion\"|\"stream\"|\"kinematic\"){\n   const fn=obj[name];if(typeof fn!==\"function\")throw Error(\"missing meter \"+name);\n   obj[name]=function(...args:any[]){\n     const t=performance.now();\n     try{return fn.apply(this,args)}finally{t32[key]+=performance.now()-t;if(key===\"kinematic\")t32.writes++;}\n   };\n }\n measure(phys,\"move\",\"motion\");measure(phys,\"stream\",\"stream\");\n for(const n of [\"rbSetNextKinematicTranslation\",\"rbSetNextKinematicRotation\"])measure(phys.world.bodies.raw,n,\"kinematic\");\n Object.defineProperty(canvas,\"__p32\",{value:(events=false)=>events?trace:{...t32}});\n}\n");
work("src/world/solver-regions.ts",r=>{
 r("let i=0;\n      try{","let i=0;\n      const t0=performance.now();let e=t0;\n      try{");
 r("        solve();","        const t=performance.now();t32.mask+=t-t0;\n        solve();\n        e=performance.now();t32.native+=e-t;t32.step++;");
 r("stats.restored++;","t32.mask+=performance.now()-e;stats.restored++;");
 return "t32";
});
work("src/world/sealed-cells.ts",r=>{
 r("state.steps++; beforeStep();","state.steps++;const t=performance.now();beforeStep();t32.warm+=performance.now()-t;");
 return "t32";
});
work("src/world/local-index.ts",r=>{
 r("      rebuild.apply(this,args);","      const t=performance.now();rebuild.apply(this,args);t32.tree+=performance.now()-t;t32.builds++;");
 r("    stats.reads++;","    stats.reads++;let player32=false;");
 r("        return false;\n      }\n      return true;","        player32=c===phys.capsule;return false;\n      }\n      return true;");
 r("    stats.demand++;\n    qp.update(w.colliders);","    stats.demand++;const a32=age,at32=performance.now();\n    qp.update(w.colliders);note32(name,a32,player32,box,exclude===phys.capsule.handle,performance.now()-at32);");
 r("      const ray=name===","      t32.queries++;const ray=name===");
 r("    return compute.apply(this,args);","    const t=performance.now();t32.controllerCalls++;try{return compute.apply(this,args)}finally{t32.control+=performance.now()-t}");
 r('  Object.defineProperty(canvas,"__p0LocalRead"', '  install32(canvas,phys);\n  Object.defineProperty(canvas,"__p0LocalRead"');
 return "install32,note32,t32";
});
work("src/cartography/m02-full-world-perf.local.ts",r=>{
 r(" const reset=()=>"," let frame32=0,sim32=0,render32=0;\n const reset=()=>");
 r("begin(now:number){if(!active)","begin(now:number){frame32=performance.now();if(!active)");
 r("simBegin(){if(sample)","simBegin(){sim32=performance.now();if(sample)");
 r("simEnd(){if(sample)","simEnd(){t32.sim+=performance.now()-sim32;if(sample)");
 r("renderBegin(){if(sample)","renderBegin(){render32=performance.now();if(sample)");
 r("end(now:number){const s=sample;","end(now:number){const now32=performance.now();t32.frame+=now32-frame32;t32.render+=now32-render32;t32.frames++;const s=sample;");
 return "t32";
});
work(target,r=>{
 r("const floor=world.castRayAndGetNormal(new R.Ray(start,down),.72,true,",'const floor=site32("foot",()=>world.castRayAndGetNormal(new R.Ray(start,down),.72,true,');
 r("solid(c):c=>!!owned?.has(c.handle));","solid(c):c=>!!owned?.has(c.handle)));");
 r("if(world.intersectionWithShape(point.clone().addScaledVector(up,.907),upright,cargo,",'if(site32("free",()=>world.intersectionWithShape(point.clone().addScaledVector(up,.907),upright,cargo,');
 r(",solid))return null;\n    return point;",",solid)))return null;\n    return point;");
 r("const contact=world.castRayAndGetNormal(new R.Ray(origin,down),.48,true,",'const contact=site32("contact",()=>world.castRayAndGetNormal(new R.Ray(origin,down),.48,true,');
 r("c=>!!owned?.has(c.handle));\n    if(!contact","c=>!!owned?.has(c.handle)));\n    if(!contact");
 return "site32";
});
const out=JSON.stringify(delta,null,2)+"\n";
if(first)fs.writeFileSync(resolve(root,"audit.json"),out,{flag:"wx"});
fs.writeFileSync(resolve(root,"delta.json"),out,{flag:first?"wx":"w"});console.log(mode,Object.keys(delta).length,hash(out));