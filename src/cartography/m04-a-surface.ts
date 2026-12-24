// M04-A / dry meadow, render-only. Imported solely by the opt-in R8 Web transform.
// The native scene owns geometry, materials, original blockers and the two terrain LODs.
import * as T from "three";

export type Triple = [number, number, number];
export type Plant = "Fern_1" | "Flower_3_Group" | "Bush_Common_Flowers" | "bloom5" | "bloom9";
export type Stamp = {
  kind: Plant;
  xyz: Triple;
  q: [number, number, number, number];
  s: number;
  tint: number;
  through: 0 | 1 | 2;
};
export type Island = {
  site: "windcomb" | "petalshade";
  bounds: [number, number, number, number];
  crown: { root: Triple; tint: number };
  rocks: Triple[];
  // Sparse grid samples use multipliers in Linear-sRGB, no changes to height or indices.
  washes: [number, number, number, number, number][];
  plants: Stamp[];
};
export type Habitat = { world: "windstars"; lane: "M04-A"; schema: 1; islands: Island[] };

// A build receipt is also checked at the Vite boundary. Keep model, transform
// and footprint limits here so an invalid local plan cannot mount extra scenery.
function checkIsland(patch: Island) {
  const wind = patch.site === "windcomb";
  const expected = wind ? [-38,114,-19,135] : [-63,111,-42,132];
  const rockSlots = wind ? [[-29.01969,120.8582],[-32.51497,129.5648]]
                         : [[-56.50741,121.7648],[-53.76458,124.61217]];
  const tree = wind ? [-27.42764,125.10043] : [-48.08399,118.84665];
  const mismatch = (p:Triple,ref:number[]) =>
    p.length !== 3 || !p.every(Number.isFinite) || Math.hypot(p[0]-ref[0],p[2]-ref[1])>.00006;
  if ((!wind && patch.site !== "petalshade") || patch.bounds.length!==4 ||
      patch.bounds.some((v,i)=>v!==expected[i]) || patch.rocks.length!==2 ||
      patch.rocks.some((p,i)=>mismatch(p,rockSlots[i])) || mismatch(patch.crown.root,tree) ||
      patch.crown.tint!==(wind?0xe7bf57:0xff8b9d) || patch.plants.length<25 || patch.plants.length>160)
    throw Error("Unexpected meadow host");
  const [x0,z0,x1,z1]=expected;
  const within=(x:number,z:number)=>x>x0&&x<x1&&z>z0&&z<z1;
  const kinds=["Fern_1","Flower_3_Group","Bush_Common_Flowers",wind?"bloom5":"bloom9"];
  for (const p of patch.plants) {
    const [x,y,z]=p.xyz;
    if (!kinds.includes(p.kind) || p.xyz.length!==3 || ![x,y,z,p.s,...p.q].every(Number.isFinite) ||
        !within(x,z) || y<6.9 || y>21.6 || p.s<.16 || p.s>.8 || p.q.length!==4 ||
        Math.abs(Math.hypot(...p.q)-1)>.00001 || ![0,1,2].includes(p.through) ||
        !Number.isInteger(p.tint) || p.tint<0 || p.tint>0xffffff)
      throw Error("Invalid measured plant");
  }
  for (const [x,z,...rgb] of patch.washes) {
    if (!within(x,z) || !Number.isInteger(x)||!Number.isInteger(z)||rgb.length!==3 ||
        !rgb.every(n=>Number.isFinite(n)&&n>.3&&n<1.85)) throw Error("Invalid terrain tint");
  }
}

const focusMaterial = (original: T.Material, islands: Island[]) => {
  // Match exact existing matrix roots in the vertex shader, never a whole 48 m tile.
  const mat = original.clone();
  const key = original.customProgramCacheKey();
  mat.name = "m04-a/lichen";
  mat.customProgramCacheKey = () => key + "-m04a-lichen1";
  const roots: T.Vector4[] = Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0));
  for (const patch of islands) {
    patch.rocks.forEach(([x, y, z], i) => {
      roots[(patch.site === "windcomb" ? 0 : 2) + i].set(x, y, z, patch.site === "windcomb" ? 1 : -1);
    });
  }
  mat.onBeforeCompile = (shader, renderer) => {
    original.onBeforeCompile(shader, renderer);
    const vs = "vLand=(modelMatrix*landPoint).xyz;";
    const fs = "float band=.83+";
    if (!shader.vertexShader.includes(vs) || !shader.fragmentShader.includes(fs))
      throw Error("M04-A requires the reviewed paintWorld stone hook");
    shader.uniforms.m04Faces = { value: roots };
    shader.vertexShader = "uniform vec4 m04Faces[4]; varying vec4 vM04Slab;\n" +
      shader.vertexShader.replace(vs, vs + `
        vM04Slab = vec4(0.);
        for (int k=0; k<4; ++k) {
          vec3 d = instanceMatrix[3].xyz - m04Faces[k].xyz;
          if (dot(d,d)<.000001) vM04Slab=m04Faces[k];
        }
      `);
    // The brush, clock, normal and light belong to paintWorld. Mineral seams run
    // obliquely through the pair. Lichen collects on bright upward-facing facets.
    shader.fragmentShader = "varying vec4 vM04Slab;\n" + shader.fragmentShader.replace(fs, `
      if (abs(vM04Slab.w) > .5) {
        vec3 ledge = vLand - vM04Slab.xyz;
        vec3 grain04 = texture2D(brush,vec2(.43,.64)*ledge.y + ledge.xz*.78).rgb;
        float sun04=clamp(.38 + .28*ray + .26*N.y + .22*dab.g, .15, 1.);
        float breeze = step(0., vM04Slab.w);
        vec3 shade04 = mix(vec3(.155,.11,.23),vec3(.046,.125,.193),breeze);
        vec3 mantle04 = mix(vec3(.54,.175,.22), vec3(.207,.395,.128),breeze);
        vec3 quartz04 = mix(vec3(.92,.62,.44), vec3(.92,.79,.515),breeze);
        float fault04 = dot(ledge,vec3(.175*vM04Slab.w,1.,.245))
                        + .24*(dab.g-.5) + .095*(grain04.r-.5);
        float cracks04 = min(abs(fault04 - 1.63), abs(fault04 - 1.925)*2.7);
        float fine04 = (1.-smoothstep(.031,.088,cracks04))*smoothstep(.23,.52,grain04.b+.16*dab.r);
        float moss04 = smoothstep(.64,.84,N.y*.53+.31*grain04.g+.39*dab.r+.063*ledge.y);
        float rim04 = smoothstep(.67,.89,N.y*.43+.51*grain04.r+.16*dab.g);
        vec3 wash04 = mix(shade04,mantle04+rim04*vec3(.28,.17,.016),moss04);
        wash04 = mix(wash04,quartz04,fine04*.89);
        float edge04 = 1.-smoothstep(45.,72.,distance(cameraPosition,vM04Slab.xyz));
        float light04 = .075 + .925*uLight;
        outgoingLight = mix(outgoingLight, wash04*sun04*light04,
                            (.35+.28*moss04+.29*fine04)*edge04);
      }
    ` + fs);
  };
  return mat;
};

function parts(scene: T.Scene, collection: T.Object3D, kind: Plant) {
  const pieces: T.Mesh[] = [];
  if (kind === "bloom5" || kind === "bloom9") {
    const n = kind === "bloom5" ? 86 : 110;
    // Strictly reuse the two original hand-built cupped flowers and their wind/foot program.
    scene.traverse(o => {
      if (!pieces.length && o instanceof T.InstancedMesh && o.name === "wildflowers" &&
          o.geometry.index?.count === n*3) pieces.push(o);
    });
  } else {
    collection.getObjectByName(kind)?.traverse(o => {
      if (o instanceof T.Mesh) pieces.push(o);
    });
  }
  if (!pieces.length || pieces.some(p => Array.isArray(p.material))) throw Error("Missing approved part: " + kind);
  return pieces;
}

function makeBatch(piece: T.Mesh, stamps: Stamp[], tile: string, index: number) {
  const mesh = new T.InstancedMesh(piece.geometry, piece.material, stamps.length);
  const kind = stamps[0].kind, native = kind.startsWith("bloom");
  mesh.name = tile + "/" + kind + "/" + index;
  mesh.frustumCulled = true;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  const t = new T.Object3D();
  let scale = 0;
  for (let i = 0; i < stamps.length; ++i) {
    const row = stamps[i];
    t.position.fromArray(row.xyz);
    t.quaternion.fromArray(row.q);
    t.scale.setScalar(row.s);
    t.updateMatrix();
    mesh.setMatrixAt(i, t.matrix);
    mesh.setColorAt(i, new T.Color(row.tint));
    scale = Math.max(scale, row.s);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor!.needsUpdate = true;
  // bloom.ts maximum displacement: wind .157 + foot .348 + gust .6, scaled by local y².
  // Include the camera fade to root-.05. E09 sway is 1.89% of local height.
  const padding = native ? 1.45*scale+.055 : .05*scale+.005;
  const tiers = [0, 1, 2].map(l => {
    const count = stamps.filter(s => s.through >= l).length;
    if (!count) return;
    mesh.count = count;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    const box = mesh.boundingBox!.clone().expandByScalar(padding);
    const sphere = mesh.boundingSphere!.clone();
    sphere.radius += padding;
    return { box, sphere, count };
  });
  function tier(l: number) {
    const state = tiers[l];
    mesh.visible = !!state;
    mesh.count = state?.count ?? 0;
    if (!state) return;
    mesh.boundingBox!.copy(state.box);
    mesh.boundingSphere!.copy(state.sphere);
  }
  tier(0);
  return { mesh, tier, tiers, stamps, padding };
}

function plantTile(scene: T.Scene, collection: T.Object3D, patch: Island) {
  const node = new T.Group(), box = new T.Box3();
  node.name = "m04-a/L0/" + patch.site;
  const batches = [...new Set(patch.plants.map(p => p.kind))].flatMap(kind => {
    const rows = patch.plants.filter(p => p.kind === kind).sort((a,b) => b.through - a.through);
    return parts(scene, collection, kind).map((part,i) => makeBatch(part, rows, node.name, i));
  });
  for (const batch of batches) {
    node.add(batch.mesh);
    box.union(batch.mesh.boundingBox!);
  }
  const center = box.getCenter(new T.Vector3());
  let level = 0;
  function update(camera: T.Camera, quality: number, below: boolean) {
    const d = center.distanceTo(camera.position);
    const next = below ? 3 : d < 13 ? 0 : d < 21 ? 1 : d < (quality === 0 ? 28 : 36) ? 2 : 3;
    if (next === level) return;
    level = next;
    node.visible = level !== 3;
    for (const b of batches) b.tier(level);
  }
  return { node, box, center, batches, update, level: () => level };
}

export function mountHabitat(scene: T.Scene, collection: T.Object3D, plan: Habitat) {
  if (plan.world !== "windstars" || plan.lane !== "M04-A" || plan.schema !== 1 ||
      !plan.islands.length || plan.islands.length > 2 || new Set(plan.islands.map(p => p.site)).size !== plan.islands.length)
    throw Error("M04-A habitat mismatch");
  plan.islands.forEach(checkIsland);
  const tiles = plan.islands.map(p => plantTile(scene, collection, p));
  const rocks = new Set<T.InstancedMesh>();
  const crowns: { mesh: T.InstancedMesh; i: number; was: T.Color; tint: T.Color }[] = [];
  const paints: { rgb: T.BufferAttribute; i: number; was: T.Color; tint: T.Color }[] = [];
  const all: T.InstancedMesh[] = [], floors: T.Mesh[] = [];
  scene.traverse(o => {
    if (o instanceof T.InstancedMesh && o.name.startsWith("cc0/")) all.push(o);
    if (o instanceof T.LOD) {
      const near = o.levels[0]?.object, far = o.levels[1]?.object;
      if (!(near instanceof T.Mesh) || !(far instanceof T.Mesh) || near.material.name !== "valley-floor") return;
      if (far.geometry.attributes.color !== near.geometry.attributes.color)
        throw Error("M04-A terrain colour lost shared LOD binding");
      floors.push(near);
    }
  });
  const m = new T.Matrix4(), p = new T.Vector3();
  function pin(root: Triple, prefix: RegExp, material: string) {
    const matches: { mesh: T.InstancedMesh; i: number }[] = [];
    const target = new T.Vector3(...root);
    for (const mesh of all) {
      if (!prefix.test(mesh.name) || (mesh.material as T.Material).name !== material) continue;
      for (let i = 0; i < mesh.count; ++i) {
        mesh.getMatrixAt(i, m);
        if (p.setFromMatrixPosition(m).distanceToSquared(target) < 1e-8) matches.push({ mesh,i });
      }
    }
    if (matches.length !== 1) throw Error("Lost unique M04-A host at " + root);
    return matches[0];
  }
  for (const patch of plan.islands) {
    for (const id of [1,5]) {
      const { mesh, i } = pin(patch.crown.root, new RegExp("^cc0/CommonTree_"+id+"/"), "Leaves_NormalTree");
      const was = new T.Color();
      mesh.getColorAt(i, was);
      crowns.push({ mesh,i,was,tint: new T.Color(patch.crown.tint) });
    }
    for (const root of patch.rocks) rocks.add(pin(root, /^cc0\/Rock_Medium_[13]\//, "Rocks").mesh);
    const [x0,z0,x1,z1] = patch.bounds;
    const map = new Map(patch.washes.map(row => [row[0]+","+row[1],row]));
    const found = new Map<string,T.Color[]>();
    for (const mesh of floors) {
      const { position, color } = mesh.geometry.attributes;
      if (position.getX(0)>x1 || position.getZ(0)>z1 ||
          position.getX(position.count-1)<x0 || position.getZ(position.count-1)<z0) continue;
      // A station on a tile boundary belongs to both copies of the shared world vertex.
      for (let i = 0; i < position.count; ++i) {
        const x=position.getX(i), z=position.getZ(i);
        if (x<=x0 || x>=x1 || z<=z0 || z>=z1) continue;
        const k=x+","+z, row = map.get(k);
        if (!row) continue;
        const was=new T.Color().fromBufferAttribute(color as T.BufferAttribute,i);
        const tint=was.clone().multiply(new T.Color(row[2],row[3],row[4]));
        paints.push({rgb: color as T.BufferAttribute,i,was,tint});
        const group=found.get(k)??[];
        group.push(tint);
        found.set(k,group);
      }
    }
    // B24 samples its seeded colour jitter separately on each tile. Where a
    // painted vertex has two copies, blend in linear colour once and retain
    // the distinct source values for exact deactivation.
    for (const colors of found.values()) {
      if (colors.length < 2) continue;
      const common = new T.Color(0,0,0);
      for (const c of colors) common.add(c);
      common.multiplyScalar(1/colors.length);
      for (const c of colors) c.copy(common);
    }
    if (found.size !== patch.washes.length) throw Error("M04-A terrain vertex or seam missing");
  }
  // R8 gives Rock_Medium_1 and _3 separate material slots (16,17) with
  // identical settings and one map. Only share the accent when the live materials agree.
  const original = new Map<T.InstancedMesh,T.MeshStandardMaterial>();
  for (const mesh of rocks) {
    if (!(mesh.material instanceof T.MeshStandardMaterial)) throw Error("Expected R8 stone shader");
    original.set(mesh,mesh.material);
  }
  const source=[...original.values()][0];
  if (!source || [...original.values()].some(v=>
    v.map!==source.map || v.normalMap!==source.normalMap || v.side!==source.side ||
    v.roughness!==source.roughness || v.metalness!==source.metalness || v.flatShading!==source.flatShading ||
    v.vertexColors!==source.vertexColors || v.alphaTest!==source.alphaTest ||
    v.transparent!==source.transparent || !v.color.equals(source.color) || !v.emissive.equals(source.emissive) ||
    v.customProgramCacheKey()!==source.customProgramCacheKey())) throw Error("Changed stone slot");
  const mineral = focusMaterial(source,plan.islands);
  let enabled = false, closed = false;
  function setVisual(on: boolean) {
    if (closed || enabled === on) return;
    for (const tile of tiles) {
      if (on) scene.add(tile.node);
      else tile.node.removeFromParent();
    }
    for (const [mesh,prior] of original) mesh.material = on ? mineral : prior;
    for (const c of crowns) {
      c.mesh.setColorAt(c.i,on ? c.tint : c.was);
      c.mesh.instanceColor!.needsUpdate = true;
    }
    const dirty=new Set<T.BufferAttribute>();
    for (const paint of paints) {
      const value = on ? paint.tint : paint.was;
      paint.rgb.setXYZ(paint.i,value.r,value.g,value.b);
      dirty.add(paint.rgb);
    }
    for (const attr of dirty) attr.needsUpdate = true;
    enabled = on;
  }
  function update(camera: T.Camera, quality: number, underground: boolean) {
    if (enabled) for (const tile of tiles) tile.update(camera,quality,underground);
  }
  function dispose() {
    if (closed) return;
    setVisual(false);
    closed = true;
    for (const tile of tiles) for (const b of tile.batches) b.mesh.dispose();
    mineral.dispose();
  }
  setVisual(true);
  return { setVisual, update, dispose, tiles, crowns, rocks, mineral, paints };
}
