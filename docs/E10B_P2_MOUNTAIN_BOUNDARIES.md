# P2: mountain production coverage and unresolved roles

This is a Studio/E10-B inventory and QA checkpoint, not a formal mountain map or APK change. Re-use the 531 normalized inventory (436 normalized geometry signatures), then identify a specific visual or physical role before taking more stock through the shared renderer. A screening or recipe citation is not admission.

| Role | Available now | Remaining proof or sourcing need |
| --- | --- | --- |
| Trail tread and bridge deck | Existing Forge route generation plus an independently tested procedural deck, within its test envelope | No stock bridge, catwalk or staircase is E10-B approved as a walkable structure. A route profile needs contiguous walkable width and capsule clearance across approach, joints and exit; verify loaded bounds, both directions and resume/save using the exact colliders. |
| Slope exterior stair and suspended edge | Existing isolated procedures and stair candidates; no blanket approval | Keep exterior stair, cantilever and fall-protection cases on structural hold. Exact geometry, real support footprint, edge/rail clearance and both-direction checks precede application; do not use stock thin deck or ornamental fence as collider evidence. |
| Grounded mountain building | Verified grounded Forge house, and separately scoped opaque wall dress and still-life props | Roof panels, doors/arches and stair openings must prove how dimensions and openings connect to this house; inventory shape, texture or render success is not structural, placeability or access evidence. |
| Rock face/cliff silhouette | Approved medium rock silhouettes, bounded Forge cliff shell and a narrow selection of L0 dry off-route stones | Existing approved dry L0 props do not create a cliff wall, slope, foothold, climbing path, or load-bearing terrain. Target any next source vetting at irregular large silhouettes and genuine edges, not more copied stone profiles. |
| Weathered ruins | M26 three known off-route low fragments in dry L0 closed scenery | Need visually distinct broken masonry without rectangular exposed backing and a terrain seam reference; reachable block, arch and stair need their own physics gate. An art-only model in the protected scenery zone is not a physical platform or barrier. |

A future source intake would need immutable artifact hash, original part and textures, documented scale/axes, author/license and redistribution rights; preserve source geometry independently from test-fixture geometry. No purchase, outside download, licensing assumption or multi-floor map change was done in this checkpoint. The target headcount is an output measure, not justification to accept a duplicate or incorrectly scoped part.

## M27 outcome: no change to the active registry

Seven CC0 stock candidates were staged for closed/dry surface flank and masonry decoration (no colliders). None of their exact normalized geometry hashes was in the earlier explicit review recipe/live list or in either approval registry; the stock E09 round-wide scatter was intentionally excluded. Five near-cull models were above the unchanged 1,200-triangle limit (1,444 / 1,578 / 1,793 / 2,254 / 2,256), so were held before live rendering. The wall endcap and small wall corner passed Studio and actual game rendering in one browser session, but both looked like intact capped posts rather than low broken masonry and were held at the art gate. No new approvals; prior **83 = 15 E09 + 68 E10-B** retained; official map uses unchanged. QA: 66.942 s total, 0.168 s staging prior to browser, no attributable model token metric available.

- Exact IDs, hashes, counts and cache behaviour: `checks/e10b/production-m27-inventory-audit.json`.
- Studio/browser proof and reasons for both hold classes: `checks/e10b/production-m27-live.json` and `checks/e10b/production-m27-art-decisions.json`.
- Reproduce with `tools/e10b-m27-mountain-review.json` and `tests/e10b-m27-mountain-fixture.json` using the existing stage and cohort tools.
- Next viable work: use the existing LOD pipeline to create genuinely lower-triangle near geometry for the five previously unrendered candidates, then check silhouette, material and packing before seeking real review. Do not rerun the rejected intact posts as ruin props or use any of this batch as walkable geometry.
