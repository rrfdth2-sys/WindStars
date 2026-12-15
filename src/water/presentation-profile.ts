import type { Body } from "../cartography/water/schema";
import source from "./presentation-presets.json";

// Authoring/QA metadata, not a new water or save protocol. W14 numbers are
// appearance candidates, not physical measurements. Distances are metres.
export const aquaticPresentationSchema = "windstars.forge.aquatic-presentation/1";
export const aquaticPresets = source.presets;
export type AquaticPresetId = keyof typeof aquaticPresets;
export type AquaticPreset = (typeof aquaticPresets)[AquaticPresetId];

export function aquaticPreset(id: unknown): AquaticPreset | null {
  return typeof id === "string" && Object.hasOwn(aquaticPresets, id)
    ? aquaticPresets[id as AquaticPresetId]
    : null;
}

// One opt-in host trial. A drafted river, sky reach, gallery or crossing
// keeps its existing optics. Unrecognised or moved layers fail closed.
export const moonPresentationId = "ClearAlpineLake";
export function moonPresentation(body: Pick<Body, "id" | "kind" | "bed" | "layer">) {
  return body.id === "moon-lake" && body.kind === "lake" &&
    body.bed === "terrain" && body.layer === "L0"
    ? moonPresentationId
    : null;
}
// An independent, surveyed reach of the existing river, not the new
// tributary or a whole-river claim. World X is a stable construction station.
export const ravinePilot = { body: "ravine", fromX: 164, toX: 188, size: 128 } as const;
export const ravinePresentationId = "TurbidRiverineChannel";
export function ravinePresentation(body: Pick<Body, "id" | "kind" | "bed" | "layer">) {
  return body.id === ravinePilot.body && body.kind === "river" &&
    body.bed === "terrain" && body.layer === "L0"
    ? ravinePresentationId
    : null;
}
export const presentationBudgets = [
  { particles: 36, shafts: 0, interference: 0 },
  { particles: 76, shafts: 3, interference: 1 },
  { particles: 132, shafts: 6, interference: 1 },
  { particles: 192, shafts: 8, interference: 1 },
] as const;
export const presentationBudget = (quality: number) =>
  presentationBudgets[quality] ?? presentationBudgets[0];
