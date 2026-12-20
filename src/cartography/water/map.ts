import {
  baseWater,
  crystal,
  springCenter,
  springDepth,
  springBank,
} from "./catalog";
import { type Body } from "./schema";
import { createField } from "./field";
import { cellAt } from "../cells";
import { height } from "../../land";
import { mouth, sections } from "../../world/strata";
export { baseWater };
// Only this adapter knows the host terrain. The tool can inject its own
// surveyed metre grid; every consumer otherwise calls the same sampler.
export function surveyedBed(b: Body, x: number, z: number) {
  if (b.bed === "terrain") return mouth(x, z) ? Infinity : height(x, z);
  if (b.id === crystal.id) {
    const lateral = Math.abs(x - springCenter(-z));
    return (
      springBank -
      springDepth(-z) * Math.min(1, Math.max(0, (1.65 - lateral) / 0.65))
    );
  }
  if (b.bed === "gallery") {
    if (b.id !== "night-pool") {
      const c = cellAt(x, z);
      return c?.id === b.id ? c.floor(x, z) : Infinity;
    }
    if (b.id === "night-pool") {
      const d = -z;
      for (let i = 1; i < sections.length; i++) {
        const [a, h] = sections[i - 1],
          [v, k] = sections[i];
        if (d >= a && d <= v) return h + ((k - h) * (d - a)) / (v - a);
      }
      return Infinity;
    }
  }
  if (b.kind === "sky") return 36;
  return undefined;
}
import { exteriorDistricts } from "../active";
import { checkTributary } from "./tributary";
// Active cartography already selects trusted exterior districts for each
// entry. Production can publish an exterior without enabling trial saves.
const tributaries = exteriorDistricts.flatMap(({ exterior: e, field }) =>
  e?.tributary ? [checkTributary(e.tributary, e, field, baseWater)] : [],
);
export const waters = createField(baseWater, surveyedBed, tributaries);

// The existing Traversal controller owns buoyancy/drag and animated strokes.
// Shallow streams do not force a swimmer out of a walkable wading posture.
export function pool(p: { x: number; y: number; z: number }, time = 0) {
  const col = waters.sample(p, time);
  return col &&
    (col.depth >= 0.82 || (col.body.bed === "gallery" && col.depth > 0.31))
    ? col
    : null;
}
