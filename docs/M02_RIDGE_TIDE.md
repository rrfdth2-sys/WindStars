# M02 | Silver Ridge & Tide Hall (private production Web only)

Base `7a10d4b1704a085a4f12cbe733dbd2eb080f2232`; geometry `7aed81b8f1151a03c10f33319946b54e29d0eed9`;
Web host `61ac1705d663e9e76be9b553b815da5dd6a3a07d`. No region migrations, earth cuts,
new external models or replacements of existing services. The existing QA10
cart, native earthwork meshes, surveyed ground and ordinary production
interaction/map rendering are shared. Candidate only: disable WS_M02_UPLAND to
remove both services. Use an isolated Web session, not a B25 origin.

* **银月北岭线 / L0**: 松岭南站 → 岩台北站. Three cubic edges, 29.999997 m of
  track, 22.799997 m stop spacing. Access from both original grass shoulders,
  not a pre-existing paved road. One old meadow save enters Silver Ridge on foot.
* **潮汐南廊线 / L−2**: 沉星廊站 → 潮汐廊站. 14.0 m of track, 10.4 m stop
  spacing. Uses the dry southern ledge of the tide-hall reached via the old mine
  descent, not the L−1 ore hall. The access paths meet the original tide-in and
  tide navigation points. A longer 14.54 m footprint crossed into drowned-river.
* The two-layer plan overlap is not a crossing. All four 1.06 m-gauge exposed
  ports are unconnected. No claim of a continuous service or a closed loop.
  A bounded graded contour circuit screen rejected its tested zero-cut layouts;
  see `studio/examples/m02/ridge-loop-screen.json`. This does not preclude local
  earthworks or other sites. The signed package, Android and mobile GPU testing
  are out of scope.

## Reproduction

Run with a fresh output directory, the private field-habitat-v1 snapshot
identified by the pinned districts and authored Web hashes, and the installed
project dependencies. Only the optional private preview plugin assembles the
two new services. For a joint candidate import each
`m02-{silver-ridge,tide-ledge}-entry.ts` with `openM02WorldRail(host,false)`;
enforce a single active rider across services and bind their maps together.

    node_modules/.bin/tsc --noEmit
    node tools/m02-ridge-tide.mjs "$FIELD" .studio-build/survey
    diff .studio-build/survey/ridge-tide.manifest.json studio/examples/m02/ridge-tide.manifest.json
    WS_M02_UPLAND=1 WS_M02_THROUGH=1 WS_M02_DUAL=1 node tools/m02-world-preview.mjs "$FIELD" .studio-build/branches
    export CHROMIUM_BIN=/path/to/chromium
    for name in tide-ledge silver-ridge; do
      WS_M02_UPLAND_TEST="$name" WS_M02_DUAL_TEST=jade WS_M02_THROUGH=1 node tests/m02-world-ride.mjs \
        .studio-build/branches "$FIELD/districts.json" ".studio-build/$name"
    done
    node tools/m02-upland-receipt.mjs .studio-build/branches .studio-build/receipt.json .studio-build/tide-ledge .studio-build/silver-ridge

The receipt checks both legacy byte-inventory serializations, route and
earthwork pins, actual PNG hashes, stop pairs, chart ownership, old v2 slot
isolation, reload tolerances and the walk home. Extra HOLD directories can be
supplied to preserve prior failed test attempts. No real player's save or
private Web payload is part of this repository.
