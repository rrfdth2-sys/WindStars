# M02-05 driving and structure witnesses: isolated, no network link

Parent runtime: 4c0353758b948edb98e2626a6760630800d4077d. The actual reviewed
Forge hillslope/open-span inputs were imported exactly from fc02e59 and paired
with the existing 6965ad9 field-habitat input. The first line, B25, packaged
assets, original save format, water runtime, and existing bridges stay frozen.
Only one explicit engineering fixture is active per opt-in AppAssets build.

- Hillside: 24.48818 m of independent rail, bounded original dry cut, 1
  existing agent-surveyed formation joint. The two real, supported trial
  docks are graded and held by the established stopping/braking controller.
  A normal local save can start on these correctly modelled dry docks; no
  natural walk-out into the terrain is claimed (HOLD).
- Dry-shore span: 24.44608 m live rail, with only two surveyed dry abutments.
  Mesh and Rapier share one actual open-span beam. The continuous soil
  extrusion stops at each bank; it is not put in the water. Temporary dry
  shoreline steps share visible tread and collision triangles. Fixture
  contains no cross-regional connection or new world-teleport authorization.
- In both: native joystick, camera, atlas and save behavior are real. The
  existing single cart authority integrates arc metres. The live Rapier
  world sweeps the whole carriage and samples actual structural support at
  each tested rail joint. The negative build alone adds a visible locked
  construction bar and its matching collider.
- Bridge/old timber route and a 2,907-point protected grid have production
  host checks, including 991 existing S4 water columns. A first check used
  raw floating-point serialization across Node and Chromium and rejected
  that setup; the versioned pin compares the same units to one micrometre.

Use the same verified field-habitat private snapshot as the first line.
Optional clearance test runs actual installed structural colliders only.

    node tools/m02-template-survey.mjs "$FIELD_SNAPSHOT/districts.json" .studio-build/template-survey
    NODE_ENV=production WS_M02_TEMPLATE=hillside \
      node tools/m02-world-preview.mjs "$FIELD_SNAPSHOT" .studio-build/hill-web
    WS_M02_TEMPLATE=hillside CHROMIUM_BIN=/path/to/chromium \
      node tests/m02-world-ride.mjs .studio-build/hill-web "$FIELD_SNAPSHOT/districts.json" .studio-build/hill-receipt
    node tests/m02-template-clearance.mjs "$FIELD_SNAPSHOT/districts.json" .studio-build/bridge-clearance.json

Use shore-span in both selectors for the bridge. The physically obstructed
hillside negative additionally requires WS_M02_TEMPLATE_OBSTRUCTION=1 in
both the build and test. Neither option touches a signed file or appears in
the ordinary first-line build. Android, signing, and a real shared railway
network are out of scope; positive software WebGL is not a native device check.
