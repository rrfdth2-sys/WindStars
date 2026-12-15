import embedded from "./districts.json";
import { indexOf, sample, within, type District } from "./region";
import type { Point } from "./layout";
// Development only: opening a trial receives a tab-local snapshot. Production
// data is a static import selected at build time, never a package field/URL.
export const trialKey = "windstars.studio.trial.2";
const fromEditor = !!(
  import.meta.env?.DEV &&
  typeof location !== "undefined" &&
  new URLSearchParams(location.search).get("studio") === "2"
);
type Snapshot = {
  districts: District[];
  start: Point;
  id: string;
  hour?: number;
  weather?: number;
  volumeWorldLab?: "closed-column-world-v1";
};
const snapshot: Snapshot | undefined = fromEditor
  ? JSON.parse(sessionStorage.getItem(trialKey) ?? "null")
  : undefined;
if (fromEditor && (!snapshot || !Array.isArray(snapshot.districts)))
  throw Error("试走快照失效，请回到星图工坊重新试走");
const inputs: District[] =
  snapshot?.districts ?? (embedded as unknown as District[]);
// The unchanged Android WebView loads precisely this app-private URL. Enable
// only the reviewed, compiled mine there. This is the official map, so never
// set trialSettings or choose a different save store at this entry point.
// The separately packaged, save-less copper line shares Character/Physics,
// not the original map. Only its own Vite config defines this token.
const railQA = typeof __WINDSTARS_RAIL_QA__ !== "undefined" &&
  __WINDSTARS_RAIL_QA__ && import.meta.env?.MODE === "windstars-rail-preview";
const androidEntry = !!(!railQA && import.meta.env?.PROD &&
  typeof location !== "undefined" &&
  location.origin === "https://appassets.androidplatform.net" &&
  location.pathname === "/index.html");
const androidCave = androidEntry ? "windstars-underground-review" : undefined;
if (androidCave && !inputs.some(d => d.id === androidCave && d.caveStudy))
  throw Error("正式矿道数据缺失；停止加载，不改动存档");
// In a regular Web session the compiled review is still opt-in and isolated.
// Hash/search input cannot select geometry or a save store in the Android app.
const fragment =
  import.meta.env?.PROD && !androidEntry && typeof location !== "undefined"
    ? new URLSearchParams(location.hash.slice(1)).get("showcase")
    : null;
export const districts = inputs.filter(
  d => !d.caveStudy || d.id === (androidCave ?? snapshot?.id ?? fragment),
);
export const studies = districts.filter(d=>d.caveStudy);
const tour = fragment ? districts.find((d) => d.id === fragment) : undefined;
export const trialSettings: Snapshot | undefined =
  snapshot ??
  (tour
    ? { id: tour.id, start: tour.start, districts, hour: 10.5, weather: 0 }
    : undefined);
export const volumeWorldLab = !!(
  import.meta.env.DEV && fromEditor && snapshot?.id === "mountain-volume-lab" &&
  snapshot.volumeWorldLab === "closed-column-world-v1"
);
export const trial = !!trialSettings;
export const trialStart = trialSettings?.start;
export const instanceFeatures = districts.flatMap((d) =>
  d.features.filter((f) => f.kind === "model"),
);
export const instanced = new Set(instanceFeatures.map((f) => f.id));
export const districtAt = (x: number, z: number) =>
  districts.find((d) => !d.caveStudy && within(d.field.bounds, x, z));
export function raised(
  x: number,
  z: number,
  base: (x: number, z: number) => number,
) {
  const d = districts.length && districtAt(x, z);
  return d ? sample(d.field, x, z, base) : base(x, z);
}
export function pigment(x: number, z: number) {
  const d = districtAt(x, z);
  return d?.field.tints[indexOf(d.field.bounds, Math.round(x), Math.round(z))];
}
// Only suppress procedural scatter where the new survey actually built
// something, not over an entire region. Original plots remain unchanged.
const reserved = new Set<number>();
const key = (x: number, z: number) => Math.round(x) * 1024 + Math.round(z);
function keepClear(x: number, z: number, r: number) {
  for (let a = Math.floor(x - r); a <= x + r; a++)
    for (let b = Math.floor(z - r); b <= z + r; b++)
      if (Math.hypot(a - x, b - z) < r) reserved.add(key(a, b));
}
for (const d of districts) {
  if (d.caveStudy) continue;
  for (const o of d.structures)
    if (o.at[3] === "L0")
      keepClear(
        o.at[0],
        o.at[2],
        o.kind === "inn" ? 11 : o.kind === "lamp" ? 1 : 6 * o.scale,
      );
  for (const w of d.ways)
    for (const [x, , z, l] of w.points)
      if (l === "L0") keepClear(x, z, w.width / 2 + 1.32);
  for (const f of d.features)
    for (const [x, , z, l] of f.points)
      if (l === "L0")
        keepClear(
          x,
          z,
          f.kind === "model"
            ? 1.35 * (f.scale ?? 1)
            : f.kind === "mark"
              ? 2.1
              : 6.6,
        );
  keepClear(d.start[0], d.start[2], 2.1);
}
export const cleared = (x: number, z: number) =>
  reserved.size > 0 && reserved.has(key(x, z));
