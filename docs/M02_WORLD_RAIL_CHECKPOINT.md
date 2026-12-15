# M02: first open-world railway (private, isolated)

Base: exact 6965ad94cb706f301705201e1b56b5284c541cb5 field-habitat geography,
not the railway lab and not the B25 APK. The rail line, hold, volume, cart and
fixed-track modules come from QA10 59e3267561223759cfd6b670e84271a357ed5f61.
The atlas/region bridge consumes actual Forge arc samples and signed local
journeys from registry 4d7278109dcdcecaf715998f32e7d5a27d9ba684.

- Existing explorer movement, landscape touch, camera, atlas and v2 region
  save schema stay in use. The isolated Web host has session-scope save storage
  and a separate content journal. It never writes the installed-game save or
  persists a carriage pose.
- Boarding/exit require assigned physical stop support and real capsule
  clearance. One existing game-grade cart integrates arc metres; existing
  Rapier streams terrain, sweeps obstacles and advances the world at its normal
  fixed update. No second train integrator or train forces in Rapier.
- Survey render triangles and structure colliders share their point rows. The
  west platform bench cuts at most 0.16 m; existing field and water stay in
  place. No warp, old asset replacement, or hidden floor.
- Rejected alignment 709f8709/2eb7e71c hit actual Creekwind garden floor rays
  during startup (unsupported/buried). The unchanged 7018579e field Web
  control booted. The revised measured input reroutes/trims the east tail
  outside the 31 existing farm boxes while protecting both station IDs.
- Exact revised route and positive/negative comparisons: source
  feature/m02-creekwind-south@7b111e89b06a43b1abf7245f3c68919547d8ef1f.

## Reproduce

Use the verified private field-habitat production output, with its original
districts.json, summary.json and web/ directory. Build separately:

    node_modules/.bin/tsc --noEmit
    node tools/m02-world-preview.mjs "$FIELD_SNAPSHOT" .studio-build/m02-web
    CHROMIUM_BIN=/path/to/chromium node tests/m02-world-ride.mjs \
      .studio-build/m02-web "$FIELD_SNAPSHOT/districts.json" .studio-build/m02-witness

The build tool re-hashes the pinned terrain and every borrowed authored asset.
The scoped witness uses exact AppAssets production Web bytes and landscape touch
events on real game elements; it cannot prove Android or mobile performance.
Signing, APK publication and any official-version/old-save modification are
out of scope. Standalone lab networks, turntables and lifts remain separate.
