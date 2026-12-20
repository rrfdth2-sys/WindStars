import * as T from "three";
import type { Physics } from "../physics";
import type { Study } from "./geology";
type XYZ=[number,number,number];
const keys={siding:"loading-bay",frame:"entry-collar"} as const;
const points:{
  id:string; source:string; start:XYZ; direction:XYZ; range:[number,number]; size:number; roof?:true
}[]=[
  {id:"siding-wall",source:keys.siding,start:[-116.50,-7.26,-97.57],direction:[0,.42,-1],range:[1.88,2.02],size:.12},
  {id:"siding-hoist",source:keys.siding,start:[-111.1784,-5.715,-96.14],direction:[0,1,0],range:[5.1,5.45],size:.067,roof:true},
  {id:"collar-west",source:keys.frame,start:[-115.75,-7.22,-85.37],direction:[-.16,.36,1],range:[3.37,3.59],size:.12},
  {id:"collar-east",source:keys.frame,start:[-110.25,-7.22,-85.37],direction:[.16,.36,1],range:[3.31,3.54],size:.12},
];
// Attached trim only. The measured B19 shell, fixed loading line, fixture
// colliders and historic walkable envelopes stay exactly where they were.
export function mountPrismSupports(scene:T.Scene,shell:T.Mesh,phys:Physics,plan:Study,material:T.Material) {
  const active=new Set((plan.fittings??[]).filter(f=>f.support==="prism-anchors-v1" || (f.id===keys.siding&&f.support==="prism-bay-v4")).map(f=>f.id));
  const bearing=(plan.fittings??[]).some(f=>f.id===keys.siding&&f.support==="prism-bay-v4");
  const collar=plan.fittings?.find(f=>f.id==="entry-collar")?.support;
  const roofBearing=collar==="prism-roof-v3", grounded=roofBearing||collar==="prism-grounded-v2";
  if(!active.size&&!grounded)return;
  shell.updateWorldMatrix(true,false);
  phys.world.updateSceneQueries();
  const pos:number[]=[], col:number[]=[], idx:number[]=[], tag:number[]=[], bleed:number[]=[];
  const report:{id:string;source:string;start:number[];joint:number[];rock:number[];length:number;rayDelta:number;clearance:number;samples:number}[]=[];
  const V=(v:XYZ)=>new T.Vector3(...v);
  const box=(a:T.Vector3,b:T.Vector3,w:number,h:number,color:number,trait:number,top?: (p:T.Vector3)=>number)=>{
    const n=b.clone().sub(a).normalize();
    const reference=Math.abs(n.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
    const across=reference.cross(n).normalize().multiplyScalar(w), side=n.clone().cross(across).normalize().multiplyScalar(h);
    const start=pos.length/3;
    for(const which of [a,b])for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const corner=which.clone().addScaledVector(across,i).addScaledVector(side,j);
      if(top&&which===b)corner.y=top(corner);
      pos.push(...corner.toArray());
      col.push(...new T.Color(color).toArray());
      tag.push(trait,.83);
      bleed.push(0,0,0);
    }
    for(const [i,j,k,l] of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])
      idx.push(start+i,start+j,start+k,start+i,start+k,start+l);
  };
  for(const link of points.filter(p=>active.has(p.source))){
    const from=V(link.start), dir=V(link.direction).normalize(), [lo,hi]=link.range;
    const r=new T.Raycaster(from,dir,lo,hi), hit=r.intersectObject(shell,false)[0];
    if(!hit?.face||Math.abs(hit.face.normal[link.roof?"y":"z"])<.6)throw Error("折光矿厅未命中测过的原岩接点 "+link.id);
    const stop=hit.point.clone(), inset=.22;
    const proof=stop.clone().addScaledVector(dir,-inset);
    const rayDelta=Math.abs(phys.ray(proof,dir,.26)-inset);
    if(rayDelta>.014)throw Error("可见岩面和原物理岩面不一致 "+link.id);
    let samples=0;
    // The first tenth is the existing beam lap; omit the drilled rock end.
    for(let i=2;i<=8;i++){
      const pt=from.clone().lerp(stop,i/10);
      if(phys.canStand(pt))throw Error("斜撑不可占据旧可站高点 "+link.id);
      samples++;
    }
    const start=from.clone().addScaledVector(dir,-.041), wall=stop.clone().addScaledVector(dir,.16);
    const clearance=Math.min(start.y,stop.y)-link.size-(-9.7);
    if(clearance<2.25)throw Error("新增支撑不能下伸进入旧通行带 "+link.id);
    // Wooden tensile brace (iron hoist on the wide-span coarse bay), mouth
    // collar and rock shoe overlap their surveyed bearing surfaces.
    box(start,wall,link.size,link.size*.75,link.roof?0x483843:0x9d603f,link.roof?6:5);
    box(start.clone().addScaledVector(dir,.035),start.clone().addScaledVector(dir,.19),link.size+.042,link.size*.75+.039,0x544056,6);
    box(stop.clone().addScaledVector(dir,-.185),wall,link.size+.058,link.size*.75+.055,0x534254,6);
    report.push({id:link.id,source:link.source,start:start.toArray(),joint:from.toArray(),rock:stop.toArray(),length:hit.distance,rayDelta,clearance,samples});
  }
  const foundations:{base:number[];limb:number[];join:number[];jambContact:number[];rayDelta:number;minClearance:number}[]=[];
  if(grounded) {
    const floor=scene.getObjectByName("network/rock");
    if(!floor)throw Error("折光门架原有地面缺失");
    floor.updateWorldMatrix(true,false);
    for(const [x0, joint] of [[-119,-115.75],[-107,-110.25]]){
      const z=-85, oldRadius=.62, timberHalf=.395, plinthHalf=.431;
      if(Math.SQRT2*plinthHalf>=oldRadius||timberHalf>plinthHalf)throw Error("木柱超出既有基座碰撞");
      const at=new T.Vector3(x0,-8.55,z), down=new T.Vector3(0,-1,0);
      const hit=new T.Raycaster(at,down,.8,1.4).intersectObjects([floor,shell],false)[0];
      if(!hit?.face||hit.face.normal.y<.92)throw Error("折光门架柱脚未命中原地坪");
      const floorY=hit.point.y, rayDelta=Math.abs(phys.ray(at,down,1.4)-hit.distance);
      if(rayDelta>.014||Math.abs(floorY+9.7)>.04)throw Error("折光门架原地坪发生变化");
      const base=new T.Vector3(x0,floorY,z), throat=new T.Vector3(x0,-7.315,z),
        landing=new T.Vector3(joint,-7.315,-85.56), signed=Math.sign(joint-x0);
      // Both footings visibly reach the old floor. Those stone/timber
      // replacements occupy the existing full-height cylindrical colliders.
      box(base.clone().add(new T.Vector3(0,-.025,0)),base.clone().add(new T.Vector3(0,.32,0)),plinthHalf,plinthHalf,0x645d67,1);
      const woodTop=roofBearing?new T.Vector3(x0,-5.19,z):throat.clone().add(new T.Vector3(0,.16,0));
      box(base.clone().add(new T.Vector3(0,.28,0)), woodTop,timberHalf,timberHalf,0x815137,5);
      box(throat.clone().add(new T.Vector3(0,-.145,0)),throat.clone().add(new T.Vector3(0,.065,0)),.428,.428,0x775750,5);
      // Short deep mortise caps join each standing jamb to its own pier,
      // rather than occupying the floor or spanning the center opening.
      const a=throat.clone().add(new T.Vector3(-signed*.28,0,0)), b=landing.clone().add(new T.Vector3(signed*.18,0,0));
      box(a,b,.36,.116,0x905839,5);
      box(landing.clone().add(new T.Vector3(0,-.112,0)),landing.clone().add(new T.Vector3(0,.135,0)),.245,.348,0x735451,5);
      const jambRay=new T.Raycaster(new T.Vector3(joint,-7.61,-85.57),new T.Vector3(0,1,0),.17,.5);
      const jambContact=jambRay.intersectObject(shell,false)[0];
      if(!jambContact?.face||jambContact.face.normal.y>-.95||jambContact.point.y>landing.y+.12)
        throw Error("折光门架承梁无法承托原木架脚");
      const minClearance=throat.y-.116-floorY;
      if(minClearance<2.25)throw Error("新承梁低于旧通行保护带");
      foundations.push({base:base.toArray(),limb:throat.toArray(),join:landing.toArray(),jambContact:jambContact.point.toArray(),rayDelta,minClearance});
    }
  }
  const roofPads:{at:number[];rockSamples:{at:number[];rayDelta:number}[]}[]=[];
  if(roofBearing){
    const roofStart=pos.length/3, roofFirstFace=idx.length;
    const ground=scene.getObjectByName("network/rock")!;
    const up=new T.Vector3(0,1,0);
    const y=-5.49, depth=.315, z=-84.62;
    const roofAt=(x:number,z:number)=>{
      const hit=new T.Raycaster(new T.Vector3(x,-5.94,z),up,.47,7).intersectObjects([shell,ground],false)[0];
      if(!hit?.face||hit.face.normal.y>-.15)throw Error("承顶梁探不到原洞顶");
      return hit;
    };
    // Outer collar top is historically accessible. A 0.45 m setback
    // from its easternmost sampled foot center preserves its body clearance.
    const clearanceFromUpperLedge=(z-.28)-(-85.35);
    if(clearanceFromUpperLedge<.40)throw Error("承顶梁侵入旧高落脚点包络");
    for(let i=0;i<=50;i++)for(const zz of [z-.28,z,z+.28]){
      if(roofAt(-119.22+i*12.44/50,zz).point.y<y+depth+.12)
        throw Error("承顶梁主体穿岩");
    }
    box(new T.Vector3(-119.22,y,z),new T.Vector3(-106.78,y,z),.28,depth,0x965a40,5.25);
    for(const [x,sign] of [[-119,1],[-107,-1]]){
      // A full-bearing head and stout knee close the force path past each
      // long timber column; knees stay above the old flange/play space.
      box(new T.Vector3(x,-5.67,-84.83),new T.Vector3(x,-5.28,-84.83),.424,.424,0x78514b,5);
      box(new T.Vector3(x,-6.42,-84.83),new T.Vector3(x+sign*1.57,-5.63,z),.205,.224,0x81533e,5);
    }
    for(const x of [-114.25,-113,-111.75]){
      const middle=new T.Vector3(x,y+depth-.035,-84.70);
      const top=middle.clone().add(new T.Vector3(0,.25,0)), q:{at:number[];rayDelta:number}[]=[];
      // Twist each separate shim to all four surveyed roof corners; the
      // joined diagonal face is not a floating beam placed on an approximation.
      box(middle,top,.174,.32,0x977154,5.25,v=>{
        const h=roofAt(v.x,v.z);
        const proof=h.point.clone().addScaledVector(up,-.21);
        const diff=Math.abs(phys.ray(proof,up,.29)-.21);
        if(diff>.014||h.face!.normal.y>-.60||h.point.y>y+depth+.77)
          throw Error("撑顶垫木与原洞顶接触超出门限");
        q.push({at:h.point.toArray(),rayDelta:diff});
        return h.point.y+.055;
      });
      roofPads.push({at:middle.toArray(),rockSamples:q});
    }
    // The old grounded posts keep their original discs. Only new wood at
    // flight/boost altitude needs matching collision; use the exact emitted
    // surfaces, not a broad invisible box across the opening.
    phys.shell(pos.slice(roofStart*3),idx.slice(roofFirstFace).map(n=>n-roofStart),0);
  }
  const baySeats:{pier:number[];seat:number[];joins:{at:number[];rayDelta:number}[];floorY:number}[]=[];
  if (bearing) {
    const floor=scene.getObjectByName("network/rock");
    if(!floor)throw Error("装卸台原地坪缺失");
    floor.updateWorldMatrix(true,false);
    const firstVert=pos.length/3, firstIndex=idx.length;
    const up=new T.Vector3(0,1,0), down=new T.Vector3(0,-1,0);
    // Only seats and bracing, fitted under the existing platform. Two old
    // standing stone piers already complete the load path to ground.
    for(const [pier,seat] of [[-119,-116.46],[-107,-111.36]]){
      const z=-97;
      const ray=new T.Raycaster(new T.Vector3(pier,-8.7,z),down,.8,1.3);
      const foot=ray.intersectObjects([floor,shell],false)[0];
      if(!foot?.face||foot.face.normal.y<.90||Math.abs(foot.point.y+9.7)>.03)
        throw Error("装卸台承载柱原地坪未命中");
      // The two original gallery piers are mounted after excavation;
      // the paired host test also measures their actual cylinder sides.
      const joins=[];
      for(const [x,q] of [[seat-.16,-97.35],[seat+.16,-97.35],[seat-.16,-96.30],[seat+.16,-96.30]]){
        const from=new T.Vector3(x,-7.68,q);
        const hit=new T.Raycaster(from,up,.24,.48).intersectObject(shell,false)[0];
        if(!hit?.face||hit.face.normal.y>-.95||Math.abs(hit.point.y+7.3076)>.018)
          throw Error("装卸台承梁座未贴到原台下端");
        const rayDelta=Math.abs(phys.ray(from,up,.48)-hit.distance);
        if(rayDelta>.014)throw Error("装卸台可见梁座与物理面不一致");
        joins.push({at:hit.point.toArray(),rayDelta});
      }
      const sign=Math.sign(seat-pier);
      const root=new T.Vector3(pier+sign*.36,-7.415,z), junction=new T.Vector3(seat,-7.415,z);
      // The outboard runner transfers load to the old pier; its knee is
      // above the original walking ceiling rather than a new floor post.
      box(root,junction,.175,.119,0x875234,5);
      box(new T.Vector3(pier+sign*.34,-7.76,z),new T.Vector3(seat-sign*.10,-7.47,z),.12,.105,0x754730,5);
      box(new T.Vector3(seat,-7.410,-97.48),new T.Vector3(seat,-7.410,-96.16),.215,.116,0x9d603e,5);
      // Short external steel seat overlaps the original stone column, at
      // load height only. Its lower world remains exactly the old assets.
      box(new T.Vector3(pier+sign*.28,-7.64,z),new T.Vector3(pier+sign*.63,-7.64,z),.31,.27,0x4e4851,6);
      baySeats.push({pier:[pier,-7.415,z],seat:junction.toArray(),joins,floorY:foot.point.y});
    }
    // Exact faces for overhead contact; no filled invisible platform slab.
    phys.shell(pos.slice(firstVert*3),idx.slice(firstIndex).map(n=>n-firstVert),0);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("color",new T.Float32BufferAttribute(col,3));
  g.setAttribute("stratum",new T.Float32BufferAttribute(tag,2));
  g.setAttribute("bleed",new T.Float32BufferAttribute(bleed,3));
  g.setIndex(idx);g.computeVertexNormals();
  const supports=new T.Mesh(g,material);
  supports.name="network/prism-anchored-fittings";
  supports.userData.dynamic=true;
  supports.userData.survey=report;
  supports.userData.foundations=foundations;
  supports.userData.roofPads=roofPads;
  supports.userData.baySeats=baySeats;
  scene.add(supports);
}
