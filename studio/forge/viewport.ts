import {cells, cellAt, openJoin} from "../../src/cartography/cells";
import { sculptExisting } from "../../src/cartography/regional-rock";
import * as T from "three";
import { buildWest } from "../../src/cartography/west-cuts";
import { hostWestSegments,sculptWest,westSection } from "../../src/cartography/west-sweep";
import { mineX } from "../../src/world/strata";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Built } from "./compile";
import type { Point } from "../../src/cartography/layout";
import { indexOf, within, type Field } from "../../src/cartography/region";
import { track } from "../../src/cartography/paths";
import { ribbon } from "../../src/cartography/roads";
import { bankMesh, bankTimber } from "../../src/cartography/bank-span";
import { timberHouse } from "../../src/world/timber";
import type { Layer } from "../../src/core/protocol";
export type Host = {
  scene: T.Scene;
  camera: T.OrthographicCamera;
  ctrl: OrbitControls;
  canvas: HTMLCanvasElement;
  r: T.WebGLRenderer;
  library: T.Group;
  hall: T.Group;
  terrainRoot: T.Scene;
  overlay: T.Group;
  baseline: T.Group;
  grid: T.GridHelper;
  light: T.DirectionalLight;
  draw: () => void;
  view: (v: T.Vector3, zoom: number, angle?: boolean) => void;
  tag: (g: T.Group, v: T.Vector3, name: string) => void;
};
const V = T.Vector3;
const vec = (p: Point) => new V(p[0], p[1], p[2]);
export const elevation: Record<Layer, number> = {
  L0: 0,
  "L-1": -6,
  "L-2": -26,
  "L+1": 76,
  "L+2": 110,
};
export function viewport(h: Host) {
  const { scene, overlay, baseline, terrainRoot, canvas, grid, light } = h;
  const hemi = scene.children.find(
    (x) => x instanceof T.HemisphereLight,
  ) as T.HemisphereLight;
  const original = new Map<
    T.Mesh,
    { positions: Float32Array; colors: Float32Array }
  >();
  const borrowed = new Map<string, T.Group>(),
    ray = new T.Raycaster(),
    up = new V(0, 1, 0);
  let field: Field | undefined;
  const label = (p: Point, title: string) =>
    h.tag(overlay, vec(p).add(new V(0, 2.6, -1)), title);
  const target = (p: Point, zoom = 4) => h.view(vec(p), zoom, true);
  const layerPlane = new T.Plane(up, 0);
  const input = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - b.left) / b.width) * 2 - 1,
        1 - ((e.clientY - b.top) / b.height) * 2,
      ),
      h.camera,
    );
  };
  function hit(e: PointerEvent, l: Layer, y: number) {
    input(e);
    layerPlane.constant = -y;
    return l === "L0"
      ? ray.intersectObject(terrainRoot, true)[0]?.point
      : ray.ray.intersectPlane(layerPlane, new V());
  }
  function pick(e: PointerEvent) {
    input(e);
    return ray.intersectObject(overlay, true).find((v) => v.object.userData.ref)
      ?.object.userData.ref as string | undefined;
  }
  function regrade(next: Built["results"][number] | undefined) {
    if (field === next?.district.field) return;
    // Restore touched tiles only. Both LODs already share vertex buffers.
    for (const [m, o] of original) {
      const g = m.geometry as T.BufferGeometry;
      g.attributes.position.array.set(o.positions);
      g.attributes.color.array.set(o.colors);
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
    }
    original.clear();
    field = next?.district.field;
    if (!next || !field) return;
    const b = field.bounds;
    for (const lod of terrainRoot.children) {
      if (
        !(lod instanceof T.LOD) ||
        lod.position.x + 26 < b[0] ||
        lod.position.x - 26 > b[2] ||
        lod.position.z + 26 < b[1] ||
        lod.position.z - 26 > b[3]
      )
        continue;
      const m = lod.levels[0].object as T.Mesh<T.BufferGeometry>;
      const g = m.geometry,
        p = g.attributes.position,
        c = g.attributes.color;
      original.set(m, {
        positions: new Float32Array(p.array),
        colors: new Float32Array(c.array),
      });
      for (let i = 0; i < p.count; i++) {
        const x = Math.round(p.getX(i)),
          z = Math.round(p.getZ(i));
        if (!within(b, x, z)) continue;
        const j = indexOf(b, x, z),
          y = field.heights[j],
          color = field.tints[j];
        if (y !== null) p.setY(i, y);
        if (color !== undefined) {
          const v = new T.Color(color);
          c.setXYZ(i, v.r, v.g, v.b);
        }
      }
      p.needsUpdate = c.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
      (lod.levels[1].object as T.Mesh).geometry.computeBoundingSphere();
      lod.levels[1].distance = 1e6;
    }
  }
  function clear() {
    const materials = new Set<T.Material>();
    overlay.traverse((o) => {
      if (o.userData.borrowed) return;
      if (o instanceof T.Sprite) {
        o.material.map?.dispose();
        materials.add(o.material);
      }
      if (o instanceof T.Mesh || o instanceof T.Line) {
        if (!o.userData.asset) o.geometry.dispose();
        if (!o.userData.asset || o.userData.ownedMaterial)
          materials.add(o.material);
      }
    });
    for (const m of materials) m.dispose();
    overlay.clear();
  }
  function tube(points: Point[], width: number, color: number, id: string) {
    const g = new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map(vec)),
      Math.max(8, points.length * 2),
      width * 0.5,
      10,
      false,
    );
    const m = new T.Mesh(
      g,
      new T.MeshLambertMaterial({
        color,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      }),
    );
    m.userData.ref = id;
    overlay.add(m);
  }
  function marker(p: Point, tint: number, r = 0.62, id?: string) {
    const obj = new T.Mesh(
      new T.SphereGeometry(r, 10, 8),
      new T.MeshBasicMaterial({ color: tint, depthTest: false }),
    );
    obj.position.copy(vec(p));
    obj.renderOrder = 8;
    obj.userData.ref = id;
    overlay.add(obj);
  }
  function render(
    result: Built["results"][number],
    layer: Layer,
    y: number,
    selected: Set<string>,
    draft: Point[],
    hour: number,
    weather: number,
    before: boolean,
    labels: boolean,
  ) {
    clear();
    const { district: d, terrain } = result;
    regrade(before ? undefined : result);
    terrainRoot.visible = layer === "L0";
    baseline.visible = false;
    grid.visible = layer !== "L0";
    grid.position.y = y;
    const profile = d.atmosphere.find((a) => a.layer === layer),
      sun = Math.max(0, Math.sin(((hour - 6) * Math.PI) / 12));
    const dark = layer.startsWith("L-"),
      tint = profile?.strength ?? 0;
    const horizon = new T.Color(dark ? 0x102236 : 0x14234b).lerp(
      new T.Color(0x84becb),
      dark ? 0 : sun,
    );
    if (profile) horizon.lerp(new T.Color(profile.fogColor), tint * 0.6);
    scene.background = horizon;
    const mist = weather === 1 ? 0.011 : weather === 2 ? 0.006 : 0.00276;
    const fog = mist * (1 - tint) + (profile?.fog ?? mist) * tint;
    // Camera is orthographic, 250–420m above the stage: fade in behind it.
    const mistView = new T.Fog(horizon, 0, 1);
    scene.fog = mistView;
    // Plan and perspective presets orbit at different distances. Tie the
    // preview fade to the pivot each draw, including the first mount.
    scene.onBeforeRender = () => {
      const distance = h.camera.position.distanceTo(h.ctrl.target);
      mistView.near = Math.max(0, distance - 25);
      mistView.far = distance + 92 + 0.52 / Math.max(0.001, fog);
    };
    hemi.color
      .set(dark ? 0x819adb : 0x91a6ee)
      .lerp(new T.Color(0xfff3df), sun * 0.94);
    if (profile) hemi.color.lerp(new T.Color(profile.ambient), tint);
    hemi.intensity = dark ? 0.98 : 0.46 + 1.12 * sun;
    light.intensity = dark
      ? 0.44
      : (0.29 + 1.75 * sun) * (weather === 2 ? 0.42 : 1);
    if (layer === "L0") {
      const water = new T.Mesh(
        new T.PlaneGeometry(520, 520),
        new T.MeshLambertMaterial({ color: 0x339cac }),
      );
      water.rotation.x = -Math.PI / 2;
      overlay.add(water);
    }
    if (before) {
      h.draw();
      return;
    }
    const [x0, z0, x1, z1] = d.field.bounds;
    const guide = new T.Line(
      new T.BufferGeometry().setFromPoints(
        [
          [x0, z0],
          [x1, z0],
          [x1, z1],
          [x0, z1],
          [x0, z0],
        ].map(([x, z]) => new V(x, y, z)),
      ),
      new T.LineBasicMaterial({
        color: 0xf8d087,
        depthTest: false,
        opacity: 0.66,
        transparent: true,
      }),
    );
    guide.renderOrder = 10;
    overlay.add(guide);
    if(d.caveStudy&&layer==="L-1"){
      const palette={mine:0x906a50,crystal:0x2f8294,abandoned:0x9d5840,ruins:0x4e7092};
      for(const b of d.caveStudy.beds){
        const points:number[]=[];
        for(const c of cells.values())if(c.id===b.target){
          const {x,z}=c;const m=c.floor(x,z)+.015;
          points.push(x,m,z,x,m,z+1,x+1,m,z+1,x,m,z,x+1,m,z+1,x+1,m,z);
        }
        const geo=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(points,3));
        const base=new T.Mesh(geo,new T.MeshBasicMaterial({color:palette[b.preset],side:T.DoubleSide}));
        base.name='studio/strata/'+b.target;overlay.add(base);
      }
      if(d.caveStudy.west?.length) {
        const {packet}=buildWest(d.caveStudy);
        const wallGeo=new T.BufferGeometry()
          .setAttribute("position",new T.Float32BufferAttribute(packet.pos,3))
          .setAttribute("color",new T.Float32BufferAttribute(packet.colors,3));
        wallGeo.setIndex(packet.indices);
        const wall=new T.Mesh(wallGeo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
        wall.name="studio/west-dry";
        overlay.add(wall);
        if(labels)d.caveStudy.west.forEach(w=>label([-144,d.start[1]+2.2,-(w.from+w.to)/2,"L-1"],
          w.id==="selenite-fan"?"辉晶 · 天然岩肩":"沉钟 · 废弃支护"));
      }
      for(const [x,z,r] of d.caveStudy.keep){
        const ring=new T.Mesh(new T.RingGeometry(Math.max(.01,r-.075),r,32),new T.MeshBasicMaterial({color:0xe9bd60,side:T.DoubleSide}));
        ring.rotation.x=-Math.PI/2;ring.position.set(x,d.start[1]+.05,z);overlay.add(ring);
      }
    }
    if(d.caveStudy?.westBands && (layer==="L-1"||layer==="L-2")){
      const sweep=sculptWest(d.caveStudy.westBands,d.caveStudy.seed);
      const pos:number[]=[],color:number[]=[];
      for(const span of hostWestSegments){
        if(!sweep.hits(span.a,span.b))continue;
        const patches=[...sweep.highFloor(span),...sweep.side(span,-1),...(span.a===189?[]:sweep.side(span,1))];
        for(const f of patches){
          const d=-f.p.reduce((n,q)=>n+q[2],0)/4;
          if(!f.mark||westSection(d)?.layer!==layer)continue;
          const kind=f.mark[0][1];
          const shade=new T.Color(kind===4?0x53869e:kind===2?0xa47862:0x678679).toArray();
          for(const i of [0,1,2,0,2,3]){
            const [x,y,z]=f.p[i];pos.push(x+mineX,y,z);color.push(...shade);
          }
        }
      }
      const geometry=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(pos,3))
        .setAttribute("color",new T.Float32BufferAttribute(color,3));
      const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
      mesh.name="studio/west-continuation";overlay.add(mesh);
    }
    if(d.caveStudy?.regional && (layer==="L-1" || layer==="L-2")) {
      const sketch=sculptExisting(d.caveStudy.regional,d.caveStudy.seed);
      const pos:number[]=[],col:number[]=[];
      const put=(quad:number[][],tint:number)=>{
        const material=new T.Color(tint).toArray();
        for(const i of [0,1,2,0,2,3]){pos.push(...quad[i]);col.push(...material)}
      };
      for(const c of cells.values())if(c.layer===layer&&sketch.at(c)){
        const {x,z}=c, q=[[x,z],[x,z+1],[x+1,z+1],[x+1,z]];
        const crown=sketch.crown(c,q);
        put(crown.positions,crown.finish[0][1]===1?0x9e7e68:crown.finish[0][1]===2?0x688b95:crown.finish[0][1]===3?0x70937f:0x518293);
        for(const p of sketch.pendants(c))put(p.positions,0x4c7d70);
        const dirs=[[-1,0],[0,1],[1,0],[0,-1]];
        dirs.forEach(([dx,dz],i)=>{
          if(cellAt(x+dx,z+dz)||openJoin(c,dx))return;
          const [a,b]=q[i],[u,v]=q[(i+1)%4];
          for(const f of sketch.wall(c,[a,c.floor(a,b),b],[u,c.floor(u,v),v]))
            put(f.positions,f.finish[0][1]===1?0x725649:0x466972);
        });
      }
      const wire=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(pos,3))
        .setAttribute("color",new T.Float32BufferAttribute(col,3));
      const preview=new T.Mesh(wire,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
      preview.name="studio/regional-shell";overlay.add(preview);
    }
    // Orthographic survey lines, not a second water renderer.
    if (result.water) {
      const lines = (pts: T.Vector3[], color: number, name: string) => {
        const line = new T.Line(
          new T.BufferGeometry().setFromPoints(pts),
          new T.LineBasicMaterial({color, transparent:true, depthTest:false, opacity:.95}),
        );
        line.name = "studio/survey/" + name;
        line.renderOrder = 12;
        overlay.add(line);
      };
      for(const path of result.water.paths) {
        if (path.layer!==layer) continue;
        lines(path.points.map(p=>new V(...p)),0x5bffff,path.id);
        if(labels) label([...path.points[0],layer],path.title+" · 预览");
        for (const probe of path.probes.slice(0,8)) {
          const from=new V(...probe.at), flow=probe.current;
          const to=from.clone().addScaledVector(new V(flow.x,flow.y,flow.z),2.5);
          lines([from,to],0xffe588,path.id+"/flow");
        }
      }
      for(const h of result.water.habitats) if(h.layer===layer) {
        marker([...h.at,layer],0x86ffc9,.48);
        if(labels) label([...h.at,layer],h.id+" · 鱼 "+h.fish+" 草 "+h.plants);
      }
    }
    for (const o of d.structures)
      if (o.at[3] === layer) {
        if (o.kind === "inn" || o.kind === "hall") {
          const key = o.id + "#" + o.color + "#" + o.title;
          let group = borrowed.get(key);
          if (!group) {
            group =
              o.kind === "inn"
                ? timberHouse(
                    new T.Scene(),
                    null,
                    new V(),
                    o.color === 0x45476f ? "indigo" : "jade",
                    o.title,
                  ).root
                : h.hall.clone();
            group.traverse((v) => {
              v.userData.borrowed = true;
              v.userData.ref = o.id;
            });
            borrowed.set(key, group);
          }
          group.position.copy(vec(o.at));
          group.rotation.y = T.MathUtils.degToRad(o.yaw);
          group.scale.setScalar(o.scale);
          overlay.add(group);
        } else {
          const shape =
            o.kind === "lamp"
              ? new T.CylinderGeometry(0.13, 0.18, 2.4, 8)
              : new T.BoxGeometry(5.8, 0.32, 3.3);
          const mesh = new T.Mesh(
            shape,
            new T.MeshLambertMaterial({ color: o.color }),
          );
          mesh.position.copy(vec(o.at));
          mesh.position.y += o.kind === "lamp" ? 1.2 : -0.16;
          mesh.rotation.y = T.MathUtils.degToRad(o.yaw);
          mesh.scale.setScalar(o.scale);
          mesh.userData.ref = o.id;
          overlay.add(mesh);
        }
      }
    const mats = new Map<string, T.Material>();
    for (const f of d.features) {
      const p = f.points[0];
      if (!f.points.some((p) => p[3] === layer)) continue;
      if (f.kind === "model") {
        const obj = h.library.getObjectByName(f.model!)!.clone();
        obj.scale.setScalar(f.scale ?? 1);
        obj.rotation.y = T.MathUtils.degToRad(f.yaw ?? 0);
        obj.position.copy(vec(p));
        obj.traverse((n) => {
          n.userData.asset = true;
          n.userData.ref = f.id;
          if (
            n instanceof T.Mesh &&
            f.tint !== undefined &&
            f.tint !== 0xffffff
          ) {
            const k = n.material.uuid + "/" + f.tint;
            if (!mats.has(k)) {
              const m = n.material.clone();
              m.color.multiply(new T.Color(f.tint));
              mats.set(k, m);
            }
            n.material = mats.get(k)!;
            n.userData.ownedMaterial = true;
          }
        });
        overlay.add(obj);
        if (selected.has(f.id)) {
          const box = new T.BoxHelper(obj, 0xffcf69);
          overlay.add(box);
          marker(p, 0xfec866, 0.34, f.id);
        }
      } else if (f.kind === "island") {
        const r = f.width ?? 9,
          o = new T.Mesh(
            new T.CylinderGeometry(r, r * 0.78, 3, 32),
            new T.MeshLambertMaterial({ color: 0x8eb277 }),
          );
        o.position.copy(vec(p));
        o.position.y -= 1.5;
        o.userData.ref = f.id;
        overlay.add(o);
        if (labels) label(p, f.title);
      } else if (f.kind === "mark") {
        marker(p, 0xffd177, 0.67, f.id);
        if (labels) label(p, f.title);
      } else {
        const cavern = f.kind === "portal" || f.kind === "tunnel";
        if (!cavern || layer !== "L0")
          tube(
            track(f),
            cavern ? (f.width ?? 4) : 0.66,
            cavern ? 0x58abb9 : 0xe0a056,
            f.id,
          );
        for (const p of f.points)
          if (p[3] === layer) {
            marker(p, cavern ? 0x9dffff : 0xffd17a, 0.52, f.id);
            if (labels && !cavern) label(p, f.title);
          }
      }
    }
    for (const w of d.ways)
      if (w.surface !== "earth-v1" && w.points.some((p) => p[3] === layer)) {
        if (w.span) {
          overlay.add(bankMesh(w, bankTimber(w, terrain.y)));
          continue;
        }
        const road = new T.Mesh(
          ribbon(w, terrain.y).geometry,
          new T.MeshLambertMaterial({ color: w.color, side: T.DoubleSide }),
        );
        road.userData.ref = w.id;
        overlay.add(road);
      }
    if (d.start[3] === layer) {
      marker(d.start, 0xffffff, 0.68);
      if (labels) label(d.start, "▶ 试走");
    }
    for (const l of profile?.lights ?? []) {
      const point = new T.PointLight(l.color, l.intensity, l.range);
      point.position.copy(vec(l.at));
      overlay.add(point);
      marker(l.at, l.color, 0.31);
    }
    if (draft.length > 1) tube(draft, 0.48, 0xff9b52, "draft");
    for (const p of draft) marker(p, 0xffcf68, 0.64);
    h.draw();
  }
  return { render, hit, pick, target };
}
