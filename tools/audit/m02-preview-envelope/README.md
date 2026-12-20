# Preview Forge reachability evidence
This branch changes no runtime file. The observer is a patch for a disposable checkout from exact source commit `64226e329fe0d8c7d459e341b67708d447bc1549`. Never apply it to a deliverable: a temporary global observer is needed to copy the raw measured geometry to the private test host.

Use the original authorized pinned district, return-closed, shaft and flora inputs already required by `tools/m02-unified-web.mjs`, at any private locations. The deployed entry is always appassets index.html. Reuse the unchanged synthetic seeds for the two Preview builds; do not use a player save. In a separate checkout:

1. Apply `instrumentation.patch`, then run `npm exec tsc -- --noEmit`.
2. Set `WS_RECOVERY_SEALED_FORGE=1` and the original `WS_ANDROID_RAIL_PREVIEW=shaft` or `yard`. Yard additionally uses `WS_M02_UNIFIED_YARD_OPTIN`, `WS_M02_UNIFIED_YARD_DOCK_OPTIN`, `WS_M02_UNIFIED_YARD_BENCH_OPTIN`, `WS_M02_UNIFIED_YARD_SEAT_OPTIN`, `WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN`, `WS_M02_YARD_SAFE_RELOAD_OPTIN` each set to `1`. Preserve all original integrity guards.
3. Build from its root with `node tools/m02-unified-web.mjs FIELD_ROOT RETURN_JSON SHAFT_JSON FLORA_JSON audit/shaft-instrumented` (similarly `audit/yard-instrumented`).
4. Run `node tools/audit/m02-preview-envelope/read-live-preview.mjs shaft /path/to/shaft-synthetic.json` and the same with `yard` and its seed. Set `CHROMIUM_BIN` when needed. The test writes raw receipts to the private `audit/` folder; do not publish them.
5. Run `python3 tools/audit/m02-preview-envelope/classify-preview-envelope.py audit`. Source inventories were enumerated from the base `src/` with `rg -n 'castRay|castShape|intersectionsWithShape|intersectionWithShape|computeColliderMovement|\.ray\('` and `rg -n 'createRigidBody|setNextKinematicTranslation|\.advance\('`.

The screen is not a removal certificate. Original caps retained and all 52,211 Forge colliders remain resident. No Android run, release, or residency optimization is attested.
