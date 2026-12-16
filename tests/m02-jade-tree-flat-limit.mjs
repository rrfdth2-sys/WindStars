import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const [field,pre,bore]=process.argv.slice(2),json=x=>JSON.parse(read(x)),sha=x=>createHash("sha256").update(read(x)).digest("hex");
const districts=json(field),pines=json(pre).geometry,b=json(bore).rail;
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const v=await createServer({configFile:false,define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"},server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
const {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts"),{railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts"),{height}=await v.ssrLoadModule("/src/land.ts");
assert.equal(sha(pre),"d9a93d69e02f5e4486f609c398f7a63462aa12e8495cd06d00dd0f514d1d8de3");assert.equal(sha(bore),"f6eac3322525cb91828cd0abdabd5f82b02e2113177e1d1d63d555808a649b02");
const shapeData={halfL:1.70,halfW:1.145,bottom:.352,top:2.56,margin:.022};
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const world=new R.World({x:0,y:0,z:0}),shape=new R.Cuboid(shapeData.halfL,(shapeData.top-shapeData.bottom)/2,shapeData.halfW),Y=(shapeData.top+shapeData.bottom)/2, ids=new Map();
const add=(id,x,z,r,lo,hi)=>{const c=world.createCollider(R.ColliderDesc.cylinder((hi-lo)/2,r).setTranslation(x,(hi+lo)/2,z));ids.set(c.handle,id);return c.handle};
const stock=json("src/world/plots.json");
for(const [i,[x,z,s]] of stock.plants.entries())if(x>117&&x<133&&z>209&&z<228){const y=height(x,z);add("plots.plants["+i+"]",x,z,.34*s,y,y+5*s);}
for(const f of districts.find(d=>d.id==="jade-valley").features)if(f.solid&&/Tree|Pine/.test(f.model??"")){
 const [x,y,z]=f.points[0];if(x>117&&x<133&&z>209&&z<228)add(f.id,x,z,.35*f.scale,y,y+.70*7.8847852*f.scale);
}
for(const [i,[x,z,s]] of stock.stones.entries())if(x>115&&x<134&&z>209&&z<230&&s>.9){const y=height(x,z);add("stone."+i,x,z,.8*s,y-1,y+.78*s);}
world.step();
const center=f=>f.p.clone().addScaledVector(f.u,Y);
function test(edges){
 const lane=compileFixedRailLane("main",edges,.16,6,0),c=Math.ceil(lane.lengthM/.2),hits={};
 for(const sign of [-1,1])for(let i=0;i<c;i++){
  const a=(sign===1?i:c-i)*lane.lengthM/c,b=a+sign*lane.lengthM/c,f=railFrame(lane.at(a)),g=railFrame(lane.at(b)),p=center(f),q=center(g);
  const hit=world.castShape(p,f.q,q.clone().sub(p),shape,shapeData.margin,1,true)?.collider??world.intersectionWithShape(q,g.q,shape);
  if(hit){const id=ids.get(hit.handle);(hits[id]??=[]).push({a,sign});}
 }
 return {lengthM:lane.lengthM,minRadiusM:Math.min(...lane.edges.map(v=>v.radius??1e9)),sweeps:c*2,hits:Object.fromEntries(Object.entries(hits).map(([id,list])=>[id,{frames:list.length,first:list[0],last:list.at(-1)}]))};
}
const stockRoute=compileFixedRailLane("main",pines.edges,.16,6,0),current=railFrame(stockRoute.at(stockRoute.lengthM));
const pinHit=world.intersectionWithShape(center(current),current.q,shape);
assert.equal(ids.get(pinHit?.handle),"plots.plants[490]");
const A=stockRoute.at(0),C0=b.ports[1],C={position:C0.position,tangent:C0.tangent};
const unit=t=>t.map(v=>v/Math.hypot(...t));
const make=(tag,M,angle,ha,hb,hc,hd)=>{const a=A.position,c=C.position,U=unit(A.tangent),V=unit(C.tangent),T=unit([Math.sin(angle),.122,Math.cos(angle)]);
const vec=(x,v,s)=>x.map((u,i)=>u+s*v[i]);
return [{id:"m02.return.pine-alt."+tag+".first",points:[a,vec(a,U,ha),vec(M,T,-hb),M]},{id:"m02.return.pine-alt."+tag+".second",points:[M,vec(M,T,hc),vec(c,V,-hd),c]}];};
const trials=[
 ["east-skim",[126.37,10.04,217.12],.23,1.5,1.54,4.2,4.25],
 ["east-arc",[126.64,10.06,217.4],.15,1.55,1.60,4.0,4.28],
 ["east-long",[126.76,10.13,218],.04,1.80,1.78,4.2,4.36],
 ["east-late-west",[126.44,10.08,217.7],.22,1.62,1.70,4.40,4.58],
 ["west-skim",[123.76,10.03,217.15],-.29,1.70,1.64,4.18,3.31],
];
const results=trials.map(([id,...cfg])=>{const edges=make(id,...cfg);try{return{id,edges,proof:test(edges)}}catch(error){return{id,result:"HOLD radius or grade",detail:String(error.message)}}});

// Six signed curvature families, same external two pinned poses. This
// evaluates genuinely different turn sequences, not randomized control edits.
const mod=x=>(x%(2*Math.PI)+2*Math.PI)%(2*Math.PI), yaw=t=>Math.atan2(t[2],t[0]),inAngle=yaw(A.tangent),outAngle=yaw(C.tangent);
const dx=C.position[0]-A.position[0],dz=C.position[2]-A.position[2],bearing=Math.atan2(dz,dx);
const formulas={
 LSL:(a,b,d)=>{const p2=2+d*d-2*Math.cos(a-b)+2*d*(Math.sin(a)-Math.sin(b)),t=Math.atan2(Math.cos(b)-Math.cos(a),d+Math.sin(a)-Math.sin(b));return p2<0?null:[mod(-a+t),Math.sqrt(p2),mod(b-t)]},
 RSR:(a,b,d)=>{const p2=2+d*d-2*Math.cos(a-b)+2*d*(-Math.sin(a)+Math.sin(b)),t=Math.atan2(Math.cos(a)-Math.cos(b),d-Math.sin(a)+Math.sin(b));return p2<0?null:[mod(a-t),Math.sqrt(p2),mod(-b+t)]},
 LSR:(a,b,d)=>{const p2=-2+d*d+2*Math.cos(a-b)+2*d*(Math.sin(a)+Math.sin(b));if(p2<0)return null;const p=Math.sqrt(p2),t=Math.atan2(-Math.cos(a)-Math.cos(b),d+Math.sin(a)+Math.sin(b))-Math.atan2(-2,p);return [mod(-a+t),p,mod(-b+t)]},
 RSL:(a,b,d)=>{const p2=d*d-2+2*Math.cos(a-b)-2*d*(Math.sin(a)+Math.sin(b));if(p2<0)return null;const p=Math.sqrt(p2),t=Math.atan2(Math.cos(a)+Math.cos(b),d-Math.sin(a)-Math.sin(b))-Math.atan2(2,p);return [mod(a-t),p,mod(b-t)]},
 RLR:(a,b,d)=>{const z=(6-d*d+2*Math.cos(a-b)+2*d*(Math.sin(a)-Math.sin(b)))/8;if(Math.abs(z)>1)return null;const p=mod(2*Math.PI-Math.acos(z)),t=mod(a-Math.atan2(Math.cos(a)-Math.cos(b),d-Math.sin(a)+Math.sin(b))+p/2);return [t,p,mod(a-b-t+p)]},
 LRL:(a,b,d)=>{const z=(6-d*d+2*Math.cos(a-b)+2*d*(-Math.sin(a)+Math.sin(b)))/8;if(Math.abs(z)>1)return null;const p=mod(2*Math.PI-Math.acos(z)),t=mod(-a-Math.atan2(Math.cos(a)-Math.cos(b),d+Math.sin(a)-Math.sin(b))+p/2);return [t,p,mod(b-a-t+p)]},
};
const grade=t=>t[1]/Math.hypot(t[0],t[2]),rh=grade(A.tangent),th=grade(C.tangent),flat=[];
for(const r of [6.15,6.55,7.0])for(const [kind,fun] of Object.entries(formulas)){
 const f=fun(mod(inAngle-bearing),mod(outAngle-bearing),Math.hypot(dx,dz)/r);if(!f)continue;
 const lens=f.map(x=>x*r),length=lens.reduce((s,x)=>s+x,0);
 if(length>23.5){flat.push({r,kind,length,result:"HOLD route leaves confined redevelopment scale"});continue;}
 if(lens.some(p=>p<1.05)){flat.push({r,kind,length,result:"HOLD sub-metre inner component"});continue;}
 const height=s=>{const t=s/length,[a,b]=[A.position[1],C.position[1]];
 return [(2*t**3-3*t*t+1)*a+(-2*t**3+3*t*t)*b+length*((t**3-2*t*t+t)*rh+(t**3-t*t)*th),((6*t*t-6*t)*a+(-6*t*t+6*t)*b)/length+(3*t*t-4*t+1)*rh+(3*t*t-2*t)*th];};
 let X=A.position[0],Z=A.position[2],Y=inAngle,dist=0,edges=[];
 for(let i=0;i<3;i++){
  const tag=kind[i],sign=tag==="L"?1:tag==="R"?-1:0,n=Math.ceil(lens[i]/(r*1.25)),q=lens[i]/n;
  for(let j=0;j<n;j++){
   const a=Y,b=Y+sign*q/r,x=X,z=Z;
   X=sign?X+(Math.sin(b)-Math.sin(a))*r/sign:X+q*Math.cos(a);
   Z=sign?Z-(Math.cos(b)-Math.cos(a))*r/sign:Z+q*Math.sin(a);
   const K=sign?4*r*Math.tan(q/r/4)/3:q/3,[ya,ga]=height(dist),[yb,gb]=height(dist+q);
   edges.push({id:"m02.return.pine-db."+r+"."+kind.toLowerCase()+"."+i+"."+j,points:[[x,ya,z],[x+K*Math.cos(a),ya+K*ga,z+K*Math.sin(a)],[X-K*Math.cos(b),yb-K*gb,Z-K*Math.sin(b)],[X,yb,Z]]});
   Y=b;dist+=q;
  }
 }
 if(Math.hypot(X-C.position[0],Z-C.position[2])>.001)throw Error("Dubins formula endpoint "+kind);
 try{flat.push({kind,r,length,proof:test(edges),edges});}catch(e){flat.push({kind,r,length,result:"HOLD unchanged rail constraints",e:e.message});}
}
const inputNoCover={roofAndTerrain:"NOT RUN; this fixture only tests immutable trees/stone and occupied carrier shell, not a complete civil pass"};
console.log(JSON.stringify({scope:"existing pine-side mouth itself contacts old seeded tree: exact two-mouth retention is impossible for a pass through this pose; alternatives retain outer pair only.",sources:{terrain:sha(field),pine:sha(pre),shortBore:sha(bore)},existingMouth:{xyz:current.p.toArray(),tree:ids.get(pinHit?.handle),oldTreeIntersection:true},original:test([...pines.edges,...b.edges]),alternatives:results,curvatureFamilies:flat,otherGuards:inputNoCover},null,2));
world.free();
}finally{await v.close()}
