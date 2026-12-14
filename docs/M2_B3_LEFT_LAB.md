# M2: left turnout lab (DEV only)

This is an incremental branch of the WindStars M2 experiment, **not** a switch in
the production world. The historic MAIN comparator at `7ac1ed2` is unchanged.
Its physical rear pair lost contact at ticks 224–226. A missing nose still allowed
a traversal. Those failures are not cleared by a geometry pass.

## First restore point

From repository root, using Python 3, NumPy, jsonschema and Pillow:

    python3 -B tests/m2_b3_contract.py PRIVATE_B2_EXPORT PRIVATE_B3_ZIP
    python3 -B tests/m2_b3_adapter.py PRIVATE_B2_EXPORT PRIVATE_B3_ZIP PRIVATE_OUTPUT

The B2 directory is the SHA-pinned output of `tests/m2-export-closed.py`. B3 is
the original Turnout ZIP named in the handoff, not RailMachinery, and is not
published here. Keep the working outputs outside the checkout. No intake preset
is authoritative, including the one marked HOST. The private builder is used only
after the pin checks in this CLI; never use the supplier's switch labels as physical readings.

* Measure the **actual** B2 triangle coordinates and both visual/physical copies.
  The entry tangent is outward, opposite travel. B2 uses ground origins plus a
  0.18 m Y offset; B3 positions are at rail top. Yaw +90° maps local +Z to game
  +X and local −X to game +Z. Offset the rig by 4 m. The independent branch exit
  is not at the main exit Z. See `checks/m2/b3-contract.json`.
* This 280 kg car and 1.56 m axle spacing are the live experimental fixture,
  not B2's static demonstration car. Keep the 1.00 m clear gauge distinct from
  1.06 m centre spacing. The .052 m lip, .044 m thickness and .098 m check
  opening are out of range of the supplier's trial schema. The separate strict
  lab profile accepts only these pinned values. No vendor schema was relaxed.
* Reuse B3's builder, role hierarchy, mesh collection, common collision material,
  lever mesh, rail section writer, sensor identities and GLB writer. Replace
  the merged root with role-specific spans and correct the incompatible head
  paths, blade tapers, toe/heel clearance, movable frog insert, rod and lock
  geometry in the adapter. The only generated artifact used here is one COL
  experiment. It is not the supplier's LOD0, a full visual asset or a gameplay grant.
* `checks/m2/b3-private-geometry.json` measures all 12 top corner positions in
  the final GLB. Corner fit is not a swept-vehicle test. 1.6 mm seams are real
  cuts, not covered by any panel. Sensors are only positions at this stage.
  Candidate rail sits on discrete ties; ballast and full foundation qualification
  remain open. No registry, Forge, Android, official save, merge, B24 or APK change.

## Physical preflight (revision 2, stationary only)

    CHROMIUM=/path/to/chromium node tests/m2-b3-host.mjs PRIVATE_OUTPUT/left-col.glb PRIVATE_RESULTS

Run against the existing real-game asset set (including the ignored public/
GLBs and Basis decoder). The first boot without them timed out; that was NOT a
physics result. The re-run opened the game, used its actual scene, renderer and
Physics class in a separate disposable world, then checked the player coordinates,
carrier count and both storage snapshots. This is a collision diagnostic, not an
art preview. See `checks/m2/b3-host.json` for hashes, version and raw samples.

* Earlier rod/stand interference and blade heel overlap required machining
  the relevant spans. A 36-tick lever trial failed closed on a later stroke.
  Revision 2 uses a 60-tick request ramp with physical arrival required.
* Six Rapier bodies keep their original colliders and joints for six consecutive
  alternating throws. Each physical end and withdrawn pin are checked, not just
  the requested state. Two blade, two nose, two rod-slot/locking-pin and three
  occupancy readings come from colliders, joint/body transforms and shape queries;
  the middle of the turnout is protected separately. The follower drives use real
  joint feedback, not a claim of independent passive force transfer.
* All eleven rejection fixtures run before the throws. They inject a hostile
  grant to the existing M2/lever gates at rest. They test brake **requests**, not
  the stopping distance of a moving car. The positive control is deliberately
  disconnected from traction. Only the signed A gate can issue live authority.
* `m2-native-rig.mjs` and `m2-steel-head.mjs` preserve the previous worker's
  isolated bench. This test supplies the single B3 layout, not two snapshots.
  Six unloaded strokes are not a loaded-contact pass. Subsequent exploratory
  host-physics diagnostics showed intermittent unloading and unstable mechanical
  feedback under load. Through-drive and real authorization remain HOLD.

Next: preserve seat measurements under load and instrument all four wheels
through the main crossing and diverging return before any admission decision.
