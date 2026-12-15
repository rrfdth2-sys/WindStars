# M01 A2/B2 – C4 measured straight, read-only

Base [52602187](https://github.com/rrfdth2-sys/WindStars/commit/52602187a8b85ab29476321dade517784a1d471f).
[Earlier B audit](https://github.com/rrfdth2-sys/WindStars/commit/90aa2f330ef318243b4044feb9f4846686b3c5ab) concerned the incomplete patch, not this receipt.
[Pre-shadow failure window](../checks/m01ab/c4-initial.json) · [R1 measurement](../checks/m01ab/r1-shadow.json). Rollback: keep C4; only DEV tests, never a release or map change.

## Reproduce privately (Node 24, lockfile, local Chromium WebGL)

1. Use C4's [five pinned input paths](M01M_SIGNED_PHYSICAL_RETURN_HOLD.md#reproduce), generated GLBs and Basis pair. G07 is tests/m01m-lever-gate.mjs at 3659b13. No checkout changes to the old branches. The original A ZIP, complete delivery, nested unified ZIP, extracted source and traces stay **outside the served checkout**. Supply M01AB_COMPLETE (outer file), M01AB_UNIFIED (absolute extracted directory beside its same-name .zip), M01AB_RESULTS (fresh private directory).
2. Run:

```bash
set -o pipefail
node tests/m01ab-c4-capture.mjs --stream | node tests/m01ab-shadow.mjs > receipt.json
```

The left process boots the actual opt-in WindStars C4 entry. Trusted touch presses control walking, boarding, driving, stopping, reversing, return and dismount. A separate boot checks emergency evacuation. A third removes one running rail from a disposable physics world. Each pre/post-step observation includes live sensor readings, actual X force, body kinematics, actuator detents and signed grant. Each host step must make one chassis addForce call and one Rapier step. Right process receives one-way JSON batches, not objects or a return channel. No gate claim, force dispatch or speculative host state. A successful process exit means evidence collection/diagnostics succeeded, **not operational admission**.

3. Incremental audit: point M01AB_RESULTS at the prior shadow folder then use `node tests/m01ab-shadow.mjs --replay`; labelled offline, never a new host run. Private telemetry archive WindStars_M01_C4_R1_Shadow_Telemetry_20261215.zip SHA-256 621b150a732f117bf8f94bee94e40a65a7ceac62a16f642ebbf3ebe1434c7f9e. Capture hashes include timing and actual input pacing; reruns need not be byte-identical. Software WebGL and per-step timing do not indicate Android performance. Original compiler/test logs preserved in the unchanged source package, not replayed as new tests: A2 R1 80 + 36 = 116, B2 55. The 33 vendor checks overlap the unified manifest, not 33 additional assets.

## What the numbers mean

- Pinned 28 m flat bench, 2.55–7.50 m stations, 220 kg hull + fixed 60 kg load represented once by 280 kg B2 base. Rotation locked; massless 160 mm radius treads, 1.56 m axle spacing, 1.06 m rail centers (1.00 m inner gap). Uses 12 supported rest samples at ≤0.001 m/s and ≤0.001 rad/s. No claim beyond the straight proxy.
- [Mapping](../tests/m01ab-r1.mjs): observed signed net body force checked against C4's bounded motor and empirical 108 + 34|v| N drag. Motor/brake split is derived, not a separate force sensor. C4 has asymmetric −900/+640 N clipping. 728/896 N are nominal service/emergency requests, not guaranteed wheel forces. Candidate uses the 108 N intercept and retains uncalibrated R1 quadratic drag, adhesion, lag and power. B2 budget uses individual measured impulses per time step only while their corresponding original steel still exists; the separate prospective stop forecasts use level nominal assumptions. No physical hill ratchet fitted or inferred.
- [Comparison](../tests/m01ab-shadow.mjs): exclude missing steel, nonpositive reaction or invalid/latching acknowledgements from ordinary A2 next-step scoring. The last uninterrupted approach intervals are not the whole deceleration phase. Full-service envelopes substantially underpredict the real progressive lever stop (1.140 m vs 0.602/0.687 m). Do not use them for movement authority. A-v3 per-step displacement is **not** the route horizon A2 expects; it is copied for one-tick audit only, never renewed or extended by R1.
- **HOLD**: historic C4 still applies +420 N for one step with a removed rail because last step's contacts persist. The detached new observer rejects this immediately (A2 CONTACT_LOST, B2 zero traction); that is not a fix to C4's force owner. Simulated command failures are explicitly separate from genuine browser rail removal. No Android, C5 reconstruction, route-wide A2 grant, slope, real brake defect, platform, save or APK claim.
