// WindStars map legend. All glyphs are drawn here in the chart's original
// logical units. No external fonts, images or travel coordinates.
import {
  visibleAtlasItems,
  type AtlasCatalog,
  type AtlasItem,
} from "./atlas-host";
import type { Layer } from "../core/protocol";
import type { Frame } from "./surface-chart";
import { stationById } from "./stations";

export type Pin = {
  id: string;
  layer: Layer;
  x: number;
  z: number;
  title: string;
  kind: "pin";
  style: "look" | "gather" | "note";
};
export type PointOfInterest = AtlasItem | Pin;
export type ChartHit = { u: number; v: number; item: PointOfInterest };
type Pen = CanvasRenderingContext2D;
export const kinds = {
  region: "区域",
  site: "传送点",
  entry: "入口",
  marker: "地标",
  station: "车站",
  water: "水域",
  road: "道路",
  bridge: "桥梁",
  building: "建筑",
  dive: "潜水点",
  pin: "自定义",
};
export const styles = { look: "观景", gather: "采集", note: "提醒" };
const paths = {
  building: new Path2D("M-6 -1L0 -6 6 -1 M-4 -2V5H4V-2 M-1 5V1H1V5"),
  water: new Path2D("M-6 -1 Q-3 -5 0 -1 T6 -1 M-6 3 Q-3 -1 0 3 T6 3"),
  bridge: new Path2D("M-6 4V-3H6V4 M-6 4 C-4 -3 4 -3 6 4"),
  road: new Path2D("M-3 6C-9 -1 3 0 -2 -6M3 6C-3 -1 9 0 4 -6"),
  region: new Path2D("M-6 4L-1 -5 2 1 4 -2 7 4Z"),
  locked: new Path2D("M-3 0V-3A3 3 0 1 1 3 -3V0M-4 0H4V5H-4Z"),
  look: new Path2D(
    "M-6 0Q0 -8 6 0 Q0 8 -6 0ZM-1 0A1 1 0 1 1 1 0A1 1 0 1 1 -1 0",
  ),
  gather: new Path2D("M-5 5Q-7 -4 5 -5Q6 6 -5 5L1 -1"),
  note: new Path2D("M0 -5V1M0 4V5"),
  dive: new Path2D("M0 -6Q6 1 4 4Q0 8 -4 4Q-6 1 0 -6Z"),
  mark: new Path2D("M0 -6L5 0 0 6 -5 0Z"),
  site: new Path2D("M0 -6L2 -2 6 0 2 2 0 6 -2 2 -6 0 -2 -2Z"),
};
const colors = {
  region: "#ffe1a3",
  building: "#fff1cc",
  bridge: "#ffe1a3",
  road: "#ffe1a3",
  water: "#90e5ff",
  dive: "#8cebf0",
  station: "#ffd782",
  site: "#8cffe5",
  marker: "#94eaff",
  entry: "#c6e0ff",
  pin: "#ffa69e",
};

export function icon(
  c: Pen,
  item: PointOfInterest,
  u: number,
  v: number,
  selected: boolean,
  scale = 1,
) {
  const locked = item.kind !== "pin" && item.travel?.unlocked === false;
  const hue = locked ? "#c6cbd9" : colors[item.kind];
  const stop = item.kind === "station" && stationById(item.id);
  c.save();
  c.translate(u, v);
  c.lineJoin = c.lineCap = "round";
  if (scale !== 1) c.scale(scale, scale);
  if (selected) {
    c.beginPath();
    c.arc(0, 0, 14, 0, 2 * Math.PI);
    c.lineWidth = 4;
    c.strokeStyle = "#203246";
    c.stroke();
    c.lineWidth = 2;
    c.strokeStyle = "#fff3ae";
    c.stroke();
  }
  c.beginPath();
  c.arc(0, 0, 9, 0, 2 * Math.PI);
  c.fillStyle = locked ? "#556072" : "#15354b";
  c.fill();
  c.lineWidth = 1.7;
  c.strokeStyle = hue;
  c.stroke();
  c.fillStyle = hue;
  if (stop) {
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "700 14px sans-serif";
    c.fillText(String(stop.number), 0, 0.65);
  } else {
    const path = locked
      ? paths.locked
      : item.kind === "pin"
        ? paths[item.style]
        : item.kind === "site"
          ? paths.site
          : item.kind in paths
            ? paths[item.kind as keyof typeof paths]
            : paths.mark;
    if (path === paths.mark || path === paths.site) c.fill(path);
    else c.stroke(path);
  }
  c.restore();
}

export function legend(
  c: Pen,
  catalog: AtlasCatalog,
  layer: Layer,
  frame: Frame,
  opt: {
    mini?: boolean;
    panel?: "navigate" | "travel" | "index";
    selected?: string;
    pins: readonly Pin[];
    avoid?: { u: number; v: number; r: number }[];
  },
) {
  const { mini = false, panel, selected, pins, avoid = [] } = opt;
  c.save();
  // 298 CSS px at 844x390: give the atlas Chinese labels ~12 px, not
  // ~9 px. The catalog provides the first cull; reserve actual enlarged
  // icon/label bounds again here, including HUD obstacles and local pins.
  const scale = mini ? 1.55 : 1.26;
  const radius = (selected: boolean) => scale * (selected ? 16 : 10);
  c.font = "600 20px system-ui,sans-serif";
  c.textBaseline = "middle";
  c.textAlign = "center";
  c.lineJoin = "round";
  const spots: ChartHit[] = [];
  const entries = visibleAtlasItems(catalog, layer, frame, {
    size: mini ? 280 : 510,
    targetId: selected,
    maxLabels: mini ? 0 : 9,
    measureLabel: (title) => c.measureText(title).width,
  });
  const draw = (p: PointOfInterest, u: number, v: number) => {
    const r = radius(p.id === selected);
    if (
      mini
        ? Math.hypot(u, v) > 138 - r
        : Math.max(Math.abs(u), Math.abs(v)) > 254 - r
    )
      return false;
    if (
      spots.some(
        (s) =>
          Math.hypot(s.u - u, s.v - v) < r + radius(s.item.id === selected) + 1,
      )
    )
      return false;
    if (avoid.some((s) => Math.hypot(s.u - u, s.v - v) < s.r + r)) return false;
    icon(c, p, u, v, p.id === selected, scale);
    spots.push({ u, v, item: p });
    return true;
  };
  // Local markers are always anchored to chart coordinates; the directory
  // is the stable fallback for points hidden by crowding or zoom level.
  const front = entries.find((p) => p.id === selected);
  if (front) draw(front, front.u, front.v);
  for (const pin of [...pins].sort(
    (a, b) => Number(b.id === selected) - Number(a.id === selected),
  )) {
    if (pin.layer !== layer) continue;
    const u = (pin.x - frame.ox) * frame.zoom,
      v = (pin.z - frame.oz) * frame.zoom;
    if (
      mini ? Math.hypot(u, v) > 122 : Math.max(Math.abs(u), Math.abs(v)) > 242
    )
      continue;
    if (spots.length >= (mini ? 10 : 32)) break;
    draw(pin, u, v);
  }
  for (const p of entries) {
    if (p === front || spots.length >= (mini ? 10 : 32)) continue;
    if (panel === "travel" && p.kind === "station") continue;
    draw(p, p.u, p.v);
  }
  const labels: { u: number; v: number; w: number }[] = [];
  for (const { u, v, item } of spots) {
    if (mini) break;
    if (
      item.kind === "pin"
        ? item.id !== selected
        : !entries.find((p) => p.id === item.id)?.label && item.id !== selected
    )
      continue;
    const title = item.title;
    const w = c.measureText(title).width / 2 + 5;
    const y = v + radius(item.id === selected) + 13;
    if (Math.abs(u) + w > 251 || Math.abs(y) + 12 > 251) continue;
    const clash = (x: number, z: number, r: number) =>
      Math.abs(x - u) < w + r && Math.abs(z - y) < 12 + r;
    if (
      avoid.some((s) => clash(s.u, s.v, s.r)) ||
      spots.some((s) => clash(s.u, s.v, radius(s.item.id === selected))) ||
      labels.some((s) => Math.abs(s.u - u) < w + s.w && Math.abs(s.v - y) < 25)
    )
      continue;
    labels.push({ u, v: y, w });
    c.strokeStyle = "#183148";
    c.fillStyle = item.id === selected ? "#ffed96" : "#fff5dd";
    c.lineWidth = 5;
    c.strokeText(title, u, y);
    c.fillText(title, u, y);
  }
  c.restore();
  return spots;
}
