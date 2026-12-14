import { layout } from "../../src/cartography/layout";
import { cellAt, cells } from "../../src/cartography/cells";
import { within } from "../../src/cartography/region";
import { baseWater } from "../../src/cartography/water/catalog";
import type { Bed, Lithology, Study } from "../../src/cartography/geology";
import type { Area } from "./spec";
import { footprintAt, offsetAt, isWestLoopDensityRecord } from "../../src/cartography/geology";
import { mineX } from "../../src/world/strata";
import { buildWest, westProfile, westWidth } from "../../src/cartography/west-cuts";
import { distance, onSpan } from "../../src/cartography/paths";
import { check } from "../../src/core/protocol";
import { checkTidalFinish } from "../../src/cartography/tidal-finish";
import { inspectRegional,profiles } from "../../src/cartography/regional-rock";
import { assertWestBands, westSection } from "../../src/cartography/west-sweep";
import { artByKey,e10Placement } from "../../src/resources/e10b-approval";

// Authoring only. Runtime receives one normalized record for each existing
// passage, never a second map or editor generator.
export const strata: Record<
  Lithology,
  Omit<Bed, "preset" | "target"> & { label: string }
> = {
  mine: {
    label: "矿道 · 云母页岩",
    relief: 0.8,
    clusters: 0.38,
    drips: 0.3,
    shade: 0.85,
  },
  crystal: {
    label: "晶洞 · 青晶脉",
    relief: 1,
    clusters: 0.85,
    drips: 0.63,
    shade: 0.93,
  },
  abandoned: {
    label: "废弃矿道 · 铁染层",
    relief: 1,
    clusters: 0.5,
    drips: 0.86,
    shade: 0.72,
  },
  ruins: {
    label: "遗迹 · 青铜沉积",
    relief: 0.69,
    clusters: 0.22,
    drips: 0.19,
    shade: 0.85,
  },
};
export type StudyInput = {
  beds: (Pick<Bed, "target" | "preset"> & Partial<Bed>)[];
  production?: Area[];
  tidalFinish?: Study["tidalFinish"];
  keep?: Study["keep"];
  fittings?: Study["fittings"];
  preserveLegacy?: true;
  west?: Study["west"];
  westRim?: Study["westRim"];
  westBands?: Study["westBands"];
  westDress?: Study["westDress"];
  extraWestLamps?: Study["extraWestLamps"];
  galleryFall?: Study["galleryFall"];
  regional?: Study["regional"];
};
function shape(x: object, names: string) {
  check(
    x &&
      typeof x === "object" &&
      !Array.isArray(x) &&
      Object.keys(x).every((k) => names.split(" ").includes(k)),
    "洞穴模板含未登记字段",
  );
}
export function geology(a: Area): Study | undefined {
  const g = a.caveStudy;
  if (g === undefined) return;
  if(g.production!==undefined){
    shape(g,"beds production tidalFinish");
    if(g.tidalFinish!==undefined)checkTidalFinish(g.tidalFinish);
    check(Array.isArray(g.beds)&&!g.beds.length&&Array.isArray(g.production)&&g.production.length===5&&
      g.production.every(p=>p?.caveStudy&&!p.caveStudy.production), "合立试样只接收五个独立已结构化洞穴工程");
    check(!a.strokes.length&&!a.features.length&&!a.ways.length&&!a.objects.length&&!a.structures.length&&
      !a.templates.length&&!a.removed.length&&!a.atmosphere.length&&a.previewWater===undefined,
      "合立试样不能附加原图改动");
    return;
  }
  shape(g, "beds keep fittings preserveLegacy west westRim westBands westDress extraWestLamps regional galleryFall");
  check(g.galleryFall===undefined||(g.galleryFall==="cliff-seep-v1"&&g.regional?.cuts.some(c=>c.target==="river-balcony"&&c.profile==="karst")),"瀑布只允许选中悬瀑望台天然试样的轻量画面");
  check((g.westDress===undefined&&g.extraWestLamps===undefined)||!!g.westBands?.length,"先有核准的原西廊再放置高位灯托");
  check(g.westBands===undefined||!!g.west?.length,"西侧续段必须与旧已核准矿廊一起验收");
  check(g.westRim === undefined || (g.westRim === "laminated-v1" && !!g.west?.length), "连续岩面只能用于已审核西线壳");
  check(g.preserveLegacy === undefined || g.preserveLegacy === true, "原位净空保护值无效");
  check(
    Array.isArray(g.beds) && g.beds.length <= 12 && (g.beds.length >= 1 || g.west?.length || g.regional),
    "需选择 1…12 条原始通道",
  );
  check(
    (a.start[3] === "L-1" || (g.regional && a.start[3]==="L-2")) &&
      a.strokes.length +
        a.ways.length +
        a.features.length +
        a.structures.length ===
        0 &&
      a.previewWater === undefined,
    "洞穴试样不得更改地形、拓扑、交通、水域或建筑",
  );
  if (g.regional !== undefined) {
    const scope=g.regional;
    shape(scope,"cuts keep");
    check(g.preserveLegacy && !g.beds.length && !g.west && !g.keep?.length && !g.fittings?.length &&
      !a.objects.length && !a.templates.length && !a.atmosphere.length,
      "区域岩层只用原岩体，不允许摆放对象、灯光、场景或改动路网");
    check(Array.isArray(scope.cuts) && scope.cuts.length>=1 && scope.cuts.length<=9,"原通道数量超预算");
    check(Array.isArray(scope.keep) && scope.keep.length<=40 && scope.keep.every(p=>Array.isArray(p)&&p.length===3&&
      p.every(Number.isFinite)&&within(a.bounds,p[0],p[1])&&p[2]>=.8&&p[2]<=8), "区段净空保护点有误");
    const ids=new Set<string>();
    for(const c of scope.cuts){
      shape(c,"target box profile relief seed pockets");
      check(typeof c.target==="string"&&!ids.has(c.target)&&layout.features.some(f=>f.id===c.target&&(f.kind==="tunnel"||f.kind==="portal")), "只能雕绘既有隧道或旧坡道");
      ids.add(c.target);
      check(Array.isArray(c.box)&&c.box.length===4&&c.box.every(Number.isInteger)&&
        c.box[0]<c.box[1]&&c.box[2]<c.box[3]&&within(a.bounds,c.box[0],c.box[2])&&within(a.bounds,c.box[1],c.box[3]),"雕绘范围越界或不完整");
      check(Object.hasOwn(profiles,c.profile)&&Number.isFinite(c.relief)&&c.relief>=.03&&c.relief<=1&&
        (c.seed===undefined||(Number.isSafeInteger(c.seed)&&c.seed>=0&&c.seed<=4294967295)),"岩面轮廓、起伏或种子错误");
      if(c.pockets!==undefined){
        check(c.profile!=="erosion"&&Array.isArray(c.pockets)&&c.pockets.length>0&&c.pockets.length<=6,
          "局部配方只用于旱通道，每段至多 6 片");
        const seen=new Set<string>();
        for(const p of c.pockets){
          shape(p,"id box relief seed");
          check(typeof p.id==="string"&&/^[a-z][a-z0-9-]{0,23}$/.test(p.id)&&!seen.has(p.id),"重复或无效的局部配方");
          seen.add(p.id);
          check(Array.isArray(p.box)&&p.box.length===4&&p.box.every(Number.isInteger)&&p.box[0]>=c.box[0]&&p.box[1]<=c.box[1]&&
            p.box[2]>=c.box[2]&&p.box[3]<=c.box[3]&&p.box[1]-p.box[0]>=5&&p.box[3]-p.box[2]>=5&&
            Number.isFinite(p.relief)&&p.relief>=.06&&p.relief<=1&&Number.isInteger(p.seed)&&p.seed>=0&&p.seed<=4294967295,"局部范围/雕绘强度未落在宿主");
        }
        for(const [i,a] of c.pockets.entries())for(const b of c.pockets.slice(i+1))
          check(Math.min(a.box[1],b.box[1])<=Math.max(a.box[0],b.box[0])||Math.min(a.box[3],b.box[3])<=Math.max(a.box[2],b.box[2]),"同一宿主局部配方不能重叠");
      }
      if(c.profile==="erosion")check(baseWater.bodies.some(w=>w.id===c.target&&w.layer==="L-2"&&w.bed==="gallery"),"水蚀只作用于已登记深层旧水洞");
    }
    inspectRegional(scope);
    const [x,y,z,l]=a.start,here=cellAt(x,z);
    check(here&&!here.open&&!here.shaft&&ids.has(here.id)&&l===here.layer&&Math.abs(here.floor(x,z)-y)<.16,"试走应从原有合法干槽启动");
    return {seed:a.seed,beds:[],keep:[],preserveLegacy:true,regional:structuredClone(scope),...(g.galleryFall?{galleryFall:g.galleryFall}:{})};
  }
  if (g.west !== undefined) {
    check(g.preserveLegacy && Array.isArray(g.west) && g.west.length >= 1 && g.west.length <= 2 &&
      !g.beds.length && !g.keep?.length && !g.fittings?.length && !a.objects.length &&
      !a.templates.length && !a.atmosphere.length,
      "西线干廊是独立只读路网的岩墙工程，不可叠加地形、物件、灯源或其他区域");
    const inventory = new Set<string>();
    for (const cut of g.west) {
      shape(cut,"id from to profile relief frames");
      const state = westProfile(cut);
      check(state && !inventory.has(cut.id),"未通过西线原有干区、保护边距或参数检查");
      inventory.add(cut.id);
      for (const d of [cut.from,cut.to]) {
        const width = westWidth(state,d);
        check(within(a.bounds,mineX-width,-d,0.5) && within(a.bounds,mineX+width,-d,0.5),
          "西线岩壁超出试样边界");
      }
    }
    const [x,y,z,l] = a.start;
    if(g.westBands){
      assertWestBands(g.westBands);
      for(const c of g.westBands){
        shape(c,"id from to profile relief");
        for(const d of [c.from,c.to]){
          const q=westSection(d)!;
          check(within(a.bounds,mineX-q.width,-d) && within(a.bounds,mineX+q.width,-d),"续段岩壁超出工作区边界");
        }
      }
      const old=westSection(-z);
      check(old&&old.layer===l&&Math.abs(y-old.floor)<.035&&Math.abs(x-mineX)<old.width-.72&&
        g.westBands.some(c=>-z>=c.from&&-z<=c.to),"续段试走点必须在原走道");
    }else check(Math.abs(y+9.7)<.015 && g.west.some(c=> z<=-c.from && z>=-c.to &&
      Math.abs(x-mineX)<westWidth(westProfile(c)!,-z)-0.65),
      "试走点必须在本区原水平干燥走道上");
    const piece=g.westDress, extra=g.extraWestLamps;
    check(extra===undefined||(!!piece&&Array.isArray(extra)&&extra.length===1),"只可在保留已测旧灯的前提下增设一处旱壁灯");
    for(const mount of [...(piece?[piece]:[]),...(extra??[])]){
      shape(mount,"asset depth height side scale");
      const catalog=artByKey(mount.asset), at=westSection(mount.depth);
      check(mount.asset==="kaykit:dungeon:torch_mounted"&&catalog?.anchor==="rear"&&!catalog.colliders.length&&
        e10Placement(catalog,mount.scale,false,"L-1")&&at?.layer==="L-1"&&
        Number.isFinite(mount.depth+mount.height)&&mount.depth>=113&&mount.depth<=123&&mount.height>=3.6&&mount.height<=4.1&&
        (mount.side===1||mount.side===-1),"陈设只可用已批准的干燥L-1高位固定灯托");
      if(mount!==piece)check(Math.abs(mount.depth-piece!.depth)>=4,"新增灯与原固定灯间距不足");
    }
    const study:Study = {
      seed:a.seed,beds:[],keep:[],preserveLegacy:true,west:g.west,
      ...(g.westRim ? {westRim:g.westRim} : {}),
      ...(g.westBands ? {westBands:g.westBands} : {}),
      ...(piece ? {westDress:piece} : {}),
      ...(extra ? {extraWestLamps:extra} : {}),
    };
    buildWest(study); // same pure shell as actual runtime, before a trial is allowed
    return study;
  }
  const targets = new Set<string>();
  const beds = g.beds.map((input) => {
    shape(input, "target preset relief clusters drips shade");
    const { target, preset } = input;
    check(
      typeof target === "string" &&
        typeof preset === "string" &&
        Object.hasOwn(strata, preset) &&
        !targets.has(target),
      "岩层预设未知或通道重复",
    );
    const f = layout.features.find((v) => v.id === target);
    check(
      f?.kind === "tunnel" &&
        f.points.every(
          (p) =>
            p[3] === "L-1" &&
            p[1] === f.points[0][1] &&
            within(a.bounds, p[0], p[2]),
        ) &&
        (f.height ?? 4.8) >= 4.5 &&
        !baseWater.bodies.some((w) => w.id === target),
      "仅支持区内已测绘的 L-1 水平干燥矿道",
    );
    targets.add(target);
    const { label: _, ...fallback } = strata[preset],
      bed = { ...fallback, ...input };
    for (const k of ["relief", "clusters", "drips", "shade"] as const)
      check(
        Number.isFinite(bed[k]) && bed[k] >= 0 && bed[k] <= 1,
        "岩层控制值需在 0…1",
      );
    return bed;
  });
  const keep = g.keep ?? [];
  check(
    Array.isArray(keep) &&
      keep.length <= 40 &&
      keep.every(
        (p) =>
          Array.isArray(p) &&
          p.length === 3 &&
          p.every(Number.isFinite) &&
          within(a.bounds, p[0], p[1]) &&
          p[2] >= 0.2 &&
          p[2] <= 7,
      ),
    "净空保护圈有误",
  );
  const used = [...cells.values()].filter((c) => targets.has(c.id));
  check(
    used.length > 0 &&
      used.length <= 1400 &&
      used.every(
        (c) =>
          !c.open && !c.shaft && within(a.bounds, c.x + 0.5, c.z + 0.5, 0.5),
      ),
    "超出洞穴总预算或地块边界",
  );
  const [x, y, z] = a.start,
    c = cellAt(x, z);
  check(
    c && targets.has(c.id) && Math.abs(c.floor(x, z) - y) < 0.16,
    "洞穴起点不在目标通道地面",
  );
  check(
    a.templates.every((t) => t.kind === "mine" && t.at[3] === "L-1") &&
      a.objects.every((o) => o.at[3] === "L-1") &&
      a.atmosphere.every((e) => e.layer === "L-1" && e.lights.length <= 4),
    "洞穴试样仅支持地下矿区物件及四盏以内的同层光源",
  );
  const fittings = g.fittings ?? [];
  check(Array.isArray(fittings) && fittings.length <= 12, "最多 12 处地下装置");
  const posts: [number, number, number, string][] = [];
  for (const f of fittings) {
    shape(f, "id kind at along span support");
    check(
      typeof f.id === "string" &&
        /^[a-z][a-z0-9-]{0,31}$/.test(f.id) &&
        fittings.filter((i) => i?.id === f.id).length === 1,
      "重复或非法装置 ID",
    );
    check(
      ["brace", "siding"].includes(f.kind) &&
        ["x", "z"].includes(f.along) &&
        Array.isArray(f.at) &&
        f.at.length === 2 &&
        f.at.every(Number.isFinite) &&
        Number.isFinite(f.span),
      "装置类型或坐标错误",
    );
    check(
      f.span >= 3.7 && f.span <= (f.kind === "brace" ? 6 : 9),
      "装置跨度超限",
    );
    const [x, z] = f.at,
      c = cellAt(x, z);
    check(c && targets.has(c.id), "装置落点不在目标矿道内");
    if(f.support==="loop-raised-density-v1"){
      check(g.preserveLegacy&&c.id==="miners-loop"&&c.layer==="L-1"&&isWestLoopDensityRecord(f), "巡矿加密锚件须使用原生实测点");
    }else if(f.support!==undefined){
      const original=f.id==="loading-bay"?["siding","x",-113.9,-96.84,6.48]:
        f.id==="entry-collar"?["brace","z",-113,-85.57,5.5]:null;
      check((f.support==="prism-anchors-v1"||(f.id==="loading-bay"&&f.support==="prism-bay-v4")||(f.id==="entry-collar"&&["prism-grounded-v2","prism-roof-v3"].includes(f.support)))&&g.preserveLegacy&&c.id==="prism-atrium"&&original&&
        [f.kind,f.along,x,z,f.span].every((k,i)=>k===original[i]),
        "岩壁锚件只可接原折光矿厅已测位置，不支持移动装置后复用");
    }
    const r = f.kind === "brace" ? 0.42 : 0.8;
    const footprint = footprintAt(f);
    // Sample across every jamb lintel and both edges of the loading track.
    for (let i = 0; i <= 20; i++) {
      for (const d of [-1, 1]) {
        const s = (i / 20 - 0.5) * f.span;
        const [u, v] =
          f.kind === "brace"
            ? offsetAt(f, d * 0.19, s)
            : offsetAt(f, s, d * 0.83);
        const side = cellAt(u, v);
        check(
          side &&
            targets.has(side.id) &&
            Math.abs(side.floor(u, v) - c.floor(x, z)) < 0.01,
          "装置边缘未落在同一水平地板",
        );
      }
    }
    for (const [u, v] of footprint) {
      check(
        keep.every(([a, b, d]) => Math.hypot(u - a, v - b) > r + d - 0.05),
        "装置触及原结构净空：" + f.id,
      );
      check(
        posts.every(
          ([a, b, d, id]) =>
            id === f.id || Math.hypot(u - a, v - b) > d + r + 0.12,
        ),
        "地下装置相互重叠",
      );
      check(
        Math.hypot(u - a.start[0], v - a.start[2]) > r + 0.65,
        "装置触及起点",
      );
      const at: [number, number, number, "L-1"] = [u, c.floor(x, z), v, "L-1"];
      for (const line of layout.features) {
        if (targets.has(line.id)) {
          for (let j = 1; j < line.points.length; j++)
            check(
              onSpan(u, v, line.points[j - 1], line.points[j]).d > r + 0.92,
              "装置阻塞原通道：" + f.id,
            );
        } else if (["mark", "lift", "portal"].includes(line.kind)) {
          check(
            line.points.every(
              (q) => q[3] !== at[3] || distance(q, at) > r + 1.25,
            ),
            "装置接近标志或站点：" + f.id,
          );
        }
      }
      posts.push([u, v, r, f.id]);
    }
  }
  return {
    seed: a.seed, beds, keep,
    ...(fittings.length ? { fittings } : {}),
    ...(g.preserveLegacy ? { preserveLegacy: true as const } : {}),
  };
}
