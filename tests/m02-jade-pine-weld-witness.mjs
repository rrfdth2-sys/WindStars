import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {Vector3 as V,Quaternion} from 'three';
import assert from 'node:assert/strict';
const bytes=read(process.argv[2]),J=JSON.parse(bytes),digest=b=>createHash('sha256').update(b).digest('hex'),sec=J.sections.find(s=>s.id==='jade-bank-pine-gap'),parts=sec.partGroups.flat(),id=(i,side)=>`m02.return.jade-bank-pine-gap.steel.${i}.${side}`;
const get=(i,side)=>parts.find(p=>p.id===id(i,side)), fused=new Map();
for(const side of [-.53,.53]){
 const [a,b]=[get(10,side),get(11,side)];
 assert.deepEqual(a.positions.slice(12),b.positions.slice(0,12));
 fused.set(side,{...a,id:id('continuous-10-11',side),positions:[...a.positions,...b.positions.slice(12)],indices:[...a.indices.filter((_,i)=>i<6||i>=12),...b.indices.slice(6).map(i=>i+4)]});
}
const app=await createServer({configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
const {compileFixedRailLane}=await app.ssrLoadModule('/src/cartography/rail-line.ts');
const {railFrame}=await app.ssrLoadModule('/src/cartography/rail-volume.ts');
const R=(await import('../node_modules/@dimforge/rapier3d-compat/rapier.es.js')).default;await R.init();
const lane=compileFixedRailLane('main',J.sections.slice(0,4).flatMap(s=>s.edges),.16,6,0);
const rotor=new Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2),down={x:0,y:-1,z:0},wheel=new R.Cylinder(.0655,.16);
const output=[];
for(const side of [-.53,.53])for(const j of [9,10,11]){
 const [a,b]=[get(j,side),get(j+1,side)],P=new V(...a.positions.slice(18,21)).lerp(new V(...a.positions.slice(21,24)),.5);
 const p=s=>{const f=railFrame(lane.at(s));return f.p.clone().addScaledVector(f.right,side)};
 let lo=18.7,hi=19.7; const dir=p(hi).sub(p(lo)).setY(0).normalize(),dot=s=>p(s).sub(P).dot(dir);
 assert(dot(lo)<0&&dot(hi)>0);
 for(let i=0;i<42;i++){const c=(lo+hi)/2;if(dot(c)<0)lo=c;else hi=c;}
 const arc=(lo+hi)/2;
 if(j!==10)continue;
 for(const mode of ['complete','missing','vertical-shift','end-face','wrong-rail','wrong-id','undeclared']){
  const m=fused.get(side),W=new R.World({x:0,y:-9.81,z:0});
  let steel=null;
  if(mode!=='missing'){
    const exhibit=mode==='wrong-rail'?fused.get(-side):m,f=Float32Array.from(exhibit.positions),o=[192,16,192],loc=f.map((x,i)=>x-o[i%3]);
    if(mode==='vertical-shift')o[1]+=.035;
    const ix=mode==='end-face'?[0,1,2,0,2,3]:exhibit.indices;
    steel=W.createCollider(R.ColliderDesc.trimesh(loc,Uint32Array.from(ix),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...o));
  }
  W.updateSceneQueries();
  const idSeen=mode==='wrong-id'?'m02.unknown.guardrail':mode==='wrong-rail'?fused.get(-side).id:m.id;
  const manifest=mode==='undeclared'?null:{id:m.id,side,internalArc:arc,limit:.00007};
  const drill=(at,requestedSide)=>{
    if(!manifest||side!==requestedSide||!steel||idSeen!==manifest.id||Math.abs(at-manifest.internalArc)>manifest.limit)return false;
    const own=c=>c.handle===steel.handle;
    for(const off of [-.002,.002]){
      const q=p(at+off);
      const r=W.castRayAndGetNormal(new R.Ray({x:q.x,y:q.y+.38,z:q.z},down),.29,true,undefined,undefined,undefined,undefined,own);
      if(!r||r.normal.y<.92||Math.abs(r.timeOfImpact-.174)>.024)return false;
    }
    const F=railFrame(lane.at(at)),q=p(at),c=q.clone().addScaledVector(F.u,.54);
    const h=W.castShape(c,F.q.clone().multiply(rotor),down,wheel,0,.29,true,undefined,undefined,undefined,undefined,own);
    return !!h&&h.normal1.y>=.92&&Math.abs(h.time_of_impact-.174)<=.024;
  };
  let okay=0;
  for(let i=-500;i<=500;i++)if(drill(arc+i*1e-7,side))okay++;
  assert.equal(okay,mode==='complete'?1001:0,mode);
  assert(!drill(arc+.004,side));assert(!drill(arc,-side));
  output.push({side,between:[j,j+1],arc,mode,okay,outsideAccepted:false,wrongSideAccepted:false});W.free();
 }
}
console.log(JSON.stringify({schema:'windstars.forge.pine-continuous-steel-witness.v1',source:digest(bytes),output,fused:[...fused.values()],positiveScope:'only explicitly declared interior seam phase; same real welded rail owner, both top rays +-2mm, unchanged original wheel normal gate',terrainChanged:false,web:'NOT RUN'},null,2));
}finally{await app.close();}
