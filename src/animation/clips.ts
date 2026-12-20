import { AnimationClip, QuaternionKeyframeTrack, type Object3D } from "three";

// Only local rotations authored in the same bind axes, no root motion.
// Call during asset preparation, before constructing Character.
export function mapRotations(
  source: AnimationClip,
  actor: Object3D,
  action: string,
  names: Readonly<Record<string, string>>,
  layer: "upper" | "lower" | "both" = "both",
) {
  const used = new Set<string>();
  const tracks = [];
  for (const track of source.tracks) {
    if (
      !(track instanceof QuaternionKeyframeTrack) ||
      !track.name.endsWith(".quaternion")
    )
      continue;
    const name = names[track.name.slice(0, -11)];
    if (!name) continue;
    const lower = /^(thigh|calf|foot)-?1$/.test(name);
    const upper = /^(head|chest|(arm|fore|hand)-?1)$/.test(name);
    if (!(upper || lower) || !actor.getObjectByName(name))
      throw Error("Unknown pose joint " + name);
    if ((upper && layer === "lower") || (lower && layer === "upper")) continue;
    if (
      used.has(name) ||
      !track.validate() ||
      !track.values.every(Number.isFinite)
    )
      throw Error("Invalid rotation " + name);
    used.add(name);
    const copy = track.clone();
    copy.name = name + ".quaternion";
    tracks.push(copy);
  }
  if (!tracks.length) throw Error("No mapped rotations");
  return new AnimationClip(action, source.duration, tracks);
}
