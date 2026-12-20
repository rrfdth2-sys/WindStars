import { waters } from "../cartography/water/map";
import { computeMix, validateZones, attenuation } from "./mix";
import type { AudioFrame, Surface } from "./types";
import { clamp, dist } from "../land";

const zones = validateZones([
  ...waters.falls.map(({id,points})=>{
    const [x,y,z]=points[1];
    return {id,kind:"water" as const,center:{x,y:y+1.6,z},inner:6,outer:46,gain:.55};
  }),
  {
    id: "silver",
    kind: "forest",
    center: { x: -144, y: 9, z: -12 },
    inner: 30,
    outer: 102,
    gain: 0.24,
  },
  {
    id: "quay",
    kind: "village",
    center: { x: 38, y: 3, z: 76 },
    inner: 10,
    outer: 36,
    gain: 0.28,
  },
]);

export function valleyMix(frame: AudioFrame) {
  const mix = computeMix(frame, zones);
  const { x, y, z } = frame.position;
  // The shoreline is irregular. Attenuate its wash separately at altitude.
  const lake = clamp((91 - dist(x, z)) / 22) * attenuation(Math.abs(y), 1, 29);
  return { ...mix, lake: lake * (frame.indoor ? 0.25 : 1) };
}
export function surface(region: number, indoor: boolean, y: number): Surface {
  if (indoor) return "wood";
  if (y < 0) return "shallow-water";
  return [2, 3, 5, 6].includes(region) ? "stone" : "grass";
}
