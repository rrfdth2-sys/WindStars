/** Read-only reporting. node tools/m02-return-map.mjs <source manifest> <output stem> */
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
const [manifest,out]=process.argv.slice(2);assert(manifest&&out);
const pins=JSON.parse(readFileSync(manifest));
const hash=b=>createHash("sha256").update(b).digest("hex");
const load=({path,source,sha256,local})=>{
 let b;try {b=readFileSync(local??path);}catch(e){
   if(e.code!=="ENOENT"||local)throw e;
   assert(/^[0-9a-f]{40}$/.test(source)&&/^[a-zA-Z0-9_/.\-]+$/.test(path)&&!path.startsWith("/")&&!path.includes(".."));
   b=execFileSync("git",["show",source+":"+path]);
 }
 assert.equal(hash(b),sha256,"SHA drift: "+path);return JSON.parse(b);
};
const S=Object.fromEntries(Object.entries(pins).map(([k,v])=>[k,load(v)]));
const shape=e=>e.map(r=>{assert(Array.isArray(r.points)&&r.points.length===4&&r.points.every(p=>p.length===3&&p.every(Number.isFinite)));return r.points;});
const base=Object.entries(S).filter(([k])=>k.startsWith("base")).flatMap(([,q])=>q.map.runs.flatMap(r=>shape(r.edges)));
const w=S.westProof;
assert.equal(w.closedLoops,0);assert.equal(w.operatingMileageAddedM,0);assert.equal(w.newTrafficStations,0);
assert.match(w.verified.result,/PASS WEST INTERNAL JOIN/);
assert(w.verified.events.some(e=>e.name==="same-train-manual-return-to-dry-test-pad"));
const expected=w.production.source.returnSample;
for(const [id,sha] of [["portal",expected.geometry],["west",expected.westApproach],["valley",expected.valleyApproach]])assert.equal(pins[id].sha256,sha);
const west=shape([...S.valley.bridge.edges,...S.west.westBridge.edges,{points:S.portal.rail.controls}]);
const a=S.a.geometry,b=S.b.geometry,c=S.c.geometry,bank=S.bank.geometry,bank2=S.bank2.geometry;
assert.equal(S.field.protection.id,"cw-crop");assert.equal(S.field.route,pins.c.source);
assert.equal(S.field.protection.radius,3.6);
const close=(n,m)=>assert(Math.abs(n-m)<1e-6);
close(w.isolatedPhysicalLengthM,43.84235979597099);close(a.lengthM+b.lengthM,24.48735461750098);
close(c.lengthM,8.005008932657493);close(bank.lengthM,8.808345032376161);close(bank2.lengthM,6.4999692048477);
assert.equal(S.pine.oldEntity,"jade-pines-m");
const bankTotal=bank.lengthM+bank2.lengthM;
const e=S.eastProof;
assert.equal(e.operationalMileageAddedM,0);assert.equal(e.newTrafficStations,0);assert.equal(e.closedLoops,0);
assert.match(e.check.result,/^PASS same Meadow cart/);
assert.deepEqual(e.check.faults,[]);
assert.equal(e.check.source.next,pins.a.sha256);assert.equal(e.check.source.inner,pins.b.sha256);
assert.deepEqual(e.construction.approvedGeometry,[pins.a.source,pins.b.source]);
close(e.construction.newPhysicalRailM,a.lengthM+b.lengthM);
const reverse=e.check.events.find(x=>x.name.startsWith("same cart manually retreated"));
assert(reverse.q.next.windows.every(q=>q.forward>0&&q.reverse>0));
assert(e.check.events.some(x=>x.at?.exitRefused==="closed-test"));
assert(e.holds.some(x=>x.includes("Return to the original Meadow platform not executed")));
const farm=S.field.protection.center,radius=S.field.protection.radius;
const old=w.verified.events[0].q.sample.stone495.visual;
const name="WindStars · 331 米回程施工";
const C={base:"#355b66",west:"#7341a2",test:"#00766a",static:"#657c89",hold:"#af3536"};
const westLen=w.isolatedPhysicalLengthM, testing=a.lengthM+b.lengthM;
const panels=[{y:170,h:506,f:[222,164,2.75],title:"东南施工范围 · 同一世界坐标",detail:false},{y:697,h:238,f:[302,124,8.3],title:"S43 东段放大 · 农田保留",detail:true}];
const W=744,H=1460;
const enc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
const rect=(x,y,w,h,fill,r=16)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const label=(x,y,s,sz=22,strong=false,fill="#162c3c",extra="")=>`<text x="${x}" y="${y}" font-size="${sz}" font-weight="${strong?700:400}" fill="${fill}" ${extra}>${enc(s)}</text>`;
const els=[`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Noto Sans CJK SC, Microsoft YaHei, sans-serif"><title>${name}</title>`,
 rect(0,0,W,H,"#f8f8f1",0),rect(0,0,W,150,"#172f3c",0),
 label(26,49,name,39,true,"#f8faf7"),label(26,91,"约 331 m 为规划长度 · 物理闭环 0 条",28,true,"#e6f3e0"),
 label(26,126,"底图只显示附近已接通轨道；各施工段均未并入 G。",21,false,"#f6dbb2")];
const xpair=p=>[p[0],p[2]];
for(const [i,q] of panels.entries()){
 const width=696,h=q.h,[ox,oz,z]=q.f;
 const match=(x,k)=>[(x-ox)*z+width/2,(k-oz)*z+h/2];
 const pp=p=>match(...xpair(p)).map(n=>n.toFixed(3)).join(",");
 const cmds=rs=>rs.map(p=>"M"+pp(p[0])+" C"+p.slice(1).map(pp).join(" ")).join(" ");
 const path=(s,col,n,d="")=>`<path d="${cmds(s)}" fill="none" stroke="${col}" stroke-width="${n}" ${d?'stroke-dasharray="'+d+'"':""} stroke-linecap="round"/>`;
 const badge=(p,dx,dy,s,color=C.hold)=>{
  const [x,k]=match(...p); if(x<0||x>width||k<0||k>h)return;
  const bx=x+dx,by=k+dy;
  els.push(`<path d="M${x} ${k}L${bx} ${by-5}" stroke="${color}" stroke-width="1.4"/><circle cx="${x}" cy="${k}" r="4.3" fill="${color}"/>`,
   rect(bx-10,by-26,s.length*22+19,35,"#fffff4",9),label(bx,by,s,21,true,color));
 };
 els.push(`<g transform="translate(24,${q.y})"><defs><clipPath id="m${i}"><rect width="${width}" height="${h}" rx="15"/></clipPath></defs>`,rect(0,0,width,h,"#e8efdf"),`<g clip-path="url(#m${i})">`);
 const seam=match(248,oz)[0];els.push(`<path d="M${seam} 0v${h}" stroke="#a0b2a2" stroke-width="1" stroke-dasharray="6 7"/>`);
 els.push(path(base,C.base,q.detail?4:5),path(west,C.west,8),path(shape([...a.edges,...b.edges]),C.test,7),path(shape([...c.edges,...bank.edges,...bank2.edges]),C.static,7,"3 7"));
 const [cx,cy]=match(...farm);els.push(`<circle cx="${cx}" cy="${cy}" r="${radius*z}" fill="#eed9aa" fill-opacity=".53" stroke="${C.hold}" stroke-width="2" stroke-dasharray="4 4"/>`);
 if(q.detail){
   badge(farm,23,17,"cw-crop 农田");
   badge(xpair(a.edges[0].points[0]),-147,-6,"S43 前两批",C.test);
   badge(xpair(c.edges.at(-1).points[3]),29,48,"北肘静态",C.static);
 }else{
   badge(xpair(west[0][0]),-70,-23,"西侧实驾",C.west);
   badge(xpair(old),45,-26,"保留老石");
   badge(xpair(bank.edges[0].points[0]),54,33,"玉谷西门户",C.static);
   badge(xpair(S.pine.stableWorldPosition),34,66,"保留旧松");
   badge(xpair(a.edges[0].points[0]),-132,-31,"S43 东段",C.test);
   badge([237.5,139.1],-81,4,"东草甸",C.base);
 }
 els.push("</g>",label(13,35,q.title,24,true),label(width-14,35,"↑ 北",20,true,"#162c3c",'text-anchor="end"'));
 const scale=q.detail?10:25;els.push(`<path d="M16 ${h-18}h${scale*z}" stroke="#162c3c" stroke-width="2"/>`,label(16,h-23,scale+" m",17),"</g>");
}
let y=964;
for(const [color,word,description] of [
 [C.base,"深蓝｜附近既有 G 轨道","已接通，但不代表回程已接通。"],
 [C.west,`紫线｜西侧 ${westLen.toFixed(2)} m 试验链`,"内部接缝双向实驾；外端封闭、0 新站。"],
 [C.test,`绿实线｜S43 前两批 ${testing.toFixed(2)} m 双向实驾`,"同车到实体挡止再退过双缝；未回原站。"],
 [C.static,"灰点线｜北肘 8.01 m／玉谷西门户 15.31 m","仅静态，未实驾；旧松阻挡，保留农田与老石。"],
]){
 els.push(rect(24,y,696,80,"#fff"),rect(37,y+14,8,50,color,4),label(55,y+30,word,23,true,color),label(55,y+62,description,21));y+=88;
}
els.push(label(32,y+20,"各项是不同验收范围，不得相加为接通里程。",22,true),label(32,y+56,"B25 冻结不改 · 不代表全环开通或可安装更新。",20,false),"</svg>");
writeFileSync(out+".svg",els.join("\n")+"\n");
const refs=Object.fromEntries(Object.entries(pins).map(([id,{local,...ref}])=>[id,ref]));
writeFileSync(out+".json",JSON.stringify({schema:"windstars.m02.return331.map.v1",plannedNominalM:331,closedLoops:0,b25Modified:false,admittedReturnM:0,
 west:{lengthM:westLen,status:"ISOLATED_PRODUCTION_WEB_BOTH_WAYS",newStations:0,outerClosed:true},
 s43:{firstTwoM:testing,status:"ISOLATED_PRODUCTION_WEB_BOTH_WAYS",returnedToMeadowStation:false,alightingAtEnd:false,staticThirdM:c.lengthM},bank:{lengthM:bankTotal,segmentsM:[bank.lengthM,bank2.lengthM],status:"STATIC_ONLY",blockedBy:"jade-pines-m"},
 protected:{farm:{id:"cw-crop",centerXZ:farm,reservationRadiusM:radius},oldRockXYZ:old,oldPineXYZ:S.pine.stableWorldPosition},
 sources:refs},null,2)+"\n");
