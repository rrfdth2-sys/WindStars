# M02: continuous rail-head meshes for banked Forge windows

The optional Forge emitter samples the existing 3D track frame and constructs
indexed rail sections with shared cross-section vertices. It does not alter
the centerline, bank, profiles, gauge or vehicle routing. Its native test uses
the public East Ridge survey, checks both actual rail heads in Rapier against
the banked normal, and checks that a removed head does not pass.

Run `node tests/m02-swept-steel.mjs`. The library is not a world activation,
railway release or validation of a private install candidate.

## Joined windows
For longer built corridors, `sweepRailSteelWindows` partitions the surveyed
lane by compiled edge knots. Each mesh stays within the original per-mesh
bound; oversized or invalid partitions fail rather than relaxing it. The
previous final and next initial rings are identical. The Range public case
covers both physical heads across two internal window joins and checks that
removing a middle head fails only the observation that lost steel. The helper
does not authorize route activation or unload occupied collision windows.
