# Held M02 return byte recovery
This is an isolated dry candidate. No operating endpoints, release, or build approval.

Source branch content: `feature/m02-jade-west-return-rev2@c43d347ee695cf7302936d71488564a5d6a54a65`, directory `studio/examples/m02`.
Stage the files below under the left-hand basename plus `.json`, copying repository assets (right-hand basename plus `.json`) byte unchanged.
Also copy each of the exact 12 `readOrder[].sourcePath` files in the west contract to the staged directory, preserving bytes, with filename prefix `m02-recover-` and original basename. The normalizer validates these twelve by SHA independent of alias. Use the original runtime checkout and dependencies for the three original generators; its three explicit inspection/wall/bay files must be available under its own studio/examples/m02.

```text
m02-west-chain-rev2-contract jade-s43-return-west-chain-rev2-batch.hold
m02-mid-east-outlet jade-s43-return-mid-east-outlet.candidate
m02-north-first-batch-assembly jade-s43-return-north-first-batch-splice.candidate
m02-mid-east-ridge jade-s43-return-mid-east-ridge.candidate
m02-north-root-phase-construction jade-s43-return-north-pine-phase.candidate
m02-north-first-batch-construction jade-s43-return-north-first-batches.candidate
m02-north-ridge-prefix-head-weld jade-s43-return-north-ridge-head-weld.candidate
m02-north-cw-main-underpass-prototype jade-s43-return-north-cw-main-underpass.candidate
m02-north-gap-68-100-build jade-s43-return-north-final-gap.candidate
m02-north-fern-belt-trestle-build jade-s43-return-north-fern-trestle.candidate
m02-north-east-high-trestle-build jade-s43-return-north-east-high-trestle.candidate
m02-north-east-return-viaduct jade-s43-return-north-east-viaduct.candidate
m02-s43-cw-ring-side-tail jade-s43-return-cw-ring-span-rev3.candidate
m02-s43-farm-bypass jade-s43-return-s43-farm-bypass.candidate
m02-s43-north-elbow jade-s43-return-north-elbow.candidate
m02-s43-inner-turn jade-s43-return-inner-turn.candidate
m02-s43-next jade-s43-return-foothill-next.candidate
```

| Original generator | SHA-256 |
|---|---|
| tools/m02-return-closed-input.mjs | 5dfca00e876486d1ee25e3c75512ec566b17bc0d35ba8bfaf1015dd3c5d04bff |
| tools/m02-return-inner-profile-input.mjs | b2125336bb441582d78ac0a9427e303d2c832cc9d00129b33abe7afe05c8dcf7 |
| tools/m02-return-pine-weld-input.mjs | eabc12fe3564fa789b17272e3c0a6f6b70cb08ca8b60da1d701d3eae27a4fc79 |

From the runtime checkout, set STAGE to the staged alias directory, SRC to the pinned Forge studio/examples/m02 folder, and OUT to a new empty output directory. Do not use a substitute geometry source.

```sh
node tools/m02-return-closed-input.mjs "$STAGE" "$SRC/jade-s43-total-return-topology.audit.json" "$OUT/phase1"
node tools/m02-return-inner-profile-input.mjs "$OUT/phase1/return-closed.json" "$SRC/jade-s43-return-east-inner-vertical-r2.geometry.json" "$OUT/east-profile.json"
node tools/m02-return-pine-weld-input.mjs "$OUT/east-profile.json" "$SRC/jade-s43-pine-steel-continuous-witness.hold.json" "$OUT/return-closed.json"
sha256sum "$OUT/phase1/return-closed.json" "$OUT/east-profile.json" "$OUT/return-closed.json"
```

Three phase hashes independently reproduced after scratch loss:
1. `ece9a83632874055b21f231c16c3babc636973ab26e451ef5a2c4ce927c5c70c`
2. `ce333baa5fb565369404baa2b4c8e422e024e1c2f29bb7b5abdf04a68b5e820f`
3. `33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868` (4,378,535 bytes; 482.18048337040034m; data grants no operating rights).
