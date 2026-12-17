import type {Location} from "./save";

/** Matches the existing copied-save cold-start contract. Never substitute a
 * nearby point, a new site, or an unproved fallback. Returning false permits
 * writing other progress while preserving the previous admitted anchor. */
export function sameColdLanding(anchor:Location,restored:Location|null):boolean{
  return !!restored&&restored.region===anchor.region&&restored.layer===anchor.layer&&
    Math.hypot(...restored.xyz.map((v,i)=>v-anchor.xyz[i]))<=.25;
}
