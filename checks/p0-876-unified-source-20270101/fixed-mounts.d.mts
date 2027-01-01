import type * as T from "three";
import type { Sign } from "../cartography/wayfinding";
type Mount = { point: T.Vector3; direction: T.Vector3; score: number };
export function verifiedMounts(input: {
  rock: T.Mesh[];
  signs: readonly Sign[];
  ray: T.Raycaster;
  Mesh: typeof T.Mesh;
  Raycaster: typeof T.Raycaster;
  front: T.PlaneGeometry;
  back: T.BoxGeometry;
  bronze: T.MeshStandardMaterial;
  revision: string;
}): ReadonlyMap<Sign, Mount | null> | null;
