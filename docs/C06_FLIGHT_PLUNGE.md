# C06 powered-flight and glide plunge

Base: exact B23 technical source 2142576754003ea47c76735ac68ed9f2026e1978. On the same attack input that previously only armed a normal-ground/light attack, actual powered flight or free gliding now consumes the down edge, closes the wings, resets the traversal owner, keeps only 25% of old horizontal velocity, and enters the existing sword-first plunge at vertical speed no slower than −15.5 m/s. Pointer-up is not a second input for this action. Normal ground/charge and ordinary jump descent use the same existing actions and timings. The minimum solid-ground clearance guard is unchanged, as are the water/climb and occupied/supported carrier guards. Intentional wing plunge has a bounded 6.5 s timer; environmental updraft remains displayed, but cannot redeploy wings or rise during this dive or its physical landing recovery. Wet entry still cancels the move before landing impact; only the same capsule ground and impact code resolves one `plungeLand`.

## Measured
- Real CDP touchscreen `#R`/attack and keyboard glide, in normal WebGL gameplay at 60Hz. From rising powered flight (+7.087m/s) the pointerdown gave −15.5m/s immediately, no held attack/job; grip attached and blade tip .749m below grip in actual frame. Powered/glide dry drops .70/.683s to one landing impact; elevated dry path y114.863→18.294m in 3.45s still completes with one impact. Repeated attack and jump during plunge do not retrigger.
- Active native updraft near x30/z7 remained active while velocity reached −17.462m/s and body fell 3.313m over 12 fixed steps without reopening wings. Close-ground tap kept existing flight rather than landing damage. Lake x6/z43 converted the attack to real swimming with no sword hit. Isolated synthetic v2 save and protected backup retained; no transient action fields written.
- Existing deterministic C06 regression ran ground four-hit/charge/cancel/jump/physical collision and conflicts for climb, water, occupied/supporting carriers. Existing actual touch/mobile Web bridge haptics suite passed normal bursts, hold, cancel, dive and independent feedback setting. TypeScript and diff check passed. Native Android motor/device/installation: NOT RUN.

```bash
CHROMIUM=/path/chromium node tests/c06-flight-plunge-live.mjs <fresh-evidence-dir>
CHROMIUM=/path/chromium node tests/c06.mjs
CHROMIUM=/path/chromium WS_HAPTIC_PROBE=1 node tests/c06-action-gameplay.mjs
```
See [measured receipt](../checks/c06/flight-plunge-live.json). No new animation system, no map change, no signed build or public release.
