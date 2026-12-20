import type { Body } from "../cartography/water/schema";

// S4 visual calibration, not a second fluid model. Units: metres, m/s, seconds.
// Keep the original pool/lifetime and C03-catch gate. The swim ceiling comes
// from Adventure's existing hand splash depth; full speed is its 3.54 m/s crawl.
export const contactBudget = {
  schema: "windstars.s4.surface-contact/1",
  instances: 12,
  lifetimeS: 1.38,
  wadeIntervalS: 0.32,
  minRelativeMps: 0.59,
  fullWakeMps: 3.54,
  strokeDepthM: 1.02,
  minColumnM: 0.045,
  liftM: 0.032,
  maxLevelDeltaM: 0.025,
  // Bound the work of shoreline checks at emission, not per-pixel/per-frame.
  samples: [0, 0.2, 0.56, 1],
} as const;

// Reuse the readWater API-1 dimensions + wave setting. Narrow water limits
// spread; moderate wind carries a wider crest. A waterfall is not a surface.
export function contactProfile(body: Pick<Body, "kind" | "width" | "wave">) {
  if (body.kind === "waterfall") return null;
  return {
    schema: contactBudget.schema,
    maxRadiusM: Math.min(3, body.width * 0.36),
    spread: 0.94 + 0.18 * Math.min(1, Math.max(0, body.wave)),
  };
}
