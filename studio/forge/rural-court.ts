import * as T from "three";
import { mesh, V } from "../../src/art";
import { check } from "../../src/core/protocol";
import { districtAt } from "../../src/cartography/active";
import type { District } from "../../src/cartography/region";
import type { XZ } from "../../src/cartography/exterior";
import type { Point } from "../../src/cartography/layout";
import { trace } from "../../src/cartography/paths";
import { ribbon } from "../../src/cartography/roads";
import { waters } from "../../src/cartography/water/map";
import { height } from "../../src/land";
import { reserveMeadow } from "../../src/nature";
import type { Physics } from "../../src/physics";
import { localXZ, roadNear } from "./exterior-siting";
import spec from "./rural-court.json";

const pair = (v: number[]): XZ => {
  check(v.length === 2 && v.every(Number.isFinite), "bad rural court anchor");
  return [v[0], v[1]];
};
const blend = (color: number, radial: boolean) => {
  const m = new T.MeshStandardMaterial({
    color, roughness: 0.96, side: T.DoubleSide, transparent: true, depthWrite: false,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = "attribute vec2 courtCoord; varying vec2 courtUv;\n" + s.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\ncourtUv=courtCoord;",
    );
    s.fragmentShader = "varying vec2 courtUv;\n" + s.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\n" +
      (radial
        ? "float wear=1.-smoothstep(.67,.99,length(courtUv));\n"
        : "float wear=1.-smoothstep(.66,.99,abs(courtUv.x));\n") +
      "float grain=.45*sin(57.*courtUv.x+19.*courtUv.y)+.55*sin(96.*courtUv.y-31.*courtUv.x);\n" +
      "diffuseColor.a*=max(0.,wear+.12*wear*grain); diffuseColor.rgb*=.93+.07*grain;",
    );
  };
  m.customProgramCacheKey = () => radial ? "forge-court-draped-disk/1" : "forge-court-open-spur/1";
  return m;
};

// Shared gathering ground on the old ring. Nothing here cuts or grades the
// terrain, adds a walkable slab, or changes the existing road graph.
export function mountRuralCourt(scene: T.Scene, phys: Physics, kit: T.Group, area: District) {
  check(
    __WS_PRIVATE_CREEK__ && __WS_PRIVATE_FACADES__ && spec.schema === "windstars.forge.rural-court/1" &&
    spec.units === "m" && area.id === spec.district && spec.beds.length === 2,
    "private Creekwind court only",
  );
  const at = localXZ(pair(spec.center), spec.yawDeg);
  const center = pair(spec.center);
  const h0 = height(...center);
  const root = new T.Group();
  root.name = spec.id;
  const cleanup: (() => void)[] = [];
  const release = () => {
    root.removeFromParent();
    while (cleanup.length) cleanup.pop()!();
  };
  const point = ([x,z]: XZ): Point => [x, height(x,z), z, "L0"];
  const dry = (x: number, z: number) => {
    const y = height(x,z), q = .15;
    const grade = Math.hypot(height(x+q,z)-height(x-q,z),height(x,z+q)-height(x,z-q))/(2*q);
    check(districtAt(x,z) === area && grade <= spec.layoutConstraints.maxGrade &&
      Math.abs(phys.surface(x,y,z)-y) <= spec.layoutConstraints.maxBankProbeGap &&
      !waters.sample({x,y,z}), "court footing or dry route failed at "+x.toFixed(2)+","+z.toFixed(2));
    return y;
  };
  const owned = (g:T.BufferGeometry,m:T.Material) => {
    cleanup.push(()=>g.dispose(),()=>m.dispose());
    const object=mesh(root,g,m);
    object.castShadow=false;
    return object;
  };
  const disc = (middle: XZ, size: XZ, color: number, offset: number, seed: number) => {
    const [a,b]=middle, [rx,rz]=size;
    const [cx,cz]=at(a,b), yr=offset+h0;
    const pos=[cx,dry(cx,cz)+offset,cz], uv=[0,0], idx:number[]=[];
    const sections=28, levels=4;
    for(let n=1;n<=levels;n++){
      const s=n/levels;
      for(let i=0;i<sections;i++){
        const t=2*Math.PI*i/sections;
        const edge=1+.081*Math.sin(3*t+seed)+.043*Math.cos(7*t-seed);
        const nx=s*Math.cos(t),nz=s*Math.sin(t);
        const [x,z]=at(a+rx*edge*nx,b+rz*edge*nz);
        pos.push(x,dry(x,z)+offset,z);
        uv.push(nx,nz);
      }
    }
    for(let i=0;i<sections;i++){
      const j=(i+1)%sections;
      idx.push(0,1+j,1+i);
      for(let level=1;level<levels;level++){
        const a=1+(level-1)*sections,b=a+sections;
        idx.push(a+i,a+j,b+i,b+i,a+j,b+j);
      }
    }
    check(Number.isFinite(yr)&&idx.length/3===196, "wrong court surface");
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    g.setAttribute("courtCoord",new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    owned(g,blend(color,true));
  };
  const borrowed = new Map<T.BufferGeometry, {material: T.Material; models: T.Matrix4[]}>();
  const loan = (name: string,[x,z]:XZ,scale:number,yaw:number,sink:number)=>{
    const src=kit.getObjectByName(name);
    check(src,"missing native E09 court model: "+name);
    const o=src.clone(true);
    o.scale.multiplyScalar(scale);
    o.position.set(x,0,z);
    o.rotation.y=yaw;
    const fit=new T.Box3().setFromObject(o);
    check(!fit.isEmpty(),"empty court scenery");
    const rock=/^Rock_/.test(name);
    if(rock){
      const span=fit.getSize(new V());
      // Native rocks are full hillside boulders; here use them as buried
      // edging stones, never higher than a real boot-height border.
      const cap=spec.stoneEdging;
      o.scale.multiplyScalar(Math.min(1,(cap.maxVisibleHeight+sink)/span.y,
        cap.maxSpan/Math.max(span.x,span.z)));
      fit.setFromObject(o);
    }
    const foot=[dry(x,z),dry(fit.min.x,fit.min.z),dry(fit.max.x,fit.max.z)];
    o.position.y=Math.min(...foot)-fit.min.y-sink;
    if(rock)check(fit.max.y+o.position.y-Math.min(...foot)<=spec.stoneEdging.maxVisibleHeight+.001,
      "yard stone reads as a boulder");
    // S6 foliage materials read instanceMatrix for the native wind field.
    // Keep the exact source materials and textures on a small explicit batch.
    o.updateMatrixWorld(true);
    o.traverse(n=>{
      if(!(n instanceof T.Mesh))return;
      check(n.material instanceof T.Material,"unexpected court source primitive");
      const list=borrowed.get(n.geometry)??{material:n.material,models:[]};
      check(list.material===n.material,"ambiguous court source material");
      list.models.push(n.matrixWorld.clone());
      borrowed.set(n.geometry,list);
    });
  };
  const collider=(x:number,y:number,z:number,w:number,h:number,d:number,yaw:number)=>{
    check(roadNear(area.ways,x,z).edge >= spec.layoutConstraints.minRoadEdgeForSolid,
      "court solid enters the existing lane");
    const c=phys.box(x,y,z,w,h,d,yaw);
    check(c.isValid() && !c.isSensor() && Math.abs(c.translation().y-y)<.001,"court collision did not bind");
    cleanup.push(()=>phys.world.removeCollider(c,false));
  };
  try {
    phys.stream(new V(center[0],h0,center[1]));
    dry(...center);
    const road=roadNear(area.ways,...center);
    check(road.id===spec.existingLane&&road.edge>2&&road.edge<3.5,"court does not widen old loop");
    const trail=trace([point([road.x,road.z]),point(at(-.05,1.68)),point(center)],.23,.22);
    const apron=ribbon({
      id:spec.id+"/apron",title:"小院旱径",kind:"path",width:spec.apronWidth,
      color:0xa58a68,support:0,drape:true,points:trail,
    },(x,z)=>dry(x,z)-.040);
    apron.geometry.setAttribute("courtCoord",new T.Float32BufferAttribute(trail.flatMap((_,i)=>
      [-1,i/(trail.length-1),1,i/(trail.length-1)]),2));
    owned(apron.geometry,blend(0xa68b6d,false));
    disc([0,0],pair(spec.surfaceRadius),0xa78b68,.022,9);

    // Clear only the hard-worn core and the tiny bed footprints in the
    // existing vegetation service. Leave an untamed border and walk-in gap.
    const bounds:[number,number,number,number]=[center[0]-5,center[1]-5,center[0]+5,center[1]+5];
    const turn=spec.yawDeg*Math.PI/180,c=Math.cos(turn),s=Math.sin(turn);
    const mask=reserveMeadow(scene,{
      bounds,
      contains(x,z,y) {
        if(Math.abs(y-height(x,z))>.07)return false;
        const u=(x-center[0])*c-(z-center[1])*s,v=(x-center[0])*s+(z-center[1])*c;
        if(Math.hypot(u/2.61,v/2.68)<.86)return true;
        return spec.beds.some(({at:[a,b],radius:[m,n]})=>Math.hypot((u-a)/m,(v-b)/n)<.93);
      },
    });
    cleanup.push(mask.release);
    for(const bed of spec.beds) {
      const [x,z]=bed.at,[rx,rz]=bed.radius;
      disc(pair(bed.at),pair(bed.radius),0x655038,.025,bed.seed);
      for(const row of [
        [-.49,-.14,.39,"Fern_1"],[.05,-.37,.36,"Fern_1"],[.52,.03,.43,"Fern_1"],
        [-.12,.51,.37,"Flower_3_Group"],
      ] as const) {
        loan(row[3],at(x+row[0]*rx,z+row[1]*rz),row[2],bed.seed*.25+row[0]*3,.031);
      }
      for(const u of [-.74,.72])loan("Rock_Medium_1",at(x+u*rx,z-.79*rz),.36,bed.seed*.21+u,.067);
    }
    // One reusable low plank, supported by two independently grounded legs.
    // Match the three visible boxes, not the empty area under the seat.
    const seat=spec.seating,[sx,sz]=at(...pair(seat.at)), y0=dry(sx,sz);
    const yaw=(spec.yawDeg+seat.yawDeg)*Math.PI/180;
    const leg=[-1,1].map(sign=>{
      const x=sx+sign*seat.width*.33*Math.cos(yaw),z=sz-sign*seat.width*.33*Math.sin(yaw);
      return {x,z,y:dry(x,z)-.043};
    });
    const deck=Math.max(y0,...leg.map(v=>v.y+.043))+.45;
    const seatBox=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>{
      const geo=new T.BoxGeometry(w,h,d).rotateY(yaw).translate(x,y,z);
      owned(geo,new T.MeshStandardMaterial({color,roughness:.94}));
      collider(x,y,z,w,h,d,yaw);
    };
    seatBox(sx,deck,sz,seat.width,.095,seat.depth,0x75523a);
    for(const p of leg){
      const top=deck-.0475;
      seatBox(p.x,(top+p.y)/2,p.z,.2,top-p.y,seat.depth*.82,0x81715d);
    }

    // Reuse existing E09 components. A crate and short dry stone edging
    // suggest a small work space without fencing in the walking surface.
    const [wx,wz]=pair(spec.workingCorner.at);
    loan("Prop_Crate",at(wx,wz),.61,(spec.yawDeg+spec.workingCorner.yawDeg)*Math.PI/180,.019);
    loan("Prop_WoodenFence_Single",at(wx-1.0,wz+.05),.8,turn+.88,.042);
    for(const [x,z,j] of [[-2.52,.98,1],[-2.74,.48,3],[-2.67,-.09,1],[2.7,-.18,3],[2.88,-.72,1]]) {
      loan(j===1 ? "Rock_Medium_1":"Rock_Medium_3",at(x,z),j===1?.42:.43,turn+x*.73,.071);
    }
    check(borrowed.size<=15,"court decoration exceeds batch budget");
    for(const [g,batch] of borrowed) {
      const inst=new T.InstancedMesh(g,batch.material,batch.models.length);
      batch.models.forEach((mat,i)=>inst.setMatrixAt(i,mat));
      inst.instanceMatrix.needsUpdate=true;
      inst.castShadow=false;
      inst.receiveShadow=true;
      inst.computeBoundingSphere();
      root.add(inst);
      cleanup.push(()=>inst.dispose());
    }
    scene.add(root);
    phys.world.updateSceneQueries();
    return release;
  } catch(e) {
    release();
    throw e;
  }
}
