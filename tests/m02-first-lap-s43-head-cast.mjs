/** Detached diagnosis of the first true host failure. Rebuild only the
 * named source steel in original/rebased/dedicated-local diagnostic frames.
 * This cannot alter installed worlds, issue motion or exempt real steel. */
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {Vector3} from "three";
const [bundlePath,fieldPath,reportPath]=process.argv.slice(2);
const data=read(bundlePath),field=read(fieldPath),r=JSON.parse(read(reportPath));
assert.equal(createHash("sha256").update(field).digest("hex"),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
assert.equal(createHash("sha256").update(data).digest("hex"),"ece9a83632874055b21f231c16c3babc636973ab26e451ef5a2c4ce927c5c70c");
const event=r.events.at(-1).q;assert.equal(event.blocker,"m02.visible.obstruction");
const head=event.sourceBlocker.name;assert.equal(head,"m02.return.s43.outer.head-4.0.53");
const exactM=event.switch.read.cartM,mouth=event.pilot.boundary;
const rows=JSON.parse(data).sections,raw=rows.flatMap(q=>q.partGroups.flat()).find(q=>q.id===head);
assert(raw&&raw.role==="running-head");
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const vite=await createServer({configFile:false,logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await vite.ssrLoadModule(es)).default;await R.init();
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
 const {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
 const lane=compileFixedRailLane("main",rows.flatMap(q=>q.edges),.16,6,0);
 // The ride uses reverse orientation on the return line. A box is still
 // symmetric about longitudinal/lateral axes, but use the actual q.
 const frame=m=>{
   const u=lane.at(lane.lengthM-(m-mouth));
   return railFrame({...u,tangent:u.tangent.map(x=>-x),bankRad:-u.bankRad});
 };
 const floor=.44-.14/2-.018,top=2.56;
 const shape=new R.Cuboid(1.70,(top-floor)/2,1.145);
 const at=(f,delta)=>new Vector3(0,(top+floor)/2,0).applyQuaternion(f.q).add(f.p).sub(delta);
 const pts=Float32Array.from(raw.positions),origin=[0,0,0];
 for(let n=0;n<pts.length;n++)origin[n%3]+=pts[n]/(pts.length/3);
 const local=pts.map((v,j)=>v-origin[j%3]);
 function one(delta){
   const w=new R.World({x:0,y:-9.81,z:0}),p=origin.map((x,i)=>x-delta.getComponent(i));
   const c=w.createCollider(R.ColliderDesc.trimesh(local,new Uint32Array(raw.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...p));
   w.updateSceneQueries();const shots=[],overlap=[];
   for(let i=-25;i<=25;i++){
     const m=exactM+i*.002,c0=frame(m);
     for(let n=1;n<=5;n++){
       const b=m+n*.25,c1=frame(b),pos=at(c0,delta),end=at(c1,delta);
       const hit=w.castShape(pos,c0.q,end.clone().sub(pos),shape,.022,1,true);
       if(hit)shots.push({m,target:b,toi:hit.time_of_impact,w1:hit.witness1,w2:hit.witness2,n1:hit.normal1,n2:hit.normal2});
     }
   }
   for(let j=-100;j<=1800;j++){
     const m=exactM+j*.001,c0=frame(m);
     if(w.intersectionWithShape(at(c0,delta),c0.q,shape))overlap.push(m);
   }
   const curved=[];
   for(const step of [.10,.05,.025,.0125,.005,.0025,.001,.0005]){
     const n=Math.ceil(1.25/step);let min=null,bare=null,worstAngular=0;
     for(let j=0;j<n;j++){
       const a=exactM+j*1.25/n,b=exactM+(j+1)*1.25/n,m=(a+b)/2,
        A=frame(a),B=frame(b),M=frame(m),p0=at(A,delta),p1=at(B,delta);
       let angular=0,sag=0;
       for(const k of [0,.25,.5,.75,1]){
         const S=frame(a+(b-a)*k);
         angular=Math.max(angular,S.q.angleTo(M.q));
         sag=Math.max(sag,at(S,delta).distanceTo(p0.clone().lerp(p1,k)));
       }
       const rad=Math.hypot(1.70,(top-floor)/2,1.145),extra=2*rad*Math.sin(angular/2)+sag+0.00025;
       worstAngular=Math.max(worstAngular,extra);
       const hit=w.castShape(p0,M.q,p1.clone().sub(p0),shape,.022+extra,1,true);
       if(hit&&!min)min={a,b,extra,toi:hit.time_of_impact,w1:hit.witness1,w2:hit.witness2};
       const bareHit=w.castShape(p0,M.q,p1.clone().sub(p0),shape,.022,1,true); if(bareHit&&!bare)bare={a,b,toi:bareHit.time_of_impact};
     }
     curved.push({step,k:n,maxAdditionalClearanceM:worstAngular,hit:min,bare});
   }
   const result={head:c.translation(),casts:shots.length,firstHit:shots.find(q=>Math.abs(q.m-exactM)<1e-10)??shots[0],
    curved,minTOI:shots.length?Math.min(...shots.map(q=>q.toi)):null,overlaps:overlap.length,initialOverlap:overlap[0]};
   w.free();return result;
 }
 const f=frame(exactM),actual=one(new Vector3()),canonicalLocal=one(new Vector3(299,21,132));
 const out={exactM,mouth,role:raw.role,head,car:f.p.toArray(),mode:"detached reproduction; full shell dimensions and margin unchanged",
    world:actual,local:canonicalLocal,headBounds:[0,1,2].map(i=>{
      const q=raw.positions.filter((x,k)=>k%3===i);return [Math.min(...q),Math.max(...q)];
    }),minShellClearanceIdealAtStop:f.p.y+floor,ordinaryShapeSupportOnly:"no authority; do not translate individual steel in installed world"};
 console.log(JSON.stringify(out,null,2));
}finally{await vite.close();}
