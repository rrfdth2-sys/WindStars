/** South Saddle–Silver: exact old terrain subtraction, structural shell and
 * physical candidate proof. No default-world registration or runtime activation.
 * Reuses the same rail/support/collision contracts as prior Forge construction. */
import assert from "node:assert/strict";
import * as T from "three";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {dirname,join} from "node:path";
import {createRequire} from "node:module";
import {createServer} from "vite";
const [districtPath,steelPath,out]=process.argv.slice(2),S=JSON.parse(read(steelPath)),D=JSON.parse(read(districtPath)),
 sha=(x)=>createHash("sha256").update(x).digest("hex"),
 content=(s)=>"studio/examples/m02/"+s+".json",
 source=(s)=>JSON.parse(read(content(s))),fn=(s)=>"/src/"+s+".ts",
 auth=source("ridge-link.candidate"),outer=source("silver-saddle-early-west.candidate"),
 stock=JSON.parse(read("src/world/plots.json"));
assert.equal(sha(read(districtPath)),S.terrain);
assert.equal(sha(read(content("silver-saddle-early-west.candidate"))),S.toGeometry);
assert.equal(sha(read(content("ridge-link.candidate"))),"d56f747bc5aaaae62b720e12dc212d2d62d108e5c8c6fba9d820e338d67a0584");
assert.equal(S.from,auth.externalPort.id);
assert.equal(S.to,"m02.silver-saddle.early-west.01.end");
assert.equal(S.productionAuthorized,false);
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:"creekwind",start:D.find(x=>x.id==="creekwind").start})};
const srv=await createServer({configFile:false,logLevel:"error",appType:"custom",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false",
 "import.meta.env.VITE_WS_M02_RETURN_SAMPLE":JSON.stringify("1")}});
const use=async(n)=>srv.ssrLoadModule(fn(n)),id="m02.saddle-silver.intertie";
function save(s,object){write(out+"."+s+".json",JSON.stringify(object,null,2)+"\n",{flag:"wx"});}
try{
 const [{height,path,reserved,mountLocalTerrainOpenings},{cellAt},{waters},{mouth,plotsClear},
 {Physics},{compileFixedRailLane},{railFrame},{prepareReturnTerrainParts},{prepareReturnMeshes,mountReturnMeshes},
 {makePortalCuts}] = await Promise.all(["land","cartography/cells","cartography/water/map","world/strata","physics",
 "cartography/rail-line","cartography/rail-volume","cartography/m02-return-cut-contract","cartography/m02-return-shared-mesh"]
 .map(use).concat(srv.ssrLoadModule("/studio/forge/m02-portal-cuts.ts")));
 const R=(await srv.ssrLoadModule(es)).default;await R.init();
 const lane=compileFixedRailLane("main",S.edges,.16,6,3.6),len=lane.lengthM,split=lane.edges[S.innerSplitIndex-1].s1;
 const V=T.Vector3,down=new V(0,-1,0),up=new V(0,1,0);
 const f=s=>railFrame(lane.at(Math.min(len,Math.max(0,s)))),datum=(s,l,h)=>{const q=f(s);return q.p.clone().addScaledVector(q.right,l).addScaledVector(q.u,h)};
 const surface=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b;
   const A=height(a,b),B=height(a,b+1),C=height(a+1,b),D=height(a+1,b+1);
   return u+v<=1?A+(C-A)*u+(B-A)*v:D+(B-D)*(1-u)+(C-D)*(1-v);};
 const plants=stock.plants.map(([x,z,s],i)=>[i===398?-50.8922:x,i===398?-53.10512:z,1.28*s+.25,"tree."+i]),
   rock=stock.stones.map(([x,z,s],i)=>[x,z,.85*s+.30,"rock."+i]),
   objects=[...plants,...rock].filter(([x,z])=>x>=-139&&x<=-93&&z>=-157&&z<=-40&&!plotsClear(x,z));
 const obstacles=(x,z,extra=0)=>objects.find(([a,b,r])=>Math.hypot(x-a,z-b)<r+extra)?.[3];
 const protect=(x,z)=>path(x,z)<1.24?"old road":mouth(x,z)||cellAt(x,z)?.open?"existing entrance":reserved(x,z,.12)?"legacy protected plot":
   obstacles(x,z,.04)??(waters.surface(x,z,10.35)?"S4 water":null);
 const sample=(s)=>{
    const row=Array.from({length:9},(_,i)=>datum(s,-1.64+.41*i,0));
    const dy=row.map(q=>surface(q.x,q.z)-q.y);
    return {s,range:[Math.min(...dy),Math.max(...dy)],cover:dy[4],mid:row[4].toArray()};
 };
 const n=Math.ceil(len/.16),spacing=len/n,profile=Array.from({length:n+1},(_,i)=>sample(i*spacing));
 let included=profile.map(q=>q.range[1]>.11&&q.range[0]<3.15);
 const portalRows=profile.filter((q,i)=>included[i]);
 assert(portalRows.length>0);
 const regions=[];
 for(let i=0;i<=n;i++)if(included[i]){
    if(!regions.length||regions.at(-1)[1]<i-1)regions.push([i,i]);else regions.at(-1)[1]=i;
 }
 const ranges=regions.map(([i,j])=>[Math.max(0,(i-5)*spacing),Math.min(len,(j+5)*spacing)]);
 const xz=q=>[q.x,q.z],quads=ranges.flatMap(([s,e])=>{
    const n=Math.ceil((e-s)/.65);
    return Array.from({length:n},(_,i)=>{
      const a=s+(e-s)*i/n,b=s+(e-s)*(i+1)/n;
      return [xz(datum(a,-1.77,0)),xz(datum(a,1.77,0)),xz(datum(b,1.77,0)),xz(datum(b,-1.77,0))];
    });
 });
 const proof={laneM:len,split,ranges,firstPortal:portalRows[0],lastPortal:portalRows.at(-1),quadCount:quads.length};
 let hit;
 try {
  hit=makePortalCuts(quads,height,(x,z)=>{
    const why=protect(x,z);
    if(why)throw Error(JSON.stringify({why,x,z,localNativeSurface:surface(x,z)}));
    return false;
  });
 } catch(e){save("portal-hold",{...proof,status:"HOLD",reason:e.message});throw e;}
 const cutProof=prepareReturnTerrainParts([{owner:id+".portals",cuts:hit.cuts}],height);
 assert(cutProof.cells===hit.cuts.length&&cutProof.maxY<1e-7);
 const points=hit.cuts.flatMap(r=>r.replaceWith),positions=[],indices=[];
 for(const t of points){let k=positions.length/3;positions.push(...t.flat());indices.push(k,k+1,k+2);}
 const cutMesh={id:id+".untouched-original-plane",positions,indices,color:0x5b6559};
 const old=new Physics();
 const ways=[];
 // Original entrances, vulnerable dry path fringes and cave roof landmarks
 // are queried in the same native terrain builder before and after. A cut
 // over an existing mouth or wet/old road is never substituted.
 for(let z=-151;z<=-45;z+=1)for(let x=-133;x<=-95;x+=.5){
   if(path(x,z)>1.24&&!mouth(x,z)&&!cellAt(x,z)?.open)continue;
   ways.push({x,z,p:[x,surface(x,z),z],mouth:mouth(x,z)});
 }
 if(!ways.length)throw Error("legacy witness absent");
 const oldCast=(P,p)=>{
    P.stream(new V(p[0],p[1],p[2]));P.capsule.setEnabled(false);P.world.updateSceneQueries();
    const origin=new V(p[0],p[1]+.75,p[2]);
    const c=P.world.castRay(new R.Ray(origin,down),1.5,true);
    return c?.timeOfImpact??null;
 };
 for(const a of ways)a.before=oldCast(old,a.p);
 old.world.free();
 mountLocalTerrainOpenings(hit.cuts.map(q=>[...q.cell,q.triangleIndex]));
 const geom=[],P=new Physics(),w=P.world,scene=new T.Scene();
 mountReturnMeshes(scene,w,prepareReturnMeshes([cutMesh]),true);
 let changed=0;
 for(const a of ways){
    const after=oldCast(P,a.p);
    if((a.before==null)!=(after==null)||a.before!=null&&Math.abs(a.before-after)>.00015)changed++;
 }
 assert.equal(changed,0,"new terrain breaks old entrances or dry paths");
 // Continuous visible matching foundation and portal wall/roof surfaces.
 function put(name,color,rows){
    const positions=rows.flatMap(a=>a.flatMap(v=>v.toArray())),indices=[];
    for(let i=1;i<rows.length;i++){const a=(i-1)*4,b=i*4;
       for(let k=0;k<4;k++){const j=(k+1)%4;indices.push(a+k,b+k,a+j,a+j,b+k,b+j);}}
    const z=(rows.length-1)*4;indices.push(0,1,2,0,2,3,z,z+2,z+1,z,z+3,z+2);
    return {id:id+"."+name,color,positions,indices};
 }
 function strip(name,a,b,l,r,bot,top,color){
    const m=Math.ceil((b-a)/.20),xy=(s)=>[datum(s,l,bot),datum(s,r,bot),datum(s,r,top),datum(s,l,top)];
    geom.push(put(name,color,Array.from({length:m+1},(_,i)=>xy(a+(b-a)*i/m))));
 }
 for(const [i,[a,b]] of [[0,split],[split,len]].entries()){
    strip("formation."+i,a,b,-1.175,1.175,-.155,-.04,0x75634e);
    strip("girder."+i+".left",a,b,-.89,-.68,-.43,-.13,0x64513d);
    strip("girder."+i+".right",a,b,.68,.89,-.43,-.13,0x64513d);
 }
 for(const [i,[a,b]] of ranges.entries()){
    const n=Math.ceil((b-a)/.23),wall=(sign)=>Array.from({length:n+1},(_,j)=>{
      const s=a+(b-a)*j/n,inside=datum(s,1.425*sign,-.52),outside=datum(s,1.78*sign,-.66),
       h=Math.max(.24,Math.min(3.50,surface(outside.x,outside.z)-outside.y+.58));
      return [inside,outside,outside.clone().addScaledVector(up,h),inside.clone().addScaledVector(up,h)];
    });
    geom.push(put("portal."+i+".left",0x67685e,wall(-1)),put("portal."+i+".right",0x67685e,wall(1)));
 }
 const footing=[],place=s=>{
    const a=[-.76,.76].map(l=>[-.23,.23].flatMap(x=>[-.21,.21].map(z=>{
        const q=datum(s,l,-.59).addScaledVector(f(s).f,x).addScaledVector(f(s).right,z);
        return {q,h:surface(q.x,q.z)};
    })));
    if(a.flat().some(({q,h})=>protect(q.x,q.z)||h>q.y-.085||q.y-h>12||
     (cellAt(q.x,q.z)&&h-(cellAt(q.x,q.z).floor(q.x,q.z)+cellAt(q.x,q.z).height)<.75)))return null;
    return a;
 };
 let i=0;
 // Looser span points are accepted only through physically braced panels.
 // Every actual footing must remain outside existing roads and root reserves.
 const elevated=[];
 for(let i=0;i<=n;i++){
    if(profile[i].range[1]<-.725){if(!elevated.length||elevated.at(-1)[1]<i-1)elevated.push([i,i]);else elevated.at(-1)[1]=i;}
 }
 const raised=[];
 for(const [a,b] of elevated){
    if((b-a)*spacing<.7)continue;
    const A=a*spacing,B=b*spacing,pool=[];
    for(let s=A;s<=B+.0001;s+=.21){const q=place(s);if(q)pool.push({s,q});}
    if(!pool.length)throw Error("HOLD no structurally valid foot in elevated section "+JSON.stringify([A,B]));
    const best=new Float64Array(pool.length).fill(Infinity),prev=new Int32Array(pool.length).fill(-1);
    for(let i=0;i<pool.length;i++){
      if(pool[i].s-A<5.2)best[i]=1+(pool[i].s-A)**2*.025;
      for(let j=0;j<i;j++){
        const d=pool[i].s-pool[j].s;
        if(d<1.55||d>10.8)continue;
        const v=best[j]+1+Math.max(0,(d-6.5)**2)*.023;
        if(v<best[i]){best[i]=v;prev[i]=j;}
      }
    }
    let j=-1,q=Infinity;
    for(let i=0;i<pool.length;i++)if(B-pool[i].s<5.2){
       const v=best[i]+(pool[i].s-B)**2*.025;if(v<q){q=v;j=i;}
    }
    if(j<0)throw Error("HOLD incomplete original-earth footing chain "+JSON.stringify({A,B,first:pool[0]?.s,last:pool.at(-1)?.s}));
    const chain=[];for(;j>=0;j=prev[j])chain.unshift(pool[j]);
    raised.push(chain);
 }
 const c4=arr=>arr.reduce((a,b)=>a.add(b),new V()).multiplyScalar(1/arr.length);
 function brace(a,b,name){
    const d=b.clone().sub(a),x=d.clone().normalize(),z=x.clone().cross(up).normalize(),y=z.clone().cross(x).normalize();
    if(d.length()<.22||d.length()>6.2||z.lengthSq()<.05)throw Error("invalid real brace "+name);
    const xy=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>p.clone().addScaledVector(z,.081*u).addScaledVector(y,.065*v));
    geom.push(put(name,0x645640,[xy(a.clone().addScaledVector(x,-.045)),xy(b.clone().addScaledVector(x,.045))]));
 }
 for(const chain of raised){
    for(const [j,{s,q}] of chain.entries()){
       const walls=q.map(u=>[u[0],u[2],u[3],u[1]]);
       const ends=walls.map((arr,k)=>{
          const foot=arr.map(({q,h})=>new V(q.x,h-.045,q.z)),top=arr.map(({q})=>q);
          geom.push(put("foot."+i+"."+k,0x625745,[foot,top]));
          footing.push({post:"foot."+i+"."+k,top:"cross."+i,s,foot:foot.map(x=>x.toArray()),head:top.map(x=>x.toArray())});
          return [c4(foot),c4(top)];
       });
       strip("cross."+i,Math.max(0,s-.34),Math.min(len,s+.34),-1.20,1.20,-.615,-.41,0x67543e);
       const h=Math.min(...ends.map(([a,b])=>b.y-a.y));
       if(h>1.4){
          const count=Math.ceil(h/3.2);
          for(let n=0;n<count;n++)for(const k of [0,1]){
             const t0=(n+.095)/count,t1=(n+.91)/count;
             brace(ends[k][0].clone().lerp(ends[k][1],t0),ends[1-k][0].clone().lerp(ends[1-k][1],t1),"post-brace."+i+"."+n+"."+k);
          }
       }
       if(j>0){
          const a=chain[j-1].s,m=Math.ceil((s-a)/3.20);
          for(const side of [-.79,.79])for(let k=0;k<m;k++){
             const x=a+(s-a)*k/m,y=a+(s-a)*(k+1)/m,name=[i,k,side>0?1:0].join(".");
             brace(datum(x,side,-.995),datum(y,side,-.995),"truss.lower."+name);
             brace(datum(x,side,k%2?-.995:-.35),datum(y,side,k%2?-.35:-.995),"truss.web."+name);
          }
       }
       i++;
    }
 }
 const cov=mountReturnMeshes(scene,w,prepareReturnMeshes(geom),true);
 function query(p,s,geometry){
    P.stream(f(s).p);P.capsule.setEnabled(false);w.updateSceneQueries();
    return w.castRay(new R.Ray(new V(...p).addScaledVector(up,geometry?.41:.20),down),geometry?.27:.26,true,
        undefined,undefined,undefined,undefined,c=>geometry?geometry.handle===c.handle:[...P.chunks.values()].some(a=>a[0]?.handle===c.handle));
 }
 for(const b of footing){
   for(const p of b.foot){const q=query(p,b.s,null);assert(q&&q.timeOfImpact>.10&&q.timeOfImpact<.197,JSON.stringify({toe:b.post,p,hit:q?.timeOfImpact}));}
   for(const p of b.head){const q=query(p,b.s,cov.colliders.get(id+"."+b.top));assert(q&&q.timeOfImpact>.172&&q.timeOfImpact<.25,JSON.stringify({bearing:b.top,p,hit:q?.timeOfImpact}));}
 }
 let pr=0;const body=new R.Cuboid(1.70,1.104,1.145),bound=s=>({q:f(s).q,p:datum(s,0,1.456)});
 const names=new Map([...cov.colliders].map(([id,c])=>[c.handle,id]));
 const hits=[];
 for(let s=1.75;s<len-1.75;s+=.068){
    P.stream(f(s).p);P.capsule.setEnabled(false);w.updateSceneQueries();
    const a=bound(s),b=bound(s+.146);
    const q=w.castShape(a.p,a.q,b.p.clone().sub(a.p),body,.022,1,true)||w.intersectionWithShape(b.p,b.q,body);
    if(q){const c=q.collider??q;hits.push({s,id:names.get(c.handle)??"legacy-terrain",t:c.translation()});}
    pr++;
 }
 const receipt={schema:"windstars.m02.saddle-silver.native-civil.v1",...proof,portalCuts:hit.cuts.length,removedM2:hit.removedM2,
  oldPlaneErrorM:cutProof.maxY,originalRemainders:cutProof.replacementTriangles,oldProtectionChecks:hit.probes,
  oldRoadAndEntranceRays:ways.length,changed,bridgeGroups:raised.map(s=>s.map(x=>x.s)),realFootings:footing.length,
  footholdProbes:footing.length*8,loadedCivilSweeps:pr,loadedCivilHits:hits.length,examples:hits.slice(0,14),
  render:"Shared Float32 render/collider geometry mounted offscreen; production Web NOT RUN",android:"NOT RUN",
  joinedSteel:"NOT RUN",traffic:"NOT RUN",productionAuthorized:false};
 save("civil",receipt);
 if(hits.length)throw Error("loaded civil envelope failed "+JSON.stringify(hits.slice(0,18)));
 write(out+".geometry.json",JSON.stringify({schema:"windstars.m02.saddle-silver.civil.v1",source:sha(read(steelPath)),len,split,cuts:hit.cuts,
   meshes:[cutMesh,...geom],footing,ports:[S.from,S.to],authorized:false})+"\n",{flag:"wx"});
 console.log(JSON.stringify(receipt));w.free();
}finally{await srv.close();}
