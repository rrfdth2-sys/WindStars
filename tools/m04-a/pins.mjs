import assert from "node:assert/strict";
import {readFileSync as read,readdirSync,lstatSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve,join} from "node:path";
export const hash=value=>createHash("sha256").update(value).digest("hex");
export const json=path=>JSON.parse(read(path));
export const digest=x=>hash(JSON.stringify(x));
export const pins={
  field:"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4",
  surface:"6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c",
  r8:"72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d",
  scenery:"b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7",
  cold:"33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868",
  shaft:"4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40",
  survey:"42dbb5b7b9d3276fdd9d9d39e143e9df08cacfd13f7b637e57ad98a33f59d72e",
  axis:"b0911b8d37a33e49e09a3ff4c9d110f7775010e754053a675cd8799b91e8e46f",
  below:"8183e91f2a7e38d22d307069af0e16e33cf4efe0201bb9243eebbfbc1f070391"
};
export function inventory(root){
  const files=readdirSync(root,{recursive:true}).sort().flatMap(name=>{
    const path=join(root,name),s=lstatSync(path);assert(!s.isSymbolicLink());
    return s.isFile()?[{name,bytes:s.size,sha256:hash(read(path))}]:[];
  });
  return {files:files.length,bytes:files.reduce((n,f)=>n+f.bytes,0),sha256:digest(files)};
}
export function verify(recovery,atlas){
  const root=resolve(recovery),web=join(root,"c03-composite-r8-on"),disk=join(root,"field-habitat-v1/districts.json"),flora=join(root,"flora.json");
  const paths={field:disk,surface:flora,scenery:join(web,"scenery.glb"),cold:join(web,"v01f/return-closed.json"),
    shaft:join(web,"v01f/ridge-tide-site.json"),survey:join(atlas,"survey.json"),axis:join(atlas,"surface.json"),below:join(atlas,"below.json")};
  for(const [id,file] of Object.entries(paths)) assert.equal(hash(read(file)),pins[id],"Changed "+id);
  const survey=json(paths.survey),build=inventory(web);
  assert.deepEqual(build,survey.build);assert.deepEqual(build,json(web+".receipt.json").result);assert.equal(build.sha256,pins.r8);
  assert.equal(survey.gap.state,"ARCHIVED NO-GO");assert.deepEqual(survey.gap.rangeM,[0,5.8]);assert.equal(survey.transferGranted,false);
  const index={...json(paths.axis),...json(paths.below)},axes=survey.edges.map(e=>{
    const bytes=index[e.id],poses=[],p=[0,0,0,0];assert(bytes.length>=8&&bytes.length%4===0);
    for(let i=0;i<bytes.length;i+=4) {
      for(let j=0;j<4;j++)p[j]+=bytes[i+j];
      poses.push(p.slice(1).map(v=>v/10000));
    }
    for(const [xyz,id] of [[poses[0],e.u],[poses.at(-1),e.v]]){
      const node=survey.nodes.find(n=>n.id===id);assert(node&&node.xyz.every((v,i)=>Math.abs(v-xyz[i])<.00011),"Lost rail endpoint "+e.id);
    }
    return {id:e.id,line:e.line,layer:e.layer,poses};
  });
  return {root,disk,web,flora,survey,axes,build};
}
export const buildEnv={
  WS_RECOVERY_SEALED_FORGE:"1",WS_M02_UNIFIED_YARD_OPTIN:"1",WS_M02_UNIFIED_YARD_DOCK_OPTIN:"1",
  WS_M02_UNIFIED_YARD_BENCH_OPTIN:"1",WS_M02_UNIFIED_YARD_SEAT_OPTIN:"1",WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:"1",
  WS_M02_YARD_SAFE_RELOAD_OPTIN:"1",VITE_WS_PRIVATE_FULL_PERF:"1",VITE_WS_PRIVATE_FORGE_COLD_COHORT:"1",
  VITE_WS_PRIVATE_FORGE_VISUAL_TILES:"1",VITE_WS_PRIVATE_C03_OBSERVER:"1",VITE_WS_PRIVATE_RENDER_OWNER_AUDIT:"1",
  VITE_WS_PRIVATE_YARD_TRACK_REGIONS:"1",VITE_WS_PRIVATE_FORGE_GUARD_PROFILE:"1",VITE_WS_PRIVATE_TURNOUT_INSTANCES:"1",
  VITE_WS_PRIVATE_YARD_OCCUPANCY_BROAD:"1"
};
