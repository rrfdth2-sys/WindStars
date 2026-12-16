// This switch exists only in the pinned private Web builder. The two
// standalone recipes remain mutually exclusive unless the dedicated joint
// recipe explicitly requests both. It is not an APK/release option.
export function u01FieldSceneryMode(env) {
  const composed = env.WS_U01_G_FIELD_SCENERY ?? "";
  const pixels = env.WS_U01_DWELLING_PIXELS ?? "";
  const court = env.WS_U01_G15_COURT ?? "";
  if (![composed, pixels, court].every(v => v === "" || v === "1"))
    throw Error("Invalid private field scenery selector");
  if ((pixels && court) || (composed && (pixels || court)))
    throw Error("Select one independent scenery recipe or the dedicated composed recipe");
  return {composed: !!composed, pixels: !!(pixels || composed), g15: !!(court || composed)};
}
