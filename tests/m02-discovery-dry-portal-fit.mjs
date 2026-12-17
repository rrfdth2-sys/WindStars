import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';import {dirname,join} from 'node:path';
globalThis.document={createElement(){return {getContext(){return {createRadialGradient(){return {addColorStop(){}}}, fillRect(){}}}}}};
globalThis.location={origin:'https://appassets.androidplatform.net',pathname:'/index.html',href:'https://appassets.androidplatform.net/index.html',search:'',hash:''};
const rp=join(dirname(createRequire(import.meta.url).resolve('@dimforge/rapier3d-compat')),'rapier.es.js');
const s=await createServer({configFile:'vite.m02-world.config.ts',mode:'production',resolve:{alias:{'@dimforge/rapier3d-compat':rp}},appType:'custom',logLevel:'error',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const R=(await s.ssrLoadModule(rp)).default;
 await R.init();const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),canvas={dataset:{}};
 const {Physics}=await s.ssrLoadModule('/src/physics.ts'),{excavation}=await s.ssrLoadModule('/src/cartography/excavation.ts');
 const {cellAt}=await s.ssrLoadModule('/src/cartography/cells.ts'),{waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
 const {atmosphere}=await s.ssrLoadModule('/src/sky.ts');atmosphere(scene);
 const phys=new Physics(),shells=[];
 const real=phys.shell.bind(phys);phys.shell=(vertices,indices,x,guard)=>{
  const before=phys.world.colliders.len();real(vertices,indices,x,guard);
  const c=[];phys.world.forEachCollider(v=>c.push(v));
  assert(c.length===before+1);shells.push({vertices,indices,x,c:c.at(-1)});
 };
 excavation(scene,phys);phys.shell=real;phys.world.updateSceneQueries();
 const V=T.Vector3,Q=T.Quaternion,shape=phys.capsule.shape,eye=.94;
 const down=new V(0,-1,0);
 const rows=[];
 for(let x=-89.7;x<=-85.6;x+=.3)for(let z=-159;z<=-154.4;z+=.23){
  const cell=cellAt(x,z),o=new V(x,-25,z),r=new R.Ray(o,down);
  const hit=phys.world.castRay(r,6,true,undefined,undefined,phys.capsule);
  rows.push({x,z,old:cell?.id??null,y:hit?o.y-hit.timeOfImpact:null,wet:!!waters.sample({x,y:-25.49,z},0)});
 }
 const point={x:-66,y:-24.089634229872658,z:-160};
 const hit=phys.world.castShape(new V(-88,-26+eye,-158),new Q(),new V(0,.18,4),shape,.022,1,true,undefined,undefined,phys.capsule);
 const {mountSealedDiscovery}=await s.ssrLoadModule('/src/cartography/m02-discovery-sealed.ts');
 const oldCount=phys.world.colliders.len(),host={scene,phys,canvas:{dataset:{}}};mountSealedDiscovery(host);
 const {compileFixedRailLane}=await s.ssrLoadModule('/src/cartography/rail-line.ts');
 const {railFrame}=await s.ssrLoadModule('/src/cartography/rail-volume.ts');
 const recipe=JSON.parse(readFileSync('studio/examples/m02/underground-discovery.sealed.json'));
 const lane=compileFixedRailLane("main",recipe.edges,.18,5,3.2,25);
 const {createHash}=await import('node:crypto'),sha=b=>createHash('sha256').update(b).digest('hex');
 const rock=scene.getObjectByName("network/rock");
 const pin=()=>sha(Buffer.from(rock.geometry.attributes.position.array.buffer));
 const rockBefore=pin(), structure=[],safeOld=[[-88,-26,-158],[-89,-26,-159],[-86,-26,-158]];
 const sampleOld=()=>safeOld.map(([x,y,z])=>{
  const ray=new R.Ray(new V(x,y+.6,z),new V(0,-1,0)),floor=phys.world.castRay(ray,2,true,undefined,undefined,phys.capsule);
  const a=cellAt(x,z),wet=waters.sample({x,y:y+.6,z},0);
  return [floor?.timeOfImpact,a?.id,a?.layer,wet?.body.id??null];
 });
 const baseline=sampleOld();
 const collider=(id,p,q,size)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(...size),new T.MeshLambertMaterial({color:0x55585c}));
  mesh.name=id;mesh.position.copy(p);mesh.quaternion.copy(q);scene.add(mesh);
  const c=phys.world.createCollider(R.ColliderDesc.cuboid(...size.map(n=>n/2)).setTranslation(...p.toArray()).setRotation(q));
  structure.push({id,c,p:p.toArray(),q:q.toArray(),size});return c;
 };
 const up=new V(0,1,0),steps=[];const path=[[-88,-26,-157],[-87,-25.88146313527583,-156],[-86,-25.7695213839072,-155],[-85,-25.664632431965376,-154],[-84,-25.60156995320735,-154],[-83,-25.533115926474224,-154],[-82,-25.46146372026172,-154],[-81,-25.387962285233208,-154],[-80,-25.313489180086968,-154],[-79,-25.23866480228867,-154],[-78,-25.160188296212137,-155],[-77,-25.08188177133802,-155],[-76,-25.004508819739154,-155],[-75,-24.911703742430813,-156],[-74,-24.8331884050465,-156],[-73,-24.732942428376226,-157],[-72,-24.653973144996623,-157],[-71,-24.54860547737229,-158],[-70,-24.443897242248696,-159],[-69,-24.36093431278217,-159],[-68,-24.280883437339288,-159],[-67,-24.209658965520664,-159],[-66,-24.089634229872658,-160]].map(p=>new V(...p));
 const last=path.at(-1),a=path.at(-2),f=last.clone().sub(a).setY(0).normalize(),right=f.clone().cross(up);
 const q=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f,up,right));
 // Platform remains outside the continuous rail shell. Bearing extends in
 // the rock below its wheel and hull envelopes into the verified invert.
 const place=(id,x,y,z,size)=>collider(id,last.clone().addScaledVector(f,x).addScaledVector(up,y).addScaledVector(right,z),q,size);
 const deck=place("pad",0,-.115,0,[1.55,.23,1.58]);
 const bearing=place("continuous-seat",0,-.32,0,[1.53,.24,1.55]);
 const f0=railFrame(lane.at(114.6));
 const anchor=f0.p.clone().addScaledVector(f0.u,-.68);
 const under=last.clone().addScaledVector(up,-.77),span=anchor.clone().sub(under),backLen=span.length();
 const bq=new Q().setFromUnitVectors(new V(1,0,0),span.normalize()), foot=collider("socket-backing",under.clone().lerp(anchor,.5),bq,[backLen+.38,.55,1.32]);
 // Closed end + sides. Approach remains through the back edge only.
 for(const d of [-1,1]){
  place("handrail",0,.57,.75*d,[1.56,1.14,.10]);
 }
 place("rail-cap-no-boarding",.73,.72,0,[.12,1.44,1.58]);
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],edge=b.clone().sub(a),dir=edge.clone().normalize();
  const across=dir.clone().cross(up).normalize(),u=across.clone().cross(dir),rot=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(dir,u,across));
  const mid=a.clone().lerp(b,.5),len=edge.length();
  collider("dry-tail-floor",mid.clone().addScaledVector(u,-.14),rot,[len+.20,.28,1.22]);
  collider("dry-tail-rock-seat",mid.clone().addScaledVector(u,-.44),rot,[len+.25,.35,1.55]);
  for(let j=0;j<8;j++)steps.push(a.clone().lerp(b,j/8));
 }
 steps.push(last);
 // Opt-in test cuts an opening only in the coplanar eight selected wall
 // triangles. Old geometry, water, identity and positions outside stay put.
 const g=rock.geometry, p=g.attributes.position, idx=g.index;
 const shell=shells.find(x=>x.x===0&&x.vertices.length===p.array.length&&x.indices.length===idx.count);
 assert(shell&&shell.indices.every((v,i)=>v===idx.getX(i))&&shell.vertices.every((v,i)=>Math.fround(v)===p.array[i]));
 const v=shell.vertices.slice(), indices=[],L=-87.85,H=-86.15,B=-26,TIP=-23.65;
 const clip=(poly,at,axis,above)=>{
  const a=[];for(let i=0;i<poly.length;i++){
   const u=poly[i],w=poly[(i+1)%poly.length],du=(u[axis]-at)*(above?1:-1),dw=(w[axis]-at)*(above?1:-1);
   if(du>=0)a.push(u);
   if((du<0)!==(dw<0))a.push(u.map((x,j)=>x+(w[j]-x)*du/(du-dw)));
  }return a;
 };
 let modified=0,untouched=0,removedArea=0;
 const area=tri=>new V(...tri[1]).sub(new V(...tri[0])).cross(new V(...tri[2]).sub(new V(...tri[0]))).length()/2;
 for(let i=0;i<shell.indices.length;i+=3){
  const ids=shell.indices.slice(i,i+3),tri=ids.map(j=>v.slice(j*3,j*3+3));
  const has=tri.every(t=>Math.abs(t[2]+156)<1e-6)&&Math.min(...tri.map(t=>t[0]))<H&&Math.max(...tri.map(t=>t[0]))>L&&
    Math.min(...tri.map(t=>t[1]))<TIP&&Math.max(...tri.map(t=>t[1]))>B;
  if(!has){indices.push(...ids);untouched++;continue;}
  const mid=clip(clip(tri,L,0,true),H,0,false),polys=[clip(tri,L,0,false),clip(tri,H,0,true),clip(mid,B,1,false),clip(mid,TIP,1,true)];
  let kept=0;
  for(const poly of polys)for(let j=1;j+1<poly.length;j++){
   const t=[poly[0],poly[j],poly[j+1]],a=area(t);if(a<1e-10)continue;
   kept+=a;const n=v.length/3;v.push(...t.flat());indices.push(n,n+1,n+2);
  }
  modified++;removedArea+=area(tri)-kept;
 }
 assert(modified===4&&untouched===idx.count/3-4&&Math.abs(removedArea-(H-L)*(TIP-B))<1e-5,JSON.stringify({modified,untouched,removedArea}));
 phys.world.removeCollider(shell.c,false);real(v,indices,0,false);
 // A no-hit line cannot be fabricated by excluding the old collider.
 // Both rock jambs sit on the old floor datum and carry the spanning lintel.
 for(const x of [L-.10,H+.10])collider("rock-jamb",new V(x,(B+TIP)/2,-156),new Q(),[.20,TIP-B,.43]);
 collider("rock-lintel",new V((L+H)/2,TIP+.145,-156),new Q(),[H-L+.40,.29,.43]);
 phys.world.updateSceneQueries();
 assert.deepEqual(sampleOld(),baseline);
 const footer=(o,max,filter)=>phys.world.castRay(new R.Ray(o,down),max,true,undefined,undefined,phys.capsule,undefined,filter);
 let floors=0,maxFloorError=0,casts=0;const measured=[];
 for(const p of steps){
  const h=footer(p.clone().addScaledVector(up,.45),.65);
  assert(h,JSON.stringify({missing:p.toArray()}));assert(Math.abs(h.timeOfImpact-.45)<.07,JSON.stringify({p:p.toArray(),y:h.timeOfImpact}));
  measured.push(p.clone().addScaledVector(up,.45-h.timeOfImpact));
  floors++;maxFloorError=Math.max(maxFloorError,Math.abs(h.timeOfImpact-.45));
 }
 const intersects=(a,b,filter)=>phys.world.castShape(a,new Q(),b.clone().sub(a),shape,.022,1,true,undefined,undefined,phys.capsule,undefined,filter);
 for(const chain of [measured,[...measured].reverse()])for(let i=1;i<chain.length;i++){
  const a=chain[i-1].clone().addScaledVector(up,.95),b=chain[i].clone().addScaledVector(up,.95);
  const contact=intersects(a,b);assert(!contact,JSON.stringify({i,a:a.toArray(),hit:structure.find(s=>s.c.handle===contact?.collider.handle)?.id}));casts++;
 }
 const c=last.clone().addScaledVector(up,.92);
 const guards=[];
 for(const [d,kind] of [[right,'handrail'],[right.clone().negate(),'handrail'],[f,'rail-cap-no-boarding']]){
  const h=intersects(c,c.clone().addScaledVector(d,1.2));
  assert(h,'unprotected platform edge');
  const guarded=intersects(c,c.clone().addScaledVector(d,1.2),col=>structure.some(s=>s.c.handle===col.handle&&s.id===kind));
  assert(guarded,'guard footprint missed');
  guards.push({kind,actualFirst:structure.find(s=>s.c.handle===h.collider.handle)?.id??'existing rock',toi:h.time_of_impact});
 }
 const existing=c=>!structure.some(q=>q.c.handle===c.handle)&&c.handle!==phys.capsule.handle;
 const rockSeat=phys.world.intersectionWithShape(anchor,new Q(),new R.Cuboid(.16,.21,.23),undefined,undefined,phys.capsule,undefined,existing);
 const socketSeat=phys.world.intersectionWithShape(anchor,new Q(),new R.Cuboid(.16,.21,.23),undefined,undefined,phys.capsule,undefined,c=>c.handle===foot.handle);
 assert(rockSeat&&socketSeat,'socket fails to meet existing tunnel footing');
 const shoe=footer(last.clone().addScaledVector(up,-.24),1.4,c=>c.handle===bearing.handle);
 const seat=footer(last.clone().addScaledVector(up,-.55),1.4,c=>c.handle===foot.handle);
 assert(shoe&&seat);
 let noRailConflict=0;
 for(let m=106;m<=120;m+=.115){
  const f=railFrame(lane.at(m)),src=f.p.clone().addScaledVector(f.u,1.456);
  const cap=new R.Cuboid(1.70,1.104,1.145);
  const over=phys.world.intersectionWithShape(src,f.q,cap,undefined,undefined,phys.capsule,undefined,c=>structure.some(s=>s.c.handle===c.handle));
  assert(!over,JSON.stringify({s:m,hit:structure.find(s=>s.c.handle===over?.handle)?.id}));noRailConflict++;
 }
 const after=phys.world.castShape(new V(-88,-26+eye,-158),new Q(),new V(0,.18,4),shape,.022,1,true,undefined,undefined,phys.capsule);
 assert(hit&&pin()===rockBefore);
 console.log(JSON.stringify({scope:"Isolated original-world collision proof; stock wall mesh still original, only counterpart collider has experimental doorway; NOT a Web mount or authorized live cut.",modified,untouched,removedArea,baseline,alight:last.toArray(),floors,maxFloorError,casts,railEnvelopeQueries:noRailConflict,originalSealedTOI:hit.time_of_impact,rockHash:rockBefore,guards,
  supportRays:[shoe.timeOfImpact,seat.timeOfImpact],socketTouchesExistingInvert:true,mounted:structure.map(({c,...x})=>x)},null,2));
 phys.world.free();world.free();
}finally{await s.close();}
