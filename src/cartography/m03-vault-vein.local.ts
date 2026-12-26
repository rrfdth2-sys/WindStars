import * as T from "three";
import { studies } from "./active";
import { cellAt } from "./cells";
import { walkingBand } from "./geology";
import { shapeRock } from "./karst";

// North face of the east gallery. X, rise above the original floor, half thickness.
// The two exposed beds stop short of the old lantern column. No floor props.
const west = [
  [-125.82, 2.91, .06], [-125.25, 3.00, .24], [-124.89, 3.21, .56],
  [-124.35, 3.29, .63], [-123.76, 3.44, .54], [-123.39, 3.51, .26],
  [-122.93, 3.79, .44], [-122.27, 3.88, .16], [-121.95, 3.86, .26],
  [-121.68, 3.94, .10], [-121.29, 4.20, .04],
];
const east = [
  [-119.87, 2.72, .05], [-119.42, 2.86, .31], [-119.03, 2.93, .51],
  [-118.52, 3.01, .32], [-118.13, 3.30, .56], [-117.62, 3.49, .71],
  [-117.18, 3.60, .58], [-116.87, 3.67, .19], [-116.32, 3.92, .34],
  [-115.93, 3.95, .17], [-115.42, 3.74, .05],
];
export const vaultVeinName = "m03.vault-link.tide-fold";
const floor = -26;
type V = number[];

// Use the actual upper shell, including its existing regional deformation.
// Only a narrow strip of the indexed mesh can intersect these short wall rays.
function wallProbe(g: T.BufferGeometry) {
  const pos = g.getAttribute("position"), index = g.index;
  const tris: T.Triangle[] = [];
  if (!index || !pos) return;
  const corner = (i:number) => new T.Vector3().fromBufferAttribute(pos,index.getX(i));
  for (let i=0; i<index.count; i+=3) {
    const k=index.getX(i), x=pos.getX(k), z=pos.getZ(k);
    if (x < -128 || x > -113 || z < -205 || z > -200) continue;
    tris.push(new T.Triangle(corner(i),corner(i+1),corner(i+2)));
  }
  const ray = new T.Ray(new T.Vector3(), new T.Vector3(0,0,-1)), hit = new T.Vector3();
  return (x:number,y:number) => {
    ray.origin.set(x,y,-200);
    let z = -Infinity;
    for (const t of tris) if (ray.intersectTriangle(t.a,t.b,t.c,false,hit)) z=Math.max(z,hit.z);
    return z;
  };
}

function lampPresent(scene: T.Scene) {
  // The continuous original timber is partially occluded by the uneven wall.
  const post=scene.children.find(o=>o instanceof T.Group && Math.abs(o.position.x+120.5)<.002 &&
    Math.abs(o.position.z+202.88)<.002 && Math.abs(o.position.y-floor)<.002);
  if (!post?.children.some(o=>o instanceof T.Mesh && o.geometry instanceof T.CylinderGeometry &&
      o.geometry.parameters.height===5.5 && o.position.y===2.75)) return false;
  const frame = new T.Matrix4(), center = new T.Vector3();
  for (const batch of scene.children) {
    if (!batch.name.startsWith("mine-lanterns/")) continue;
    const lens=batch.getObjectByName("glass-lens");
    if (!(lens instanceof T.InstancedMesh)) continue;
    lens.updateWorldMatrix(true,false);
    for (let i=0;i<lens.count;i++) {
      lens.getMatrixAt(i,frame);
      center.setFromMatrixPosition(frame.premultiply(lens.matrixWorld));
      if (Math.abs(center.x+120.5)<.002 && Math.abs(center.y+24.1)<.002 &&
          Math.abs(center.z+202.65)<.002) return true;
    }
  }
  return false;
}

export function mountVaultVein(scene:T.Scene) {
  const shell=scene.children.find(o=>o.name==="network/rock");
  const host=scene.children.find(o=>o.name==="network/geology");
  const plan=studies[0]?.caveStudy;
  const mica=plan?.beds.find(b=>b.preset==="mine"), jade=plan?.beds.find(b=>b.preset==="crystal");
  if (!plan || !mica || !jade || !(shell instanceof T.Mesh) || !(host instanceof T.Mesh) ||
      host.material?.name!=="calcite-schist" ||
      scene.children.some(o=>o.name===vaultVeinName) || !lampPresent(scene)) return;
  const local=shell.matrixAutoUpdate ? new T.Matrix4().compose(shell.position,shell.quaternion,shell.scale) : shell.matrix;
  if (!local.equals(new T.Matrix4())) return;
  const depth=wallProbe(shell.geometry);
  if (!depth) return;
  // Ask the same V2 generator for its vertex colours, crystalline tips and pigment tags.
  // Never call mountRock here: the original cave already owns all collision triangles.
  const rock=shapeRock({seed:plan.seed,keep:[],beds:[]});
  let valid=true;
  const point=(x:number,h:number,offset:number):V => {
    const y=floor+h, z=depth(x,y), cell=cellAt(x,-202);
    if (!cell || cell.id!=="vault-link" || cell.layer!=="L-2" || cell.open || cell.shaft ||
        Math.abs(cell.floor(x,-202)-floor)>.002 || z < -203.15 || z > -202.02 ||
        !Number.isFinite(z) || h<=walkingBand) valid=false;
    return [x,y,Number.isFinite(z)?z+offset:0];
  };
  const bed=(nodes:number[][], skew:number) => {
    let prev:V[]|undefined;
    for (const [i,[x,h,w]] of nodes.entries()) {
      const split=.15*Math.sin(2.1*i+skew), rise=w*(1+split);
      const lip=.054+w*(.81+.18*Math.cos(i*1.63+skew));
      // Shear the upper cleavage across the lower bed; vary the width of the fault.
      const dx=.34*w*Math.cos(i*1.78+skew), crack=.055+.062*(1+Math.sin(i*3.9+skew));
      const row=[
        point(x+dx,h+rise,-.075), point(x+dx*.87,h+.63*rise,.52*lip),
        point(x-dx*.4,h+.30*rise,lip), point(x+dx*.3,h+split*w,lip*.87),
        point(x+dx*.3,h+(split-crack)*w,lip*.9), point(x-dx*.24,h-.38*w,lip*.69),
        point(x-dx*.65,h-.65*w,.74*lip),
        point(x,h-w,-.075),
      ];
      if (prev) for (let j=0;j<row.length-1;j++) {
        const face=[prev[j],row[j],row[j+1],prev[j+1]];
        const fleck=Math.sin(i*1.76+skew+j*.67);
        if (j===0 || j===6 || (j===1 && fleck>.25)) {
          rock.fixedPatches.face(face,3,j===0?0x607889:j===6?0x485663:0x8eacb3,jade);
        } else {
          const glint=j===3 && w>.1 && (i===2 || i===5 || i===6);
          const br=[1,1.48,.98,.52,.48,1.03,1][j]*(1+.29*fleck);
          rock.patch(face,j<3 || j===5 ? jade:mica,glint?4:3,br);
        }
      }
      // Close both fracture faces back into the rock, avoiding hovering ribbons.
      if (i===0 || i===nodes.length-1) {
        for (let j=0;j<3;j++) rock.patch([row[j],row[j+1],row[6-j],row[7-j]],mica,3,.61);
      }
      prev=row;
    }
  };
  bed(west,0); bed(east,1.77);
  // Roots are sunk directly into the wall. The crystals emerge through the strata.
  const tips=[
    [-124.32,3.39,-.41,.35,.76,.117],[-124.30,3.45,.11,.88,.78,.175],
    [-124.23,3.47,.34,.38,.79,.083],[-123.31,3.54,-.12,.28,.71,.078],
    [-122.23,3.84,.14,.23,.43,.055],[-119.34,2.92,-.25,.25,.63,.109],
    [-119.15,2.95,.14,.40,.76,.127],[-118.85,2.98,.32,.18,.58,.062],
    [-117.97,3.45,-.42,.43,.82,.125],[-117.79,3.53,-.12,.83,.92,.202],
    [-117.59,3.58,.33,.50,.79,.119],[-117.44,3.61,.32,.26,.67,.078],
    [-116.49,3.80,.15,.31,.74,.072],
  ];
  for (const [i,[x,h,dx,dy,dz,r]] of tips.entries())
    rock.fixedPatches.ore(point(x,h,-.065),[dx,dy,dz],r,i+230,i===3||i===4||i===12?mica:jade);
  // Three tapered faces lap over the original post where the wall cuts across
  // its front. Both returns are sunk into the sampled stone. No new lamp.
  const shoe=[
    [2.86,.18,.13,0x476680],[3.45,.22,.23,0x334e66],
    [3.53,.24,.26,0xdda759],[4.09,.30,.16,0x3c576e],
  ];
  let lower:V[]|undefined;
  for (const [i,[h,r,lip,tint]] of shoe.entries()) {
    const x=-120.5, s=.72*r;
    const row=[point(x-r,h,-.10),point(x-s,h,lip),point(x+s,h,lip),point(x+r,h,-.10)];
    if (lower) for (let j=0;j<3;j++)
      rock.fixedPatches.face([lower[j],lower[j+1],row[j+1],row[j]],5,tint,mica);
    if (i===0 || i===shoe.length-1) rock.fixedPatches.face(row,5,0x56687b,mica);
    lower=row;
  }
  if (!valid) return;
  const {pos,colors,traits,indices}=rock.finish();
  const bleed=new Float32Array(pos.length);
  for (let i=0;i<pos.length;i+=3) {
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    if (x < -126.5 || x > -115 || z < -203.4 || z > -201.3 || y < floor+walkingBand+.08 ||
        y > -21 || (Math.abs(x+120.5)<.42 && y<floor+2.85)) return;
    const d=Math.hypot(x+120.5,y+24.1,z+202.65);
    const warm=.11*Math.max(0,1-d/3.2)**2;
    bleed[i]=warm;bleed[i+1]=warm*.49;bleed[i+2]=warm*.16;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geo.setAttribute("stratum",new T.Float32BufferAttribute(traits,2));
  geo.setAttribute("bleed",new T.BufferAttribute(bleed,3));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  const vein=new T.Mesh(geo,host.material);
  vein.name=vaultVeinName+"/calcite";
  vein.receiveShadow=host.receiveShadow;
  // LOD range is relative to this corridor; keep the shader's world-space positions.
  const root=new T.LOD();root.name=vaultVeinName;
  root.position.set(-120.5,-22.5,-202.4);vein.position.copy(root.position).negate();
  root.addLevel(vein,0);root.addLevel(new T.Group(),44,.08);
  // A long, shallow outcrop's sphere overlaps the camera even when facing away.
  // Re-test this mesh's full world box for every pass, including an immediate turn.
  const base=root.update, box=new T.Box3(), vp=new T.Matrix4(), frustum=new T.Frustum();
  root.update=function(camera:T.Camera) {
    base.call(this,camera);
    if (!vein.visible || camera instanceof T.ArrayCamera) return;
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(vp,camera.coordinateSystem,camera.reversedDepth);
    box.copy(geo.boundingBox!).applyMatrix4(vein.matrixWorld).expandByScalar(.02);
    vein.visible=frustum.intersectsBox(box);
  };
  scene.add(root);
  return root;
}
