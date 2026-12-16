import * as T from "three";
import { V } from "../../src/art";
import { Resources } from "../../src/assets";
import { districtAt } from "../../src/cartography/active";
import type { District } from "../../src/cartography/region";
import { waters } from "../../src/cartography/water/map";
import { check, hash } from "../../src/core/protocol";
import { height } from "../../src/land";
import type { Physics } from "../../src/physics";
import { localXZ, roadNear } from "./exterior-siting";
import court from "./rural-court.json";
import proof from "./g15-court-prop.json";

export async function mountG15CourtProp(scene: T.Scene, phys: Physics, area: District) {
  check(
    __WS_PRIVATE_CREEK__ && __WS_PRIVATE_FACADES__ && __WS_U01_G15_COURT__ && area.id === court.district, "G15 prop is a private preview only",
  );
  // Behind the working corner, away from the entry apron and the ring.
  const [x,z] = localXZ([court.center[0],court.center[1]],court.yawDeg)(-1.40,-2.85);
  const surface = height(x,z);
  phys.stream(new V(x,surface,z));
  const response=await fetch("./v01f/facades/"+proof.file,{credentials:"omit",redirect:"error",mode:"same-origin"});
  check(response.ok,"missing reviewed G15 woodpile");
  const load=await response.arrayBuffer();
  check(load.byteLength===proof.bytes && await hash(new Uint8Array(load))===proof.sha256,"different G15 candidate");
  const resources=new Resources();
  resources.manager.setURLModifier((uri)=>{
    check(uri.startsWith("blob:"),"G15 texture must be embedded and hashed");
    return uri;
  });
  const {scene:root}=await resources.gltf.parseAsync(load,"");
  const owned=new Set<T.Texture|T.Material|T.BufferGeometry>(),images=new Set<ImageBitmap>();
  const release=()=>{
    root.removeFromParent();
    for(const item of owned)item.dispose();
    for(const img of images)img.close();
  };
  try{
    check(root.getObjectByName("Anchor_Root"),"missing G15 root anchor");
    let faces=0;
    root.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      const m=o.material, g=o.geometry;
      check(m instanceof T.MeshStandardMaterial&&!m.transparent&&m.map?.image,
        "woodpile material or decoded albedo changed");
      check(g.index&&g.index.count%3===0,"wrong woodpile topology");
      faces+=g.index.count/3;
      owned.add(g);owned.add(m);owned.add(m.map);
      if(typeof ImageBitmap!=="undefined"&&m.map.image instanceof ImageBitmap)images.add(m.map.image);
      o.castShadow = false; o.receiveShadow = true;
    });
    const b=new T.Box3().setFromObject(root);
    check(faces===proof.triangles && b.min.distanceTo(new V().fromArray(proof.bounds.min))<.0001 &&
      b.max.distanceTo(new V().fromArray(proof.bounds.max))<.0001,"woodpile lies outside its reviewed envelope");
    root.name="cw-ring-shared-court/g15-firewood";
    root.scale.setScalar(.95);
    root.rotation.y=T.MathUtils.degToRad(court.yawDeg-16);
    root.position.set(x,0,z);
    const extent=new T.Box3().setFromObject(root), feet=[];
    for(const px of [extent.min.x,x,extent.max.x])
      for(const pz of [extent.min.z,z,extent.max.z]){
        const y=height(px,pz);
        check(districtAt(px,pz)===area && Math.abs(phys.surface(px,y,pz)-y)<.002 &&
          !waters.sample({x:px,y,z:pz}) && roadNear(area.ways,px,pz).edge>2.0,
          "firewood would hang, be wet or block the ring");
        feet.push(y);
      }
    check(Math.max(...feet)-Math.min(...feet)<.12,"firewood needs a flatter seat");
    root.position.y=Math.min(...feet)-extent.min.y-.018;
    // No collider, prompt, lamp, schema, permanent map write or extra terrain.
    check(!scene.getObjectByName(root.name),"duplicate G15 court instance");
    scene.add(root);
    return release;
  }catch(e){release();throw e;}
}
