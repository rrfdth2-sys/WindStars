# B25 field fix: keep the existing S4 creek active in production

**Scope:** private isolated Web candidate only; no APK, signing, confirmed Android fix, terrain or world-identity change. The signed B25 control (`e391b257e5479dda5035544612cfefb075524c5004a12295d79c6c08656a169c`) contains the frozen 71-file Web inventory `ad6dddd474e6c7fcc9b96c6bbfa19121eceb178d22dc265bb9a702d8ceab71e4`. The after build is 71 files / 19,785,132 bytes / `5ecd9ca50e3f6385c828ba690c4f0073f776c6f28097cc6d2cb6bf6dfdd864b9`. Both have the same compiled creek landscape/bridge digest `47f1c86bd5605bd794e6134624a39ff098246f1a4c58fb667ef2e914a176e75b`.

## Cause and correction

The screenshot shows the actual wooden `cw-brook-span`, not the separate old-valley boardwalk. The base route reaches `[344.35,84.3] → [355.7,61.6]` (XZ m), crossing the original authored spring-fed brook around `[350,72]`. The shipping entry embeds the audited exterior but deliberately does **not** set DEV `trial`. S4 used `trial` as an extra activation check, so the renderer, HUD, buoyancy and bank ecology did not receive the exterior creek. The older 638-step experiment used a DEV trial and did not cover this production activation difference.

The only runtime diff is in `src/cartography/water/map.ts`: bind each existent, validated tributary of the *already selected* active exterior districts. The original `active.ts` gate remains authoritative; no user content pack, query or change of save slot can enable this. The same authored spring, graded bed, brook, downstream connection and player controller are used. No decorative plane was drawn to mask the fault. Ridges, the older boardwalk and rocky seam are separate work.

## Evidence and reproducibility

- [Production S4 source-profile](../checks/v01-f/field-fix/s4-production-profile.json): 486 measured flowline queries, zero misses after fixing activation (485 misses on the shipped adapter). The exact bridge column at `x=350,z=72` has bed 14.2 m, surface 15.633 m and depth 1.433 m; at least 1.143 m/s downstream along the sampled centerline. 7,389 old water queries are hash-identical before and after; the ordinary no-exterior entry stays at zero extra ports. With the real compiled region except for a deliberately reversed head, S4 rejects the invalid join.
- [Native-browser comparison](../checks/v01-f/field-fix/bridge-production-browser.json): normal offline root `https://appassets.androidplatform.net/index.html`, no trial/debug path, using an explicit synthetic slot fixture. The same approximate viewpoint derived from the user's minimap showed dry ground in the signed-package bytes, then a visible continuous creek in the corrected Web build. The two virtual cameras match to within 0.771 mm and identical orientation. At 468 stations beyond the old flat-plane edge, actual renderer geometry had zero water heights before and all 468 after. All 485 new-reach samples are covered after; final instanced surface still uses the existing S4 material and adds 3,040 tributary triangles. One matching SwiftShader bank frame reported 37 draw calls in both; not a mobile benchmark. The same synthetic wet slot fell back to an old safe area in the shipped control. In the fixed root it cold-restored beneath the unchanged deck to an actual HUD depth of 0.8 / 1.4 m; trusted CDP touch moved the live swimmer 5.536 m down the existing brook while preserving water and region identity. The receipt includes image digests as well as the channel mesh and physical state observations.
- Rebuild in a new private directory with B25's existing recovery recipe, the original sealed F03 districts/private caches and the version label source overlay. Apply only the one map adapter diff. Copy the exact signed B25 `assets/` read-only into a disposable reference directory, rather than reusing a DEV page. The after folder comes from `node tools/creekwind-build.mjs --unsigned-private-test <id>`, not the APK packager.

```sh
# Work from this feature checkout, sharing the original locked dependencies.
NODE_ENV=production node tests/b25-creek-s4-profile.mjs \
  "$EXACT_B25_SOURCE_STAGE" "$PATCHED_B25_SOURCE_STAGE" "$PATCHED_PRODUCTION/districts.json"
CHROMIUM=/path/to/chromium WS_B25_QA_DRIVER=/path/to/checked-out-b25-rc/tests/b25-production-replay.mjs \
  node tests/b25-river-production.mjs "$SHIPPED_B25_ASSETS" "$PATCHED_PRODUCTION" "$DISPOSABLE_RECEIPTS"
```

Only **user-reported** original Android visuals exist. Do not label the patched artifact Android-tested or begin W11/W14 integration. If the later water-feel work needs an entry/stroke signal, reuse the existing post-collision `this.wake.tick(p,v,time,swim,wet,catchHand)` in `src/game.ts`, feeding the pooled visual rings of `src/water/interaction.ts`; do not add a second water integrator or another force.
