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

Next: turn the single private assembly into physical bodies, derive the actual
seat, lock and occupancy readings, reject missing-nose / missing-lock / obstructed
cases before a nominal drive. Verify both ways per wheel, not just exit position.
