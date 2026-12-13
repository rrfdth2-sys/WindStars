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
export type Study = {
  seed: number;
  beds: Bed[];
  // Surveyed clearance cylinders for old columns, lintels and hanging relics.
  keep: [number, number, number][];
};
