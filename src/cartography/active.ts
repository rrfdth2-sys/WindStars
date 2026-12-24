import {edgeDistance,insideRing,insideWorld,oldWorld,LEGACY_EDGE,RENDER_EDGE} from "./exterior";
import embedded from "./districts.json";
import sceneFlora from "./surface-flora-compiled.json";
import { indexOf, sample, within, type District } from "./region";
import type { Feature, Point } from "./layout";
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
const androidEntry = !!(import.meta.env?.PROD &&
  typeof location !== "undefined" &&
  location.origin === "https://appassets.androidplatform.net" &&
  location.pathname === "/index.html");
// The sealed static build can only run on the app's normal offline origin.
// No query, fragment, editor snapshot or missing area can opt a build in.
if (__WS_PRIVATE_CREEK__ && (!androidEntry || snapshot ||
    inputs.filter(d => d.exterior).length !== 1 ||
    !inputs.some(d => d.id === "creekwind" && d.exterior?.tributary)))
  throw Error("溪风村候选入口或地图不匹配，保留现有存档");
// The standalone C03 practice APK shares the WebView origin, but its
// empty district list deliberately contains no campaign mine. Never infer
// practice mode from a URL, a save slot or an incomplete campaign alone.
const courtOnly = import.meta.env?.VITE_C03_COURT === "1" &&
  !__WS_PRIVATE_CREEK__ && import.meta.env?.VITE_WS_M02_WORLD !== "1" && inputs.length === 0;
// The isolated C03 field build uses the same frozen districts on Web
// and Android. The normal Android origin still requires campaign data.
const fieldBuild = import.meta.env?.VITE_C03_WORLD === "1";
const androidCave = fieldBuild || (androidEntry && !courtOnly) ? "windstars-underground-review" : undefined;
if (androidCave && !inputs.some(d => d.id === androidCave && d.caveStudy))
  throw Error("正式矿道数据缺失；停止加载，不改动存档");
// In a regular Web session the compiled review is still opt-in and isolated.
// Hash/search input cannot select geometry or a save store in the Android app.
const fragment =
  import.meta.env?.PROD && !androidEntry && !fieldBuild && typeof location !== "undefined"
    ? new URLSearchParams(location.hash.slice(1)).get("showcase")
    : null;
export const districts = inputs.filter(
  d => (!d.caveStudy || d.id === (androidCave ?? snapshot?.id ?? fragment)) &&
    (!d.exterior || (__WS_PRIVATE_CREEK__ ? androidEntry : !!snapshot) || (!androidEntry && !!fragment && inputs.some(q=>q.id===fragment))),
);
export const studies = districts.filter(d=>d.caveStudy);
const tour = fragment ? districts.find((d) => d.id === fragment) : undefined;
export const trialSettings: Snapshot | undefined =
  snapshot ??
  (tour
    ? { id: tour.id, start: tour.start, districts, hour: 10.5, weather: 0 }
    : undefined);
export const trial = !!trialSettings;
export const trialStart = trialSettings?.start;
// Only existing native E09 batches consume these proved decoration rows.
// The normal district, lots, water, navigation, reserves and save identities
// are byte-for-byte preserved (some hosts pin the whole district list).
const flora = sceneFlora as Feature[];
if(flora.length&&(!__WS_PRIVATE_CREEK__ || !androidEntry ||
  import.meta.env.VITE_WS_M02_DUAL!=="1" || flora.some(f=>f.kind!=="model"||f.solid)))
  throw Error("invalid isolated scenic decoration");
export const instanceFeatures = [
  ...districts.flatMap(d=>d.features.filter(f=>f.kind==="model")),
  ...flora,
];
export const instanced = new Set(instanceFeatures.map((f) => f.id));
export const exteriorDistricts = districts.filter((d) => !!d.exterior);
export const exteriors = exteriorDistricts.map(d=>d.exterior!);
export const withinWorld = (x:number,z:number)=>insideWorld(x,z,exteriors);
export const districtAt = (x: number, z: number) =>
  districts.find((d) => !d.caveStudy && within(d.field.bounds, x, z) &&
    (!d.exterior || (!oldWorld(x,z) && insideRing(d.exterior.ring,x,z))));

// Include only cells which meet the contour. Up to half a cell at the visual
// rim protects the capsule. It is not a region or a valid save destination.
export function exteriorCell(x:number,z:number) {
  const a=x+.5,b=z+.5;
  if(Math.max(Math.abs(a),Math.abs(b))<=RENDER_EDGE)return false;
  return exteriorDistricts.some(d=>within(d.field.bounds,a,b)&&
    (insideRing(d.exterior!.ring,a,b) || edgeDistance(d.exterior!.ring,a,b)<=Math.SQRT1_2));
}
export const renderedCell=(x:number,z:number)=>
  Math.max(Math.abs(x+.5),Math.abs(z+.5))<=RENDER_EDGE || exteriorCell(x,z);
export function raised(
  x: number,
  z: number,
  base: (x: number, z: number) => number,
) {
  // The two ghost rows used by clipped triangles must share the values of
  // the render mesh. They never grant movement or district ownership.
  const d = districts.length && (districtAt(x, z) ||
    (!oldWorld(x,z) && exteriorDistricts.find(q=>within(q.field.bounds,x,z)
      && edgeDistance(q.exterior!.ring,x,z)<=2.5)));
  // The original shader computes cavity lighting at ±2 m and normals at ±1 m.
  // The first two immutable rows are not allowed through the Forge millimetre
  // quantizer: sub-millimetre heights there would change B24's edge shading.
  if (d && d.exterior && Math.max(Math.abs(x), Math.abs(z)) <= LEGACY_EDGE + 2)
    return base(x,z);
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
