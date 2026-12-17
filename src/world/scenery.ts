import { edgeDistance, insideRing, RENDER_EDGE, type Exterior } from "../cartography/exterior";
import { instanceFeatures, exteriors } from "../cartography/active";
import { terraces } from "../cartography/stations";
import * as T from "three";
import { hillsideClusters } from "../cartography/valley-pass";
import { habitatPlants } from "../cartography/ravine-habitat";
import { riverPass, height, islands, path, reserved, trail } from "../land";
import { blockers } from "../nature";
import { plotsClear } from "./strata";
import survey from "./plots.json";
import pineTrial from "../../studio/examples/m02/jade-s43-return-pine-490-transplant.candidate.json";
import { RiderSight } from "./rider-sight";
import { time } from "../sky";
import type { Physics } from "../physics";
import { ridgeY } from "./ferry";

// This is the fixed backdrop survey, not the separate angular peak strips.
// Keep every unaffected transform identical. A rotated instance of the unit
// dodecahedron is contained by a sphere of radius max(scale); separating the
// sphere from the expanded land also protects faces spanning across the rim.
export function skylineScale(
  x: number, z: number, w: number, h: number, regions: readonly Exterior[],
) {
  const original = Math.max(
    1,
    (RENDER_EDGE + Math.max(54, w)) / Math.max(Math.abs(x), Math.abs(z)),
  );
  if (!regions.length) return original;
  const u = x * original, v = z * original, radius = Math.max(w, h, 54) + 8;
  if (regions.every(({ ring }) =>
    !insideRing(ring, u, v) && edgeDistance(ring, u, v) >= radius,
  )) return original;
  const length = Math.hypot(x,z);
  let scale = original;
  for (const { ring } of regions)
    for (const [a,b] of ring)
      scale = Math.max(scale, ((a*x + b*z)/length + radius)/length);
  return scale;
}

type StoneRelocation={id:string;old:readonly number[];next:readonly number[]};
let stoneRelocation:StoneRelocation|undefined;
let sampleStoneRead: {visual:[number,number,number];proxy:[number,number,number,number,number]}|undefined;
export const sampleStoneObservation=()=>sampleStoneRead;
/** Pin the exact original survey instance; both visual geometry and its
 * original streamed collider use this translation, without deleting either. */
export function mountSampleStoneRelocation(spec:StoneRelocation){
  const row=survey.stones[495];
  if((import.meta.env.VITE_WS_M02_RETURN_SAMPLE!=="1"&&import.meta.env.VITE_WS_U01_WEST_CHAIN!=="cut"&&import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT!=="lap")||stoneRelocation||spec.id!=="stone.495"||
    !row||Math.hypot(row[0]-spec.old[0],row[1]-spec.old[2])>1e-7||
    spec.old.length!==3||spec.next.length!==3||[...spec.old,...spec.next].some(x=>!Number.isFinite(x))||
    Math.hypot(spec.next[0]-spec.old[0],spec.next[2]-spec.old[2])>7.51)
    throw Error("M02 return scenery pin mismatch");
  stoneRelocation=spec;
}

type PineRead={instance:string;model:string;before:number[];matrixRoot:number[];proxy:number[];
  duplicatesAtOldRoot:number;parts:{model:string;matrixRoot:number[];material:string}[]};
let pineRead:PineRead|undefined;
export const readPineInspection=()=>pineRead;
// Display-only prefab registry. Coordinates and navigation remain owned by WorldCore.
export type SurveyStockReseat={plot:number;original:readonly number[];nextXZ:readonly [number,number];maxShiftM:number;maxSurfaceDeltaM:number};
export function scenery(scene: T.Scene, phys: Physics, collection: T.Object3D, reseat?:SurveyStockReseat) {
  const source=reseat&&survey.plants[reseat.plot];
  if(reseat&&(!Number.isSafeInteger(reseat.plot)||!source||source.length!==5||reseat.original.length!==5||
    source.some((n,i)=>n!==reseat.original[i])||reseat.nextXZ.some(n=>!Number.isFinite(n))||reseat.nextXZ.length!==2||
    !Number.isFinite(reseat.maxShiftM)||reseat.maxShiftM>6.8||reseat.maxShiftM<=0||
    !Number.isFinite(reseat.maxSurfaceDeltaM)||reseat.maxSurfaceDeltaM>2.85||reseat.maxSurfaceDeltaM<=0||
    Math.hypot(source[0]-reseat.nextXZ[0],source[1]-reseat.nextXZ[1])>reseat.maxShiftM))
    throw Error("Stock reseat needs the exact ordinary survey row");
  let reseated=false;
  const batches = new Map<
    string,
    { name: string; transforms: T.Matrix4[]; tints: number[] }
  >();
  // Actual GPU batch references only, private U01 preview. Nothing is
  // instantiated, made transparent, hidden or relocated for visibility.
  const riderSight=import.meta.env.VITE_WS_U01_SIGHT==="1"&&import.meta.env.VITE_WS_U01_NORTH==="1"&&
    import.meta.env.VITE_WS_U01_JOINT==="1"&&import.meta.env.VITE_WS_M02_WORLD==="1"?new RiderSight():undefined;
  const item = new T.Object3D();
  const pineObserve=import.meta.env.VITE_WS_U01_WEST_REV2_INSPECT==="1"||import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT==="lap";
  const pineMove=import.meta.env.VITE_WS_U01_WEST_PINE_TRANSPLANT==="1"||import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT==="lap";
  let pineSlot:{key:string;index:number}|undefined;
  pineRead=undefined;
  const place = (
    name: string,
    x: number,
    z: number,
    scale: number,
    angle = 0,
    y = height(x, z),
    slope = false,
    tint = 0xffffff,
    pineSource = false,
  ) => {
    const key = [
      name,
      Math.floor(x / 48),
      Math.floor(z / 48),
      Math.floor(y / 48),
    ].join("/");
    if (!batches.has(key))
      batches.set(key, { name, transforms: [], tints: [] });
    item.position.set(x, y, z);
    item.scale.setScalar(scale);
    item.rotation.set(0, angle, 0);
    if (slope) {
      const up = new T.Vector3(
        height(x - 0.5, z) - height(x + 0.5, z),
        1,
        height(x, z - 0.5) - height(x, z + 0.5),
      ).normalize();
      item.quaternion.premultiply(
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), up),
      );
    }
    batches.get(key)!.tints.push(tint);
    item.updateMatrix();
    if(pineSource)pineSlot={key,index:batches.get(key)!.transforms.length};
    batches.get(key)!.transforms.push(item.matrix.clone());
  };
  // The original seeded layout is frozen in plots.json. It is independent
  // of the number of mesh primitives used for each tree or stone.
  for (const [idx, row] of survey.plants.entries()) {
    const [x,z,s,angle,pink]=row, tracked=pineObserve&&idx===490, moved=pineMove&&tracked;
    if (plotsClear(x, z) || riverPass?.clear(x,z,2.4*s) || riverPass?.cliff(x,z)) continue;
    const y = x === 41 && z === -14 ? 36 : height(x, z);
    const high = y > 23 && !pink;
    const name = high ? "Pine_2" : "CommonTree_1";
    const tint = pink ? 0xff98bf : x < -87 && z < 87 ? 0x50c5a9 : high ? 0x5eac84 : 0xa8d763;
    const trial=reseat&&idx===reseat.plot;
    const X=trial?reseat!.nextXZ[0]:moved?pineTrial.selected.x:x,Z=trial?reseat!.nextXZ[1]:moved?pineTrial.selected.z:z,
      Y=trial||moved?height(X,Z):y;
    if(trial){
      if(tracked||plotsClear(X,Z)||reserved(X,Z,.62)||path(X,Z)<2.95||Math.abs(Y-y)>reseat!.maxSurfaceDeltaM||
        riverPass?.clear(X,Z,2.4*s)||riverPass?.cliff(X,Z)||(Y>23&&!pink)!==high)
        throw Error("Stock reseat would change vegetation class or conflict with protected old terrain");
      reseated=true;
    }
    if(moved&&(row.length!==5||row.some((v,i)=>v!==pineTrial.sameAsset.legacyRecord[i])||name!==pineTrial.sameAsset.model||
        Math.abs(Y-pineTrial.selected.root[1])>.001||Math.hypot(X-x,Z-z)>pineTrial.reservePolicy.maxShiftM||plotsClear(X,Z)))
      throw Error("Original tree and its verified transplant root do not match");
    const proxy=[X,Z,.34*s,Y,Y+5*s];
    place(name,X,Z,1.24*s,angle,Y-.1,false,tint,tracked);
    blockers.push(proxy);
    if(tracked)pineRead={instance:"plots.plants[490]",model:name,before:[x,z],matrixRoot:item.position.toArray(),proxy,
      duplicatesAtOldRoot:-1,parts:[]};
    if (s > 1.1 && y < 36 && !riverPass?.cliff(x+1.2,z) && !reserved(x + 1.2, z) && path(x + 1.2, z) > 2.1) {
      place(
        x < -86 ? "Fern_1" : "Bush_Common_Flowers",
        (trial?X:x) + 1.2,
        trial?Z:z,
        x < -86 ? 0.19 : 0.59,
        angle,
      );
    }
  }
  if(reseat&&!reseated)throw Error("Original stock plot is not rendered at its surveyed position");
  const pass = riverPass;
  if (pass) {
    const {trees,bushes}=hillsideClusters(pass,reserved,blockers);
    const habitat=habitatPlants(
      pass.habitatSites, pass.habitatGround,
      (x,z,pad)=>pass.habitatSafe(x,z,pad) && !reserved(x,z,pad),
      pass.habitatAt,
      [...blockers.map(([x,z,s])=>[x,z,s] as const), ...survey.stones.map(([x,z,s])=>[x,z,.55*s] as const),
        ...trees.map(o=>[o.x,o.z,1.42] as const)],
    );
    for(const o of [...trees,...bushes,...habitat.trees,...habitat.bushes])
      place(o.model,o.x,o.z,o.scale,o.yaw,o.root,false,o.tint);
    const stems=[...trees,...habitat.trees];
    pass.attachStems(stems);
    for(const o of stems)
      blockers.push([o.x,o.z,.30*o.scale,o.root,o.root+4*o.scale]);
  }
  for (const [i,[sourceX,sourceZ,s,angle]] of survey.stones.entries()) {
    const move=i===495?stoneRelocation:undefined;
    const x=move?.next[0]??sourceX,z=move?.next[2]??sourceZ;
    if(move&&(Math.abs(height(x,z)-move.next[1])>1e-5||plotsClear(x,z)||!!riverPass?.clear(x,z,s+1.3)))
      throw Error("M02 relocated stone must retain its real dry footing");
    if (plotsClear(x, z) || riverPass?.clear(x,z,s+1.3)) continue;
    const y = height(x, z);
    place(
      angle > 3 ? "Rock_Medium_3" : "Rock_Medium_1",
      x,
      z,
      0.57 * s,
      angle,
      y - 0.3 * s,
    );
    if (s > 0.9) {
      const proxy:[number,number,number,number,number]=[x,z,s*.8,y-1,y+s*.78];
      blockers.push(proxy);
      if(i===495&&(import.meta.env.VITE_WS_M02_RETURN_SAMPLE==="1"||!!import.meta.env.VITE_WS_U01_WEST_CHAIN))sampleStoneRead={visual:item.position.toArray(),proxy};
    }
    if (s > 1.7 && y < 37 && !riverPass?.cliff(x,z+s*.85) && path(x, z) > 4)
      place("Flower_3_Group", x, z + s * 0.85, 0.36, angle);
  }
  for (const [x, z, y, r] of islands)
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        px = x + Math.cos(a) * r * 0.78,
        pz = z + Math.sin(a) * r * 0.78;
      place(
        i % 2 ? "Flower_3_Group" : "Bush_Common_Flowers",
        px,
        pz,
        i % 2 ? 0.41 : 0.65,
        a,
        y,
      );
    }
  // Large, distant silhouettes stand outside the playable bounds. They must
  // never intrude into caves, and do not participate in physics.
  const skyline = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 1),
    new T.MeshLambertMaterial({ color: 0x55779a }),
    survey.skyline.length,
  );
  survey.skyline.forEach(([x, z, w, h, rot], i) => {
    const distance = skylineScale(x, z, w, h, exteriors);
    item.position.set(x * distance, -20, z * distance);
    item.scale.set(w, h, 54);
    item.rotation.set(0, rot, 0.13, "YXZ");
    item.updateMatrix();
    skyline.setMatrixAt(i, item.matrix);
  });
  if (exteriors.length) skyline.name = "forge-skyline";
  scene.add(skyline);
  // Orchard, gate sentinels, summit pines and the sacred tree on the high terrace.
  const trees: [string, number, number, number, number, number?][] = [
    ["CommonTree_1", -11.7, 110.5, 1.55, 1.63],
    ["CommonTree_1", 11.4, 111.5, 1.54, 2.6],
    ["Pine_2", 16.1, 102, 1.39, 0.8],
    ["CommonTree_1", -15, 92, 0.92, 1.42],
    ["Pine_2", -31.4, 83, 1.94, 0.4],
    ["CommonTree_1", -27.6, 78, 1.45, 0.3],
    ["Pine_2", 12, 80, 1.1, 1.53],
    ["CommonTree_1", 16, 78, 1.36, 0.3],
    ["CommonTree_1", -14, 82, 1.36, 0.83],
    ["Pine_2", -19, 80, 1.82, 2.58],
    ["CommonTree_1", 29, -9, 0.9, 1.4, 36],
    ["Pine_2", 40, -14, 1.26, 0.26, 36],
    ["CommonTree_1", 69, -34, 1.04, 1.7, 48],
    ["CommonTree_1", 53, 112, 1.2, 1.9],
    ["CommonTree_1", 70, 111, 1.45, 0.63],
    ["Pine_2", 68, 103, 1.25, 0.3],
    ["Pine_2", 52, 101, 1.47, 0.85],
    ["TwistedTree_1", -150, -19, 0.78, -0.3],
    ["CommonTree_1", -139, -21, 1.47, 0.1],
    ["Pine_2", -137, -43, 1.63, 0.8],
    ["Pine_2", -150, -48, 1.3, 2.4],
    ["TwistedTree_1", -149, -91, 0.8, 0],
    ["Pine_2", -139, -88, 1.59, 1.23],
    ["Pine_2", 153, -137, 0.92, 1.3, ridgeY],
    ["TwistedTree_1", 175, -205, 0.65, 2.54, 112],
    ["CommonTree_1", 122.2, -232, 1.15, 2.3, 100],
    ["CommonTree_1", 138.6, -235, 1.45, 1.4, 100],
    ["CommonTree_1", 124.9, -209, 0.92, 1.65, 100],
    ["CommonTree_1", 135.3, -210, 0.71, 0.8, 100],
  ];
  for (const [id, x, z, s, a, y = height(x, z)] of trees) {
    place(
      id,
      x,
      z,
      s,
      a,
      y - 0.05,
      false,
      id === "TwistedTree_1" ||
        x === 11.4 ||
        x === 29 ||
        x === -15 ||
        (y === 100 && x !== 135.3)
        ? 0xff9dbe
        : x < 0
          ? 0x5bc9a5
          : 0x96ca57,
    );
    phys.disc(
      x,
      y + 2 * s,
      z,
      (id === "TwistedTree_1" ? 1.05 : 0.34) * s,
      2.15 * s,
    );
  }
  // Sweep around the fork. Leave an uninterrupted view of the falls.
  for (let i = 0; i < 21; i++) {
    const z = 120 - i * 1.34,
      x = trail(z) + Math.sin(i * 2.3) * 0.18;
    place(
      "RockPath_Round_Wide",
      x,
      z,
      0.52 + 0.17 * Math.sin(i * 0.63),
      i * 0.71,
      height(x, z) + 0.017,
      true,
    );
  }
  for (const [x, z, size] of [
    [-3, 116, 0.9],
    [4.8, 115, 0.9],
    [-6, 111, 0.97],
    [6, 107, 1.3],
    [-13, 96, 1.3],
    [9, 92, 1.4],
    [-6.4, 87, 0.94],
    [4.6, 88, 1.2],
    [-20, 91, 1.45],
    [39, 89, 1.3],
  ]) {
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4,
        X = x + Math.cos(a) * 1.2,
        Z = z + Math.sin(a) * 0.86;
      if (path(X, Z) < 1.38 || reserved(X, Z)) continue;
      place(
        ["Bush_Common_Flowers", "Fern_1", "Flower_3_Group", "Fern_1"][j % 4],
        X,
        Z,
        size * [0.55, 0.12, 0.38, 0.09][j % 4],
        a,
        height(X, Z) - 0.06,
        true,
      );
    }
  }
  for (const [x, z, y, r] of islands) {
    for (let j = 0; j < 20; j++) {
      const angle = j * 1.7,
        X = x + Math.sin(angle) * r,
        Z = z + Math.cos(angle) * r;
      place(
        "Prop_Vine1",
        X,
        Z,
        0.69 + r * 0.075 * Math.cos(j) ** 2,
        angle,
        y - 0.23,
      );
    }
  }
  for (const x of [56, 66, 75, 80]) {
    place(
      "Prop_WoodenFence_Single",
      x,
      117.75,
      1,
      0,
      height(x, 117.75) - 0.07,
      true,
    );
    phys.box(x, height(x, 117.75) + 0.31, 117.75, 2, 0.71, 0.12);
  }
  place("Prop_Wagon", 66.2, 113.45, 0.85, Math.PI / 2);
  phys.box(65.37, 6.94, 113.45, 3.15, 1.15, 1.46);
  for (const [x, y, z, s] of [
    [62.98, 6.5, 113.45, 0.79],
    [57.5, 6.5, 113.45, 0.92],
    [-145.86, -9.7, -77, 0.74],
    [-141.2, -9.7, -80, 0.84],
  ]) {
    place("Prop_Crate", x, z, s, 0.16, y);
    phys.box(x, y + s * 0.53, z, s, s * 1.06, s, 0.16);
  }
  for (const [x, y, z] of [
    [56.1, 12.8, 112.6],
    [65, 13.3, 112.56],
    [-147, 13.5, -23.1],
    [-141.4, 13.5, -23.1],
    [-141.5, 11.8, -38.5],
    [-146.5, 11.8, -38.5],
  ]) {
    place("Prop_Vine1", x, z, 1.2, 0, y);
  }
  for (let i = 0; i < 14; i++) {
    const x = 53.5 + i * 2.14,
      z = 116 + 0.09 * Math.sin(i);
    place(
      "RockPath_Round_Wide",
      x,
      z,
      1.04,
      Math.PI * (i % 2),
      height(x, z) + 0.016,
      true,
    );
  }
  for (let i = 0; i < 8; i++)
    place(
      "RockPath_Round_Wide",
      -144,
      -21.8 - i * 2.11,
      1.06,
      (i % 2) * Math.PI,
      height(-144, -21.8 - i * 2.11) + 0.03,
      true,
    );
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = -144 + s * (3.6 + 0.68 * Math.sin(i * 2.4)),
        z = -40 - i * 2.21;
      const size = 0.59 + 0.34 * Math.cos(i) ** 2;
      place(
        i % 2 ? "Rock_Medium_1" : "Rock_Medium_3",
        x,
        z,
        size,
        i * 0.7,
        8.02,
      );
      phys.disc(x, 8.6, z, size, 0.68);
      place("Fern_1", x, z, 0.23, i * 0.8, 8.57);
    }
    for (let j = 0; j < 6; j++) {
      const x = -144 + s * (3.9 + j * 0.76),
        z = -22 + j * 0.8;
      place(
        j % 2 ? "Bush_Common_Flowers" : "Fern_1",
        x,
        z,
        j % 2 ? 0.8 : 0.24,
        j * 1.7,
      );
    }
    for (const x of [61, 82]) {
      for (let j = 0; j < 5; j++)
        place(
          j % 2 ? "Flower_3_Group" : "Bush_Common_Flowers",
          x + s * (2.85 + j * 0.67),
          114.46 + 0.21 * Math.sin(j * 2),
          j % 2 ? 0.39 : 0.54,
          j * 2,
        );
    }
    for (let i = 0; i < 9; i++) {
      const a = s * (0.5 + i * 0.28);
      place(
        i % 2 ? "Flower_3_Group" : "Bush_Common_Flowers",
        171 + 6.6 * Math.cos(a),
        -208 + 6.6 * Math.sin(a),
        i % 2 ? 0.48 : 0.76,
        i * 2,
        112,
      );
      if (i > 2)
        place(
          "Fern_1",
          130 + Math.sin(a) * 8,
          -233 + Math.cos(a) * 8,
          0.39,
          i,
          100,
        );
    }
  }
  // High gardens use the same registered instances, wind shader, tints and
  // distance buckets as the meadow; the cardinal paths stay completely clear.
  for (const f of terraces) {
    if (!["iris", "lookout", "spire"].includes(f.id)) continue;
    const [x, y, z] = f.points[0],
      r = f.width ?? 9;
    for (let i = 0; i < 108; i++) {
      const a = i * 2.39996,
        radius = r * (0.53 + 0.424 * (0.5 + 0.5 * Math.cos(i * 0.431)));
      const dx = Math.cos(a) * radius,
        dz = Math.sin(a) * radius;
      if (
        Math.abs(dx) < 2.22 ||
        Math.abs(dz) < 2.08 ||
        (f.id === "lookout" && dx > 1 && dz > -2) ||
        (f.id === "spire" && dz < -2.3 && Math.abs(dx) < 3.5)
      )
        continue;
      place(
        i % 6 === 0
          ? "Bush_Common_Flowers"
          : i % 4 === 0
            ? "Fern_1"
            : "Flower_3_Group",
        x + dx,
        z + dz,
        i % 6 === 0 ? 0.63 : i % 4 === 0 ? 0.14 : 0.46,
        i * 0.7,
        y - 0.015,
      );
    }
    for (const a of f.id === "iris"
      ? [0.74, 2.43, 3.82, 5.47]
      : f.id === "lookout"
        ? [2.37, 3.9]
        : [0.72, 2.43]) {
      const X = x + 0.68 * r * Math.cos(a),
        Z = z + 0.68 * r * Math.sin(a);
      const pink = a < 3;
      place(
        pink ? "CommonTree_1" : "Pine_2",
        X,
        Z,
        pink ? 1.06 : 1.28,
        a,
        y - 0.035,
        false,
        pink ? 0xff9dc4 : 0x83c377,
      );
      phys.disc(X, y + 2, Z, 0.4, 2.1);
    }
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4;
      place(
        "Prop_Vine1",
        x + r * Math.cos(a),
        z + r * Math.sin(a),
        0.85 + 0.21 * Math.sin(a),
        a,
        y - 0.41,
      );
    }
  }
  // Studio instances join the same spatial batches, LOD and foliage shader.
  // Rapier owns solid trunks. Give only the camera an extra clearance probe
  // for the moving canopy, using actual approved leaf primitive extents.
  const crowns: T.Box3[] = [];
  const extents = new Map<string, T.Box3>();
  for (const f of instanceFeatures) {
    const [x, y, z] = f.points[0],
      name = f.model!,
      s = f.scale ?? 1,
      yaw = T.MathUtils.degToRad(f.yaw ?? 0);
    place(name, x, z, s, yaw, y, false, f.tint ?? 0xffffff);
    if (/Tree|Pine/.test(name)) {
      collection.getObjectByName(name)!.traverse((part) => {
        if (!(part instanceof T.Mesh) || !/^Leaves_/.test(part.material.name))
          return;
        const g = part.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        crowns.push(
          g.boundingBox.clone().applyMatrix4(item.matrix).expandByScalar(0.12),
        );
      });
    }
    if (!f.solid) continue;
    if (!extents.has(name))
      extents.set(
        name,
        new T.Box3().setFromObject(collection.getObjectByName(name)!),
      );
    const b = extents.get(name)!,
      size = b.getSize(new T.Vector3()).multiplyScalar(s);
    const center = b
      .getCenter(new T.Vector3())
      .multiplyScalar(s)
      .applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    if (/Tree|Pine/.test(name))
      phys.disc(x, y + size.y * 0.35, z, 0.35 * s, size.y * 0.35);
    else
      phys.box(
        x + center.x,
        y + center.y,
        z + center.z,
        size.x,
        size.y,
        size.z,
        yaw,
      );
  }
  if(pineRead){
    const proof=pineRead;
    proof.duplicatesAtOldRoot=[...batches.values()].filter(x=>x.name===proof.model).flatMap(b=>b.transforms)
      .filter(m=>Math.hypot(m.elements[12]-proof.before[0],m.elements[14]-proof.before[1])<.001).length;
    if(proof.duplicatesAtOldRoot!==(pineMove?0:1))throw Error("Unexpected duplicate of original tree render row");
  }
  const swaying = new Set<T.Material>();
  const cells: {
    mesh: T.InstancedMesh;
    center: T.Vector3;
    level: number;
    decor: boolean;
    radius: number;
  }[] = [];
  for (const [key, { name, transforms, tints }] of batches) {
    const far =
      name === "CommonTree_1"
        ? "CommonTree_5"
        : name === "Pine_2"
          ? "Pine_5"
          : "";
    const center = new T.Vector3().setFromMatrixPosition(transforms[0]);
    const decor = /Flower|Fern|Bush|Vine|Fence|Path|Crate/.test(name);
    for (const variant of far ? [name, far] : [name]) {
      const model = collection.getObjectByName(variant);
      if (!model) throw Error("Missing asset " + variant);
      model.traverse((part) => {
        if (!(part instanceof T.Mesh)) return;
        const mat = part.material as T.MeshStandardMaterial;
        const canopy = /^Leaves_(NormalTree|TwistedTree|Pine)$/.test(mat.name);
        if (!swaying.has(mat)) {
          mat.metalness = 0;
          mat.roughness = 0.91;
          mat.normalScale.setScalar(0.4);
        }
        if (/Leaves|Flowers|Vine/.test(mat.name) && !swaying.has(mat)) {
          swaying.add(mat);
          mat.customProgramCacheKey = () =>
            canopy ? "windstars-canopy" : "windstars-foliage";
          mat.onBeforeCompile = (shader) => {
            shader.uniforms.windTick = time;
            shader.vertexShader =
              "uniform float windTick;\n" +
              shader.vertexShader.replace(
                "#include <begin_vertex>",
                `
           #include <begin_vertex>
           float sway=.018*max(position.y,0.)*sin(windTick*1.57+instanceMatrix[3].x*.66+position.z*.53);
           transformed.x+=sway;
           transformed.z+=sway*.31;
         `,
              );
            if (canopy) {
              shader.vertexShader =
                "varying vec3 leafTint; varying float leafHeight;\n" +
                shader.vertexShader.replace(
                  "#include <color_vertex>",
                  "#include <color_vertex>\nleafTint=instanceColor;leafHeight=position.y;",
                );
              shader.fragmentShader =
                "varying vec3 leafTint; varying float leafHeight;\n" +
                shader.fragmentShader.replace(
                  "#include <color_fragment>",
                  `
             float luma=dot(diffuseColor.rgb,vec3(.26,.65,.09));
             float t=clamp(leafHeight*.126+luma*.95+.085*sin(vLand.x*2.1+vLand.z)-.15,.0,1.);
             float bands=.41+.34*smoothstep(.35,.46,t)+.45*smoothstep(.64,.79,t);
             vec3 pigment=leafTint*bands+vec3(.012,.03,.052)*(1.-t);
             vec3 sunlight=vec3(.12,.09,.02)*smoothstep(.83,1.,t);
             diffuseColor.rgb=(pigment+sunlight)*(.57+min(.7,1.4*luma));

           `,
                );
            }
          };
        }
        const cluster = new T.InstancedMesh(
          part.geometry,
          mat,
          transforms.length,
        );
        cluster.name = "cc0/" + variant + "/" + key;
        const tinted =
          canopy ||
          (!/Tree|Pine/.test(name) && tints.some((c) => c !== 0xffffff));
        transforms.forEach((matrix, i) => {
          cluster.setMatrixAt(i, matrix);
          if (tinted)
            cluster.setColorAt(
              i,
              new T.Color(
                canopy && tints[i] === 0xffffff ? 0x85bc62 : tints[i],
              ),
            );
        });
        if(pineSlot?.key===key&&pineRead){
          const actual=new T.Matrix4();cluster.getMatrixAt(pineSlot.index,actual);
          pineRead.parts.push({model:variant,matrixRoot:new T.Vector3().setFromMatrixPosition(actual).toArray(),material:mat.name});
        }
        cluster.castShadow = variant === name;
        cluster.receiveShadow = true;
        cluster.computeBoundingSphere();
        if(riderSight&&/Tree|Pine/.test(name))riderSight.add(cluster);
        scene.add(cluster);
        cells.push({
          mesh: cluster,
          center,
          level: far ? (variant === name ? 1 : 2) : 0,
          decor,
          radius: cluster.boundingSphere!.radius,
        });
      });
    }
  }
  const ray = new T.Ray(),
    hit = new T.Vector3();
  const clearance = (origin: T.Vector3, back: T.Vector3, distance: number) => {
    if (crowns.length === 0) return distance;
    ray.set(origin, back);
    for (const a of crowns) {
      if (a.containsPoint(origin) || !ray.intersectBox(a, hit)) continue;
      distance = Math.min(distance, hit.distanceTo(origin));
    }
    return distance;
  };
  const update = (camera: T.Camera, q: number, underground: boolean) => {
    skyline.visible = !underground;
    for (const { mesh, center, level, decor, radius } of cells) {
      const d = center.distanceTo(camera.position);
      const close = d < [54, 78, 106, 135][q];
      mesh.visible =
        d < radius + (decor ? [52, 75, 100, 148] : [158, 214, 292, 395])[q] &&
        (level === 0 || level === (close ? 1 : 2));
    }
  };
  return Object.assign(update, { clearance, riderSight });
}
