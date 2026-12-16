// Opt-in composition for private Web. Existing dual-entry, main and release
// builds stay untouched; reject outdated files before assembling any service.
import type {Plugin} from "vite";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
export function branches(dual:boolean,pin:string):Plugin[]{
 const mode=process.env.WS_M02_UPLAND;
 if(!mode)return [];
 if(mode!=="1"||!dual)throw Error("M02 upland requires closed dual host");
 const prefix="studio/examples/m02/";
 const read=(p:string)=>readFileSync(prefix+p),digest=(b:Buffer)=>createHash("sha256").update(b).digest("hex");
 const manifest=JSON.parse(read("ridge-tide.manifest.json").toString());
 if(manifest.terrain!==pin||manifest.regions.length!==2||manifest.links.length)
    throw Error("Incorrect M02 branch field pin or connection");
 for(const r of manifest.regions){
   if(!["m02.silver-ridge","m02.tide-ledge"].includes(r.id)||r.ports.some((p:{authorized:boolean})=>p.authorized!==false)||
    digest(read(r.id.slice(4)+".route.json"))!==r.routeSha256||digest(read(r.id.slice(4)+".earthwork.json"))!==r.worksSha256)
    throw Error("Branch manifest disagrees with detailed field outputs");
 }
 return [{name:"m02-private-upland-services",enforce:"pre",transform(s,id){
   if(!id.endsWith("/src/cartography/m02-dual-entry.ts"))return null;
   const insertion="  services.push(b);";
   if(s.split(insertion).length!==2||!s.includes("()=>!!services[1]?.busy()")||!s.includes("()=>a.busy()"))
     throw Error("Map host has changed; inspect branch mounting order");
   const code='import {openM02WorldRail as ridge} from "./m02-silver-ridge-entry";\n'+
    'import {openM02WorldRail as tide} from "./m02-tide-ledge-entry";\n'+
    s.replace("()=>!!services[1]?.busy()","()=>services.some(s=>s!==a&&s.busy())")
     .replace("()=>a.busy()","()=>services.some(s=>s!==b&&s.busy())")
     .replace(insertion,insertion+'\n  for(const open of [ridge,tide]){\n'+
      '    const branch=await open({...host,combined:true,claimBlocked:()=>services.some(s=>s!==branch&&s.busy())},false);\n'+
      '    if(branch.map().index.links.length)throw Error("M02: branch is not connected");\n'+
      '    services.push(branch);\n  }');
   return {code,map:null};
 }}];
}
