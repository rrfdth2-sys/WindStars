import type { RegionalPlan } from "./regional-rock";

// Compact, declarative, build-time output. No URLs, callbacks or user
// materials. Passage ownership remains with the original metre-cell union.
export type Lithology = "mine" | "crystal" | "abandoned" | "ruins";
export type Bed = {
  target: string;
  preset: Lithology;
  relief: number;
  clusters: number;
  drips: number;
  shade: number;
};
// Bounded authoring primitives in the same units and coordinate space.
// All framing, fallen rock and rails use the runtime's existing mesh shell.
export type Fitting = {
  id: string;
  kind: "brace" | "siding";
  at: [number, number]; // floor x,z
  along: "x" | "z";
  span: number; // post spacing, or length of the static loading siding
  support?: "loop-straight-seat-v1" | "prism-anchors-v1" | "prism-grounded-v2" | "prism-roof-v3" | "prism-bay-v4";
};
export const offsetAt = (r: Fitting, s: number, a: number): [number, number] =>
  r.along === "x" ? [r.at[0] + s, r.at[1] + a] : [r.at[0] - a, r.at[1] + s];
export function footprintAt(r: Fitting) {
  if (r.kind === "brace")
    return [-1, 1].map((sign) => offsetAt(r, 0, sign * r.span * 0.5));
  return Array.from({ length: Math.ceil(r.span * 2) + 1 }, (_, i) =>
    offsetAt(r, r.span * (i / Math.ceil(r.span * 2) - 0.5), 0),
  );
}
// Player-certified vertical band. Geometry may not project into the old
// tunnel footprint below this height; never encode saved player positions.
export const walkingBand = 2.23;
export type WestCut = {
  id: "selenite-fan" | "selenite-throat";
  from: number;
  to: number;
  profile: "karst" | "stope";
  relief: number;
  frames?: number;
};
export type WestDress={asset:"kaykit:dungeon:torch_mounted";depth:number;height:number;side:1|-1;scale:number};
export type WestBand={id:"low-adit"|"copper-slope"|"night-bank"|"abyss-north";from:number;to:number;profile:"adit"|"vault"|"erosion";relief:number};
export type DryNook = {id:string;asset:string;target:string;at:[number,number,number,"L-1"];yaw:number};
export type Study = {
  seed: number;
  beds: Bed[];
  preserveLegacy?: true;
  west?: WestCut[];
  westRim?: "laminated-v1";
  westSeed?: number;
  westBands?: WestBand[];
  westDress?: WestDress;
  extraWestLamps?: WestDress[];
  galleryFall?: "cliff-seep-v1";
  tidalFinish?: import("./tidal-finish").TidalFinish;
  dryNooks?: DryNook[];
  regional?: RegionalPlan;
  fittings?: Fitting[];
  // Surveyed clearance cylinders for old columns, lintels and hanging relics.
  keep: [number, number, number][];
};

export function isWestRaisedHeaderRecord(f:Fitting) {
 return f.id==="west-brace"&&f.kind==="brace"&&f.along==="z"&&f.span===4.59&&f.at[0]===-122&&f.at[1]===-104.7&&!f.support;
}

// Single increment, from the verified density survey, not an interval placer.
export const straightDensityV1={id:"loop-straight-west-108",kind:"brace",along:"z",
 at:[-122,-108] as [number,number],span:4.60,support:"loop-straight-seat-v1"} satisfies Fitting;
export const straightDensityEastV1={...straightDensityV1,id:"loop-straight-east-102",span:4.34,at:[-92,-102] as [number,number]} satisfies Fitting;
export const straightDensityCrossV1={...straightDensityV1,id:"loop-straight-cross-97",along:"x",span:4.34,at:[-97,-113] as [number,number]} satisfies Fitting;
export const straightDensityEast98V1={...straightDensityEastV1,id:"loop-straight-east-98",at:[-92,-98] as [number,number]} satisfies Fitting;
export function isStraightDensityV1(f:Fitting){
 return [straightDensityV1,straightDensityEastV1,straightDensityCrossV1,straightDensityEast98V1].some(d=>
  f.id===d.id&&f.kind===d.kind&&f.along===d.along&&f.at[0]===d.at[0]&&f.at[1]===d.at[1]&&f.span===d.span&&f.support===d.support);
}
