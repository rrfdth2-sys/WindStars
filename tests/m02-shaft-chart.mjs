// Optional native Canvas proof of registered V01-D drawings. Requires
// @napi-rs/canvas only on the validation machine; no new game dependency.
// node tests/m02-shaft-chart.mjs [path/to/preview.png]
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {createServer} from "vite";
const require=createRequire(import.meta.url);
const {createCanvas}=require("@napi-rs/canvas");
const tree="studio/examples/m02/",data=p=>JSON.parse(readFileSync(p)),item=k=>data(tree+k+".json");
const plain=data("checks/m02/ridge-tide-link.handover.json"),actual=plain.native.registered;
assert.equal(actual.prior,actual.rolledBack);
const service=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},
 optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const mod=name=>service.ssrLoadModule("/src/cartography/"+name+".ts");
 const {buildShaftLeads}=await service.ssrLoadModule("/studio/forge/m02-shaft-leads.ts");
 const {registerShaftCorridor}=await mod("m02-shaft-register");
 const {projectRailAtlas,drawRailAtlas}=await mod("rail-atlas");
 const tide=item("tide-ledge.route").map,upland=["silver-ridge.route","ridge-west.candidate","ridge-link.candidate"].map(n=>item(n).map);
 const pair=buildShaftLeads(tide.runs[0],upland[0].runs[0],item("ridge-tide-link.recipe"));
 const host=await registerShaftCorridor({pair,tide,upland});
 assert.equal(host.index.fingerprint,actual.active);
 const report={host:actual.active,lib:require("@napi-rs/canvas/package.json").version,images:[],
   scope:"Native Canvas, shared V01-D projector and painter, registered receipt poses only. Not Web or Android."};
 const sheet=createCanvas(1600,1000),ctx=sheet.getContext("2d");
 ctx.fillStyle="#162631";ctx.fillRect(0,0,1600,1000);
 function label(x,y,caption,size,color="#ddedf1"){
   ctx.font="600 "+size+"px 'Noto Sans CJK SC',sans-serif";ctx.fillStyle=color;ctx.fillText(caption,x,y);
 }
 label(54,62,"M02   /   潮汐廊 ↔ 银岭       跨层铁路接驳",34);
 label(54,104,"施工候选     ·     地图绘制验证，非游戏实机截图     ·     站名及井口为坐标注记，非新增站点",20,"#95babd");
 label(1016,65,"钢轨净增  "+plain.native.loaded.fixedM.toFixed(3)+" m     /     升程  "+pair.c.measuredRiseM.toFixed(3)+" m",24,"#8cdec7");
 const cells=[
  ["ridge berth","L0",0,0,0,-125,-196,4.05,"L0    银岭、岭西与南鞍"],
  ["branch locked","L-2",1,0,0,-96,-182.5,12.5,"L−2    岔位锁定至载车井"],
  ["cold donor","L-2",0,1,1,-94,-195,20,"L−2    原线闭锁"],
  ["unlocked","L-2",1,1,1,-94,-195,20,"L−2    正在换轨，未对齐不画通"],
  ["branch locked","L-2",2,1,1,-94,-195,20,"L−2    分支闭锁"],
  ["back at donor","L-2",3,1,1,-94,-195,20,"L−2    原车返回并恢复原线"]
 ];
 for(const [stage,layer,col,row,disc,ox,oz,scale,labelText] of cells){
   const rec=actual.measurements.find(r=>r.step===stage);assert(rec&&rec.layer===layer);
   const chart=host.chart(rec.side);
   const pose=layer==="L0"?host.stations.find(p=>p.id===host.surface.stops[0].id).position:pair.lowerSource.at(pair.lowerSource.lengthM-rec.s).position;
   const view={scope:"world",layer,w:disc?266:720,h:disc?266:416,circle:!!disc,
     project:(x,z)=>[(x-ox)*scale,(z-oz)*scale]};
   const dyn={id:chart.id,scope:"world",revision:chart.revision,vehicles:[{id:pair.map.id+".loaded",layer,position:pose}]};
   const p=projectRailAtlas(chart,view,dyn);
   const px=createCanvas(view.w,view.h),c=px.getContext("2d");c.translate(view.w/2,view.h/2);
   drawRailAtlas(c,p,view,false);
   assert(p.network.length>0&&p.vehicles.length===1);
   const pixels=new Uint8Array(c.getImageData(0,0,view.w,view.h).data),ink=pixels.filter((a,i)=>i%4===3&&a>0).length;
   assert(ink>100);
   const key=createHash("sha256").update(pixels).digest("hex");
   report.images.push({stage,layer,circle:!!disc,marks:p.stops.length,ink,sha256:key});
   const cx=disc?208+col*394:408+col*784,cy=disc?792:395;
   ctx.fillStyle="#223945";ctx.beginPath();if(disc)ctx.arc(cx,cy,133,0,Math.PI*2);
   else ctx.roundRect(cx-360,cy-208,720,416,18);ctx.fill();ctx.drawImage(px,cx-view.w/2,cy-view.h/2);
   for(const stop of p.stops){
     const [x,z]=stop.at;ctx.fillStyle="#ffcf87";ctx.beginPath();ctx.arc(cx+x,cy+z,5,0,Math.PI*2);ctx.fill();
     if(!disc){
        const left=stop.title==="沉星廊站"||stop.title==="岭西观景站"||stop.title==="岩台北站";
        const tx=cx+x+(left?-101:11),ty=cy+z+5;
        ctx.strokeStyle="#223945";ctx.lineWidth=5;ctx.font="600 17px 'Noto Sans CJK SC',sans-serif";ctx.strokeText(stop.title,tx,ty);
        label(tx,ty,stop.title,17,"#ffcf87");
     }
   }
   if(!disc){
     const [x,z]=view.project(pair.g.center[0],pair.g.center[2]);
     const [a,b]=layer==="L0"?view.project(pair.g.high.position[0],pair.g.high.position[2]):view.project(pair.g.low.position[0],pair.g.low.position[2]);
     assert(Math.abs(x)<view.w/2-8&&Math.abs(z)<view.h/2-8);
     ctx.strokeStyle="#8cdec7";ctx.lineWidth=2;
     ctx.beginPath();ctx.moveTo(cx+a,cy+b);ctx.lineTo(cx+x,cy+z);ctx.stroke();
     ctx.beginPath();ctx.arc(cx+x,cy+z,7,0,Math.PI*2);ctx.fillStyle="#163745";ctx.fill();ctx.stroke();
     const txt=layer==="L0"?"井口  ·  上层":"井口  ·  下层";
     label(cx+x+(layer==="L0"?-115:16),cy+z+5,txt,17,"#8cdec7");
   }
   label(disc?cx-128:cx-360,disc?964:163,labelText,disc?17:22);
 }
 assert.equal(report.images[2].sha256,report.images.at(-1).sha256);
 assert.equal(new Set(report.images.slice(2,5).map(q=>q.sha256)).size,3);
 if(process.argv[2])writeFileSync(process.argv[2],sheet.toBuffer("image/png"));
 console.log(JSON.stringify(report,null,2));
}finally{await service.close()}
