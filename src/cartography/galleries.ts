import * as T from "three";
import { glow, group, mesh, cyl, line } from "../art";
import type { Physics } from "../physics";
import { flow } from "../world/spring";
import { depthRegion, type Position } from "../world/strata";
import { reviewGalleryFall } from "../water/gallery-review";
import { bodyById } from "./water/catalog";
import { cellAt, underground } from "./cells";
import { layout } from "./layout";
import { studies } from "./active";
import {mineLanternBatch,solidLanternProbe} from "./miner-lanterns";
import { mountVaultVein } from "./m03-vault-vein.local";

// Only dress the surveyed rooms. A clean Studio draft does not inherit props
// or colliders from a room it does not contain.
export function galleries(scene: T.Scene, phys: Physics) {
  const lamps=mineLanternBatch();
  const gold = 0xf7bb69,
    iron = 0x283f61,
    jade = 0x358189;
  const box = new T.BoxGeometry(),
    jewel = new T.OctahedronGeometry(1);
  const aqua = new T.MeshBasicMaterial({ color: 0x91fff7 });
  const ochre = new T.MeshBasicMaterial({ color: 0xffdf9c });
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number | T.Material,
    solid = false,
  ) => {
    mesh(scene, box, c, x, y, z).scale.set(w, h, d);
    if (solid) phys.box(x, y, z, w, h, d);
  };
  function pier(
    x: number,
    y: number,
    z: number,
    h: number,
    r: number,
    c: T.Material,
    timberHeight = 0,
  ) {
    // The existing full-height column's collider never changes. Only the
    // lower visual barrel is replaced by the surveyed stone/timber footing.
    const cut=timberHeight;
    cyl(scene, iron, x, y + (h + cut) * .5, z, r * .76, r + (r * .76-r) * cut/h, h-cut, 8);
    phys.disc(x, y + h * 0.5, z, r, h * 0.5);
    for (const a of (timberHeight?[h - 0.53, h - 0.19]:[0.18, 0.51, h - 0.53, h - 0.19])) {
      cyl(
        scene,
        a === 0.18 ? jade : gold,
        x,
        y + a,
        z,
        r * 1.18,
        r * 1.21,
        0.13,
        8,
      );
    }
    // Two opposed caged lamps give the same column readable fixtures,
    // without ringed rows of glowing diamonds. Column collision is unchanged.
    for(const side of [-1,1])lamps.at(x,y+1.88,z+side*(r+.12),{warm:c!==aqua,yaw:side>0?0:Math.PI});
    glow(scene, x, y + 1.8, z, 2.4, c === aqua ? 0x51ffff : 0xffae51, 0.57);
  }
  const has = (id: string, x: number, z: number) => cellAt(x, z)?.id === id;
  if (has("prism-atrium", -113, -91)) {
    const y = -9.7;
    const collar=studies[0]?.caveStudy?.fittings?.find(f=>f.id==="entry-collar")?.support;
    const cut=collar==="prism-roof-v3"?4.39:collar==="prism-grounded-v2"?2.39:0;
    for (const x of [-119, -107])
      for (const z of [-97, -85]) pier(x, y, z, 9.5, 0.62, aqua, z===-85?cut:0);
    const crown = group(scene, -113, y + 5.6, -91);
    for (let j = 0; j < 3; j++) {
      const halo = mesh(
        crown,
        new T.TorusGeometry(2.23 + j * 0.41, 0.055, 6, 60),
        j === 1 ? aqua : gold,
      );
      halo.rotation.set(0.83 + j * 0.55, 0.17 + j * 0.38, j * 0.7);
    }
    mesh(crown, jewel, aqua).scale.set(0.76, 2.08, 0.76);
    glow(crown, 0, 0, 0, 6.1, 0x8fffff, 0.78);
    for (const r of [3.48, 3.81, 4.73])
      mesh(
        scene,
        new T.TorusGeometry(r, 0.026, 6, 80),
        gold,
        -113,
        y + 0.035,
        -91,
      ).rotation.x = Math.PI / 2;
    // An inset mine track leads from the old east aperture to the lift.
    for (const dz of [-0.72, 0.72])
      block(-110, y + 0.022, -91 + dz, 47.6, 0.045, 0.07, gold);
    for (let i = 0; i < 39; i++)
      block(-133 + i * 1.19, y + 0.018, -91, 0.15, 0.038, 2.12, 0x634652);
    for (const x of [-131, -100, -90]) {
      for (const dz of [-2.53, 2.53]) pier(x, y, -91 + dz, 5.28, 0.29, aqua);
      block(x, y + 4.96, -91, 0.34, 0.39, 5.8, 0x72473d);
    }
  }
  if (has("fern-descent", -113, -54)) {
    for (const x of [-115.64, -110.36]) pier(x, 1.26, -54, 4.55, 0.31, ochre);
    block(-113, 5.58, -54, 6.48, 0.36, 0.69, 0x63434b);
    block(-113, 5.88, -54, 7.18, 0.24, 1.03, jade);
    block(-113, 6.04, -54, 7.43, 0.08, 1.08, gold);
    for (const dx of [-1.92, 1.92]) {
      line(
        scene,
        gold,
        [
          [-113 + dx, -9.65, -82],
          [-113 + dx, 2.65, -51],
        ],
        0.055,
      );
      lamps.at(-113+dx,4.86,-54,{scale:1.15});
    }
  }
  if (has("drowned-river", -84, -178)) {
    // Two sloping banks down to a 5 m deep bed. The actual water lookup
    // uses these same cells; the curtain blocks the surface, not the bed.
    const river = bodyById("drowned-river");
    const [[x, level, a], [, , b]] = river.points;
    const sheet = mesh(
      scene,
      new T.PlaneGeometry(river.width, Math.abs(a - b)),
      flow(false),
      x,
      level,
      (a + b) / 2,
    );
    sheet.rotation.x = -Math.PI / 2;
    sheet.castShadow = false;
    if(!reviewGalleryFall()){
      const curtain = mesh(
        scene,
        new T.PlaneGeometry(3.8, 6),
        flow(true),
        -80.15,
        -23.01,
        -160,
      );
      curtain.name="s4/gallery/legacy-plane";
      curtain.rotation.y = -Math.PI / 2;
      curtain.castShadow = false;
      for (const z of [-159, -160, -161])
        glow(scene, -80.49, -25.78, z, 2.4, 0x5bebff, 0.75);
    }
    block(-84, -25.9, -178, 8, 6.4, 1.42, iron, true);
    for (const s of [-1, 1]) {
      block(-84, -29.04, -178 + s * 0.72, 8, 0.085, 0.065, gold);
      for (let i = -2; i <= 2; i++) {
        const halo = mesh(
          scene,
          new T.TorusGeometry(0.47, 0.035, 5, 28),
          aqua,
          -84 + i * 1.45,
          -28.1,
          -178 + s * 0.744,
        );
        halo.scale.y = 1.38;
      }
      for (let j = 0; j < 6; j++) {
        const z = -170.5 - j * 2.9;
        const h = cellAt(-84, z)!.floor(-84, z);
        const x = -84 + s * 3.36;
        lamps.at(x,h+.86,z,{warm:j%2===0,scale:1.32,yaw:s>0?-Math.PI/2:Math.PI/2});
        glow(scene, x, h + 0.94, z, 2.7, 0x70defe, 0.54);
      }
    }
  }
  if (has("tide-hall", -95, -199)) {
    for (const x of [-109, -101, -93, -85])
      for (const z of [-204, -194]) pier(x, -26, z, 9.55, 0.56, ochre);
    // Nested gilded orbits above the pathway leave nearly four metres of headroom.
    for (const x of [-104, -96, -88]) {
      for (const r of [2.1, 2.44])
        mesh(
          scene,
          new T.TorusGeometry(r, 0.06, 6, 56),
          r > 2.2 ? gold : aqua,
          x,
          -19.86,
          -199,
        ).rotation.y = Math.PI / 2;
      cyl(scene, gold, x, -17.4, -199, 0.088, 0.088, 2.1);
      glow(scene, x, -19.9, -199, 4.3, 0xfeae62, 0.67);
    }
    for (let j = 0; j < 11; j++) {
      const x = -113 + j * 3.1;
      block(x, -25.95, -206.48, 2.34, 0.11, 0.24, gold);
      lamps.at(x,-24.47,-206.37,{scale:1.38});
    }
  }
  lamps.mount(scene,solidLanternProbe(phys));
  if (import.meta.env.VITE_WS_PRIVATE_M03_VAULT_VEIN === "1" &&
      import.meta.env.VITE_WS_M02_UNIFIED === "1" &&
      import.meta.env.VITE_WS_RECOVERY_SEALED_FORGE === "1" &&
      !import.meta.env.VITE_WS_ANDROID_RAIL_PREVIEW) mountVaultVein(scene);
}
const cues: Record<string, string> = {
  "prism-atrium": "西 辉晶洞 · 南 蕨林出口 · 东 矿梯",
  "ore-line": "西 辉晶洞 · 东 矿梯 · 北 环线",
  "miners-loop": "北侧岔口下行至密殿 · 南回矿厅",
  "dry-descent": "北 密殿干路 · 东 悬瀑 · 南 矿厅",
  "river-balcony": "西 干路 · 东 瀑布 · 北 潜流",
  "tide-hall": "西 星泉密殿 · 南 干路 / 暗河",
  "vault-link": "西 星泉密殿 · 东 潮汐祭场",
  "fern-descent": "南 蕨林出口 · 北 折光矿厅",
  "drowned-river": "北 潮汐祭场 · 南 悬瀑望台",
};
export function mineHint(p: Position) {
  const branch = underground(p);
  if (branch && cues[branch.id]) return cues[branch.id];
  if (!depthRegion(p)) return "";
  if (p.z < -188 && layout.features.some((f) => f.id === "vault-link"))
    return "东 潮汐祭场 · 南 潜星水道";
  if (p.z < -79 && p.z > -104 && cellAt(-134, -91))
    return "东 折光矿厅 · 北 地湖 · 南 银月门";
  return "向北深入 · 向南返回银月林";
}
