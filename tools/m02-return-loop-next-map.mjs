import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
const [manifest,out]=process.argv.slice(2);
assert(manifest&&out,"node tools/m02-return-loop-map.mjs <pins.json> <output stem>");
const pins=JSON.parse(readFileSync(manifest));
const read=({path,source,local,sha256})=>{
 let b;try{b=readFileSync(local??path);}catch(e){
   if(e.code!=="ENOENT"||local)throw e;
   assert(/^[0-9a-f]{40}$/.test(source)&&/^[a-z0-9./_-]+$/.test(path)&&!path.includes("..")&&!path.startsWith("/"));
   b=execFileSync("git",["show",source+":"+path],{maxBuffer:24*1024*1024});
 }
 assert.equal(createHash("sha256").update(b).digest("hex"),sha256,path);
 return JSON.parse(b);
};
const D=Object.fromEntries(Object.entries(pins).map(([k,p])=>[k,read(p)]));
const approximate=(v,m)=>assert(Math.abs(v-m)<1e-5);
const pts=q=>{
 const g=q.geometry??q.bridge??q.westBridge??q.rail;
 const raw=g.edges?.map(e=>e.points)??[g.controls];
 assert(raw.every(c=>c?.length===4&&c.every(p=>p.length===3&&p.every(Number.isFinite))));
 return raw;
};
assert.match(D.westProof2.result,/^PASS construction-only west alignment cold loads/);
approximate(D.west2.lengthM,227.84089478306743);
approximate(D.westProof2.builtPhysicalTraceM,D.west2.lengthM);
assert.match(D.jade3.result,/^PASS physically sealed isolated Web trial/);
approximate(D.jade3.constructedLengthM,20.29401093721438);
approximate(D.jade3.newTrackCenterReachedM,16.63600718);
assert.equal(D.jade3.operatingTrackAddedM,0);
assert.match(D.east3.result,/^PASS revised 11.398m physical east bridge/);
approximate(D.eastGeo.geometry.lengthM,D.east3.physicalBridgeM);
assert.equal(D.east3.newStations,0);
assert.match(D.liftAuto.nativeResult,/^PASS exact production browser touch/);
assert.equal(D.liftAuto.limitations.physicalFullLoop,false);
assert.equal(D.g.world.loops,0);
assert.equal(D.g.world.stations,14);
assert.equal(D.g.world.vehicles.length,5);
const n=D.north.profiles[0];approximate(n.horizontalM,175.1212597452733);
assert(D.north.endpoints.every(e=>e.lockedClosed));
const bore=D.northBore;approximate(bore.geometry.lengthM,20.53136756);
const finalNorth=D.finalNorth;
let northEvidence="两端封挡试车，检修底台仍待确认";
assert.match(finalNorth.scope,/^PASS ISOLATED DRY NORTH ENGINEERING BORE/);
assert.equal(finalNorth.exactWeb.sha256,"0d17c16ee6fc1e689e53a350b413084f7ebb90f9751f7618978a52a734c727fe");
approximate(finalNorth.actual.travelBetweenStopsM,16.05753);
assert.equal(finalNorth.actual.clearance.unexpected,0);
assert.equal(finalNorth.actual.clearance.unprovedSteel,0);
northEvidence="两端封挡往返通过，仍不对外联运";
const base=Object.entries(D).filter(([k])=>k.startsWith("gBase")).flatMap(([,v])=>v.map.runs.flatMap(r=>r.edges.map(e=>e.points)));
const westRows=D.west2.readOrder;
assert.equal(westRows.length,D.westControls.length);
const exactWest=D.westControls.map((r,i)=>{
  assert.equal(r.id,westRows[i].id);
  assert.equal(r.rawSHA256,westRows[i].sha256);
  assert.equal(r.rawSourcePath,westRows[i].sourcePath);
  return pts({geometry:{edges:r.controls.map(points=>({points}))}});
});
const westCurves=exactWest.flat();
const missing=[];
const westJade=exactWest.slice(0,3).flat();
const eastCurves=pts(D.eastGeo), boreCurves=pts(bore), northTrail=n.profile.map(x=>x.point);
assert(northTrail.length>5);
const Q=JSON.parse(readFileSync(process.env.NORTH_CONTROLS??"studio/examples/m02/first-loop-north-controls.json"));
const proof=D.northAssembly;
assert.match(proof.scope,/^PASS OCCUPIED DRY NORTH ENGINEERING CHAIN ONLY/);
assert.equal(proof.exactInputs.firstFour,Q.batches.ref);
assert.equal(proof.production.sha256,"5f950f981543d86bda0fc7d2380d028498fd70e6881e1471d7cc3694e730a336");
assert.equal(proof.measured.joinEvidence.length,5);
assert(proof.measured.joinEvidence.every(x=>x.forward>0&&x.reverse>0&&x.native.proved));
assert.equal(proof.limitations.closedLoopCount,0);
assert.equal(proof.limitations.automaticOrPublicLinks,0);
const northChain=[...Q.splice.edges,...Q.batches.edges.slice(0,2).flat(),...boreCurves,...Q.batches.edges.slice(2).flat()];
assert(northChain.slice(1).every((e,i)=>Math.hypot(...e[0].map((x,j)=>x-northChain[i][3][j]))<1e-3));
const N={base:"#345b69",west:"#7352a0",north:"#68798a",trial:"#00756c",hold:"#a53e44"};
const W=744,H=1780;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
const box=(x,y,w,h,f,r=13)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const txt=(x,y,s,z=22,b=false,f="#19313f",opts="")=>`<text x="${x}" y="${y}" fill="${f}" font-size="${z}" font-weight="${b?700:400}" ${opts}>${esc(s)}</text>`;
const parts=[`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Noto Sans CJK SC, Microsoft YaHei, sans-serif"><title>WindStars 首环实测进度</title>`,
 box(0,0,W,H,"#f6f7f0",0),box(0,0,W,166,"#172f3c",0),txt(26,51,"WindStars · 首环试建",41,true,"#fbfcf8"),
 txt(26,96,"首环尚未接通 · 物理闭环 0 条",30,true,"#f8e4bd"),
 txt(26,135,"原 G 保持 5 线 14 站／323.77 m，不计本图施工段。",23,false,"#d6e9e5")];
function pane({y,h,ox,oz,z,title,detail=false}){
 const w=696,i=detail?2:1;
 const tr=(x,k)=>[(x-ox)*z+w/2,(k-oz)*z+h/2];
 const pp=p=>tr(p[0],p[2]).map(v=>v.toFixed(2)).join(",");
 const cpath=(curves,col,sw,d="")=>`<path d="${curves.map(p=>"M"+pp(p[0])+" C"+p.slice(1).map(pp).join(" ")).join(" ")}" fill="none" stroke="${col}" stroke-width="${sw}" ${d?'stroke-dasharray="'+d+'"':""} stroke-linejoin="round"/>`;
 const pline=(line,col,sw,d="")=>`<polyline points="${line.map(pp).join(" ")}" stroke="${col}" stroke-width="${sw}" ${d?'stroke-dasharray="'+d+'"':""} fill="none"/>`;
 const mark=(p,dx,dy,s,col)=>{
   const [x,v]=tr(p[0],p[2]);if(x<0||x>w||v<0||v>h)return;
   const a=x+dx,b=v+dy; const ww=s.length*22+18;
   parts.push(`<path d="M${x} ${v}L${a} ${b-4}" stroke="${col}" stroke-width="1.2"/><circle cx="${x}" cy="${v}" r="3.8" fill="${col}"/>`,box(a-7,b-24,ww,32,"#fffff7",8),txt(a,b,s,20,true,col));
 };
 const closeMark=(p)=>{
   const [x,v]=tr(p[0],p[2]),n=5;
   parts.push(`<path d="M${x-n} ${v-n}l${n*2} ${n*2}m${-n*2} 0l${n*2} ${-n*2}" stroke="${N.hold}" stroke-width="2.7"/>`);
 };
 parts.push(`<g transform="translate(24,${y})"><defs><clipPath id="p${i}"><rect width="${w}" height="${h}" rx="12"/></clipPath></defs>`,box(0,0,w,h,"#e8efdf"),`<g clip-path="url(#p${i})">`);
 const seam=tr(248,oz)[0];
 parts.push(`<path d="M${seam} 0v${h}" stroke="#a0b3a1" stroke-width="1" stroke-dasharray="5 7"/>`,
   cpath(base,N.base,5),cpath(westCurves,N.west,6),cpath(westJade,N.trial,7),pline(northTrail,N.north,4,"11 8"),cpath(eastCurves,N.trial,7),cpath(northChain,N.trial,8));
 for(const pt of [northChain[0][0],northChain.at(-1).at(-1)])closeMark(pt);
 for(const ep of D.north.endpoints)closeMark(ep.position);
 const f=D.crop.protection, [x,v]=tr(...f.center);
 parts.push(`<circle cx="${x}" cy="${v}" r="${z*f.radius}" fill="#eddaab" fill-opacity=".38" stroke="${N.hold}" stroke-width="1.6" stroke-dasharray="4 4"/>`);
 if(detail){
  const under=boreCurves[0][0];
  mark(under,-113,-19,"旧短隧在链内",N.trial);
  mark(northTrail[Math.floor(northTrail.length*.48)],-29,30,"北绕走廊",N.north);
  mark(D.north.endpoints[1].position,27,-12,"东端未接",N.hold);
  mark(D.north.endpoints[0].position,44,-10,"西端未接",N.hold);
  mark([f.center[0],0,f.center[1]],-29,-16,"保留农田",N.hold);
 }else{
  mark(westJade[0][0],0,37,"玉谷西口",N.trial);
  mark(westCurves.at(-1).at(-1),32,20,"西链施工",N.west);
  mark(eastCurves[0][0],-135,33,"东绕屋桥",N.trial);
  mark(northTrail[Math.floor(northTrail.length*.52)],-84,-16,"北绕方案",N.north);
  mark(D.pine.stableWorldPosition,4,32,"保护旧松",N.hold);
 }
 parts.push("</g>",txt(13,34,title,24,true),txt(w-13,34,"↑ 北",20,true,"#19313f",'text-anchor="end"'));
 const m=detail?10:25;parts.push(`<path d="M14 ${h-17}h${m*z}" stroke="#19313f" stroke-width="2"/>`,txt(14,h-22,m+" m",17),"</g>");
}
pane({y:183,h:484,ox:220,oz:149,z:2.45,title:"首环施工范围 · 同世界坐标"});
pane({y:685,h:405,ox:288,oz:109,z:4.62,title:"北工程链正反实驾 · 两端都封闭",detail:true});
let y=1111;
for(const [col,a,b] of [
 [N.west,"西链 227.84 m：隔离实体场景冷载、冷卸通过",missing.length?"紫线只绘已取到原曲线的区间；整链未通车。":"不是实驾里程，仍未对外通车。"],
 [N.trial,"玉谷西口实铺 20.29 m，车心实到 16.64 m","三缝双向已验；旧松保留、施工外端封闭。"],
 [N.trial,"东绕屋桥 11.40 m：Rev3 独立双向实驾","实际驶过桥段 9.80 m；原步路、屋与水保留。"],
 [N.trial,"北工程链 71.54 m：真车双向过五缝","两挡间车心实跑 67.25 m。两端仍封闭。"],
 [N.trial,"71.54 m 内含原 20.53 m 短隧","新增实铺 36.11 m，另含旧脊 14.90 m。"],
 ["#9b5200","另已实构，尚未做生产 Web 实驾","北过松 11.51 m；东侧两段 18.67 / 20.51 m。"],
 [N.base,"19.73 m 自动升降：隔离同车往返通过","不计轨长、不代表 G 或全环自动通行。"],
]){
 parts.push(box(24,y,696,72,"#fff"),box(38,y+12,8,46,col,3),txt(56,y+29,a,22,true,col),txt(56,y+57,b,20));y+=78;
}
parts.push(txt(32,y+23,"不能相加为运营里程 · B25 不改 · 非安装包",21,true),"</svg>");
writeFileSync(out+".svg",parts.join("\n")+"\n");
const refs=Object.fromEntries(Object.entries(pins).map(([id,{local,...p}])=>[id,p]));
writeFileSync(out+".json",JSON.stringify({schema:"windstars.m02.firstLoop.map.v2",g:{services:5,stations:14,lengthM:D.g.world.lengthM},physicalLoops:0,admittedNewOperatingM:0,
 west:{constructedM:D.west2.lengthM,status:"COLD_MOUNT/UNMOUNT_ONLY",missingControlInputs:missing},
 jade:{constructedM:D.jade3.constructedLengthM,cartReachM:D.jade3.newTrackCenterReachedM,status:"SEALED_WEB_TWO_WAY"},
 east:{constructedM:D.east3.physicalBridgeM,riddenM:D.east3.actualBridgeTractionM,status:"REV3_ONLY_SEALED_WEB_TWO_WAY"},
 north:{measuredPlanM:n.horizontalM,closedChainM:proof.measured.steelM,oldBoreIncludedM:bore.geometry.lengthM,closedTrialM:proof.measured.carCenterTravelBetweenOuterStopsM,fiveSeamsTrueTwoWay:true,otherBuiltUnridden:[{name:"north-pine",m:11.5125,ref:"5b62398"},{name:"east-first",m:18.67023,ref:"18c6df3"},{name:"east-second",m:20.50541,ref:"82da292"}],throughLinks:0,finalNorthIncluded:!!finalNorth},
 lift:{verticalStrokeM:19.73,status:"ISOLATED_WEB_AUTO_TWO_WAY",includedInG:false},sources:refs},null,2)+"\n");
