// Mirror North, L0. A fixed sighting arc on the dry side of the old walk.
// It neither advertises a destination nor grants passage to the water.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import type {Physics} from "../physics";

type Water = Pick<typeof import("./water/map").waters,"surface">;
const name = "m03.mirror-north.moon-arc";
const center = new T.Vector3(28.50, 3.373629, -76.45);
const yaw = Math.atan2(-center.x, -center.z);
const rotation = new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0), yaw);
const present = new WeakSet<T.Scene>();
const down = new T.Vector3(0,-1,0);
// Underground V2 (95a46cc) and the eave, ridge and joinery of R4 (4cfd6b5).
const ink = {
  stone: 0x817d72, iron: 0x51585a, oak: 0x71553f, pale: 0xb99667, jade: 0x81ddd3,
  timber: 0x603a2b, slate: 0x2a5365, tile: 0x326172, ridge: 0x294c61,
  copper: 0xc38144, amber: 0xfbc873,
};

// Negative and positive X feet are a single instanced assembly. The etched
// rule and the open arc are a second batch. No image, bloom or light source.
function batch() {
  const parts: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, tint: number) {
    const flat = g.index ? g.toNonIndexed() : g;
    if (flat !== g) g.dispose();
    flat.deleteAttribute("uv");
    const c = new T.Color(tint);
    const rgb = new Float32Array(flat.getAttribute("position").count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    flat.setAttribute("color", new T.BufferAttribute(rgb, 3));
    parts.push(flat);
  }
  const bar = (w:number,h:number,d:number,x:number,y:number,tint:number,tilt=0) =>
    add(new T.BoxGeometry(w,h,d).rotateZ(tilt).translate(x,y,0),tint);
  const cap = (w:number,h:number,d:number,y:number,k:number,tint:number) =>
    add(new T.CylinderGeometry(k,1,h,4,1,false,Math.PI/4)
      .scale(w/Math.SQRT2,1,d/Math.SQRT2).translate(0,y,0),tint);
  function finish() {
    const joined = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    return joined;
  }
  return {add,bar,cap,finish};
}

function pier(near:boolean) {
  const b = batch();
  b.cap(.36,.214,.38,.107,.80,ink.stone);
  b.bar(.144,.812,.16,0,.602,ink.timber);
  b.bar(.238,.103,.25,0,.972,ink.slate);
  b.cap(.268,.084,.28,1.051,.62,ink.tile);
  if (near) {
    b.bar(.288,.042,.30,0,.219,ink.iron);
    b.bar(.162,.043,.176,0,.301,ink.copper);
    b.bar(.188,.047,.184,0,.918,ink.iron);
    b.bar(.172,.028,.182,0,1.099,ink.copper);
  }
  return b.finish();
}

// These three inlays are convex. A closed triangle fan on either face and
// a narrow rim also close the diameter of each half moon. This avoids
// pulling a general-purpose extrusion and triangulator into the Web build.
function phase(side:number) {
  const n = side ? 9 : 12;
  const vertices:number[] = [];
  for (const z of [-.063,.063]) for (let i=0;i<n;i++) {
    const a = (side===1 ? .5 : -.5)*Math.PI + i*Math.PI/(side ? 8 : 6);
    vertices.push(.043*Math.cos(a),.043*Math.sin(a),z);
  }
  const index:number[] = [];
  for (let i=1;i<n-1;i++) index.push(0,i+1,i, n,n+i,n+i+1);
  for (let i=0;i<n;i++) {
    const j = (i+1)%n;
    index.push(n+i,i,j, n+i,j,n+j);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  g.setIndex(index);
  const flat = g.toNonIndexed();
  g.dispose();
  flat.computeVertexNormals();
  return flat;
}

function sight(near:boolean) {
  const b = batch();
  // Through mortises. Both open ends of the arc terminate inside the shoes.
  b.bar(1.286,.144,.118,0,.753,ink.oak);
  for (const side of [-1,1]) b.bar(.104,.104,.132,side*.48,.839,ink.ridge);
  b.add(new T.TorusGeometry(.48,.032,4,near?18:10,Math.PI).translate(0,.817,0),ink.copper);
  // An open semicircle frames the landscape. The three inlaid discs read as
  // waxing, full and waning phases from either side of the wooden rule.
  if (near) {
    b.bar(1.182,.036,.172,0,.827,ink.slate);
    for (const i of [-1,0,1]) {
      const disk = phase(i);
      b.add(disk.translate(.22*i,.747,0), i ? ink.pale : ink.amber);
    }
  }
  for (const k of near ? [1,2,3,4,5] : [3]) {
    const a = Math.PI*k/6;
    b.bar(k===3 ? .064 : .035,k===3 ? .114 : .081,.077,.48*Math.cos(a),
      .817+.48*Math.sin(a), k===3 ? ink.jade : ink.iron, a-Math.PI/2);
  }
  return b.finish();
}

function assemble(base:number) {
  const root = new T.Group();
  root.name = name;
  root.position.set(center.x,base,center.z);
  root.quaternion.copy(rotation);
  const material = new T.MeshLambertMaterial({vertexColors:true});
  for (const near of [true,false]) {
    const group = new T.Group();
    group.name = near ? "near" : "middle";
    const supports = new T.InstancedMesh(pier(near),material,2);
    supports.name = "piers";
    for (const [i,u] of [-.64,.64].entries()) {
      supports.setMatrixAt(i,new T.Matrix4().makeTranslation(u,0,0));
    }
    supports.computeBoundingSphere();
    const hoop = new T.Mesh(sight(near),material);
    hoop.name = "sight";
    supports.receiveShadow = hoop.receiveShadow = true;
    group.add(supports,hoop);
    group.visible = false;
    root.add(group);
  }
  root.visible = false;
  root.updateMatrixWorld(true);
  return root;
}

function inspect(phys:Physics, terrain:R.Collider, water:Water) {
  const samples = [];
  let low = Infinity, high = -Infinity;
  // Center and 8 points per base span the entire tapered skirt. All feet
  // use the lower datum so the single wooden rule stays level on this slope.
  const probes = [[0,0,center.y]];
  for (const [u,y] of [[-.64,3.380598],[.64,3.371157]]) {
    for (const du of [0,-.18,.18]) for (const v of [0,-.19,.19]) {
      probes.push([u+du,v,y]);
    }
  }
  for (const [u,v,expected] of probes) {
    const p = new T.Vector3(u,.4,v).applyQuaternion(rotation).add(center);
    const hit = phys.world.castRayAndGetNormal(new R.Ray(p,down),.8,true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule);
    if (!hit || hit.collider.handle !== terrain.handle || !(hit.normal.y >= .96)) return "unsupported";
    p.y -= hit.timeOfImpact;
    const anchor = v===0 && (u===0 || Math.abs(u)===.64);
    if (!(Math.abs(p.y-expected) < (anchor ? .008 : .062))) return "ground-changed";
    if (water.surface(p.x,p.z,0) || water.surface(p.x,p.z,10.35) ||
        water.surface(p.x,p.z,19.25)) return "wet";
    low = Math.min(low,p.y);
    high = Math.max(high,p.y);
    samples.push({xyz:p.toArray(),ny:hit.normal.y});
  }
  if (high-low > .095) return "relief";
  const base = low-.018;
  // Reject existing solids, including anything hidden between the feet.
  // This is a read-only query shape, never added to the Rapier world.
  const occupied = phys.world.intersectionWithShape(
    new T.Vector3(center.x,base+.70,center.z),rotation,new R.Cuboid(.84,.72,.20),
    R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,phys.capsule,undefined,
    c=>c.handle!==terrain.handle);
  return occupied ? "blocked" : {base,high,samples};
}

/** Only the original frame callback advances visibility. No extra frame
 * request, query refresh, collision objects, interaction or storage. */
export function createMirrorNorth(scene:T.Scene,phys:Physics,canvas:HTMLCanvasElement,water:Water) {
  let checked=false,level=-1,root:T.Group|undefined;
  return (p:T.Vector3,camera:T.Camera,quality:number,underground:boolean) => {
    if (!root) {
      if (checked || underground || !(p.distanceToSquared(center)<=27**2)) return;
      const key=Math.floor(center.x/32)+","+Math.floor(center.z/32);
      const terrain=phys.chunks.get(key)?.[0];
      if (!terrain) return;
      checked=true;
      const result=present.has(scene) ? "duplicate" : inspect(phys,terrain,water);
      if (typeof result==="string") {
        canvas.dataset.m03MirrorNorth=JSON.stringify({status:"HOLD",reason:result});
        return;
      }
      root=assemble(result.base);
      scene.add(root);
      present.add(scene);
      canvas.dataset.m03MirrorNorth=JSON.stringify({status:"VISUAL_ONLY",...result});
    }
    const d=camera.position.distanceToSquared(center);
    const near=(quality===0?10:14)+(level===0?1:0);
    const far=(quality===0?22:27)+(level>=0?2:0);
    const next=underground||d>far**2 ? -1 : d<near**2 ? 0 : 1;
    if (next===level) return;
    root.visible=next>=0;
    root.children[0].visible=next===0;
    root.children[1].visible=next===1;
    level=next;
    canvas.dataset.m03MirrorNorthLod=String(level);
  };
}
