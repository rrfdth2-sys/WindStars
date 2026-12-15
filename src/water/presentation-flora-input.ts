// Sealed private test builds may generate a local replacement for this
// empty input. No vendor bytes or runtime network fallback in the repo.
export type FloraInput = { glb: string; albedo: string };
export function privateFlora(): FloraInput | null { return null; }
