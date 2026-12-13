import frozen from "./e10b-approved.json";
import type { Layer } from "../core/protocol";
export type Vec = [number, number, number];
export type Collider = { shape: "box" | "cylinder"; center: Vec; size: Vec };
export type FileRef = { path: string; bytes: number };
export type ApprovedArt = {
  id: string; name: string; title: string; category: string; style: string;
  role: "solid-offpath" | "floor-decor" | "mount-decor";
  anchor: "ground" | "rear"; placementScale: [number, number]; layers: Layer[];
  source: { author: string; license: "CC0-1.0"; publisher: string; archiveSha256: string; licenseSha256: string; sourceSetSha256: string; sourceSha256: string };
  dimensions: { min: Vec; max: Vec; size: Vec };
  triangles: number; primitiveDraws: number; materials: string[];
  model: FileRef; dependencies: FileRef[];
  colliders: Collider[]; lod: { near: number; far: number; mode: "full-mesh" | "cull" };
  reason: string; fingerprint: string;
};
type Catalog = { schema: "windstars.e10b.approved.1"; rows: ApprovedArt[] };
const manifest = frozen as unknown as Catalog;
if (manifest.schema !== "windstars.e10b.approved.1")
  throw Error("Invalid compiled art manifest");
export const activeArt = Object.freeze(manifest.rows);
const approved = new Map(activeArt.map((row) => [row.id, row]));
export const artByKey = (id: string) => approved.get(id);
export function e10Placement(asset: ApprovedArt, scale = 1, solid?: boolean, layer?: Layer) {
  return (layer===undefined || asset.layers.includes(layer)) && Number.isFinite(scale) && scale >= asset.placementScale[0] &&
    scale <= asset.placementScale[1] && !!solid === !!asset.colliders.length;
}
