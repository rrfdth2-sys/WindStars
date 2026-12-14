import * as T from "three";
import {Physics, initPhysics} from "../src/physics";

export async function isolatedMouth() {
  if (location.pathname!=="/__blank" || location.search!=="?g07MouthMock=1")
    throw new Error("G07_MOUTH_REQUIRES_DISPOSABLE_PAGE");
  await initPhysics();
  const floor=-9.7, wallZ=-88, axisX=-134, width=1.6, height=2.8, thick=.30;
  function fixture(open:boolean) {
    const phys=new Physics(), wallHeight=5.8;
    const faces=T.BoxGeometry;
    const box=(x:number,y:number,z:number,w:number,h:number,d:number)=>{
      // Test-only triangles use the production Rapier shell conversion.
      const g=new faces(w,h,d).translate(x,y,z);
      phys.shell(Array.from(g.attributes.position.array),Array.from(g.index!.array),0);
      g.dispose();
    };
    box(axisX,floor-.5,-88.5,6,1,6);
    if(open) {
      const gapSide=(6-width)/2, sideOffset=width/2+gapSide/2;
      for(const sign of [-1,1]) box(axisX+sideOffset*sign,floor+wallHeight/2,wallZ,gapSide,wallHeight,thick);
      box(axisX,floor+(height+wallHeight)/2,wallZ,width,wallHeight-height,thick);
    } else box(axisX,floor+wallHeight/2,wallZ,6,wallHeight,thick);
    return phys;
  }
  const r=(x:number)=>+x.toFixed(5);
  const xyz=(p:T.Vector3)=>p.toArray().map(r);
  const trial=(phys:Physics,x:number,from:number,to:number,n:number)=>{
    const p=new T.Vector3(x,floor+.02,from),dir=Math.sign(to-from);
    phys.warp(p);
    let lostSupport=0, wallTicks=0, ticks=0, lowest=p.y, highest=p.y;
    for(;ticks<n&&dir*(to-p.z)>.001;ticks++){
      phys.move(p,new T.Vector3(0,-.2,dir*2.1),ticks/60);
      if(!phys.grounded) lostSupport++;
      if(phys.wall) wallTicks++;
      lowest=Math.min(lowest,p.y);highest=Math.max(highest,p.y);
    }
    return {to,ticks,foot:xyz(p),lostSupport,wallTicks,rise:r(highest-floor),sink:r(floor-lowest)};
  };
  const opened=fixture(true), sealed=fixture(false);
  const pass=trial(opened,axisX,-91,-86,180);
  const retreat=trial(opened,axisX,pass.foot[2],-91,180);
  const solidForward=trial(sealed,axisX,-91,-86,180);
  const blockedShoulder=trial(opened,axisX+1.15,-91,-86,180);
  const ray=(phys:Physics,x:number,y:number)=>r(phys.ray(new T.Vector3(x,y,-91),new T.Vector3(0,0,1),5));
  // Compare the same sealed instance again after all mock-opening operations.
  const sealedAfter=trial(sealed,axisX,-91,-86,180);
  return {mode:"DISPOSABLE SYNTHETIC MOUTH; NOT THE B22 GEOLOGY",floor,wallZ,axisX,width,height,thick,
    pass,retreat,solidForward,blockedShoulder,sealedAfter,
    rays:{sealed:ray(sealed,axisX,floor+1),open:ray(opened,axisX,floor+1),
      shoulder:ray(opened,axisX+1.15,floor+1),lintel:ray(opened,axisX,floor+3.3)},
    localKeys:localStorage.length,sessionKeys:sessionStorage.length};
}
