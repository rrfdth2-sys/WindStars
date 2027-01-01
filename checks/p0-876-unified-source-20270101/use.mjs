// Single construction only. No updates, scene mutations, persistence, or calls to the physics engine.
// A failed integrity, runtime, geometry or semantics check falls back to the complete original search.
export function verifiedMounts(input) {
  try {
    return lookup({ ...input, contract: "@CONTRACT@" }, "@TABLE@", "@SEAL@")
  } catch {
    return null
  }
}
