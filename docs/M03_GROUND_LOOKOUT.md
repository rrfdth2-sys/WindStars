# M03: Ground-founded lookout recipe

This Forge recipe produces a compact, low step-up lookout: a stone bed,
walking deck and three posts with two guard rails. The guard is on world −Z;
the +Z landward side is intentionally open. It emits geometry only after
sampled floor support, dry conditions and head clearance are established
across both the proposed footprint and the approach. The caller owns the
world queries, instancing, colliders and actual walking validation.

Run `node tests/m03-ground-lookout.mjs` for the shape and rejection
contracts. This commit does not enable a placement, change the world or the
rail tree, amend save slots, or publish an Android package. The original
private-world lookout pilot is separate from this reusable recipe.
