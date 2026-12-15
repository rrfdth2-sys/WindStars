# M01 QA9: fixed loop separation, bounded backing and a continuous return

Private standalone package, same QA-only signer and package as QA8, build code 9. No official B25 code/saves/APK integration. QA6 fork reference remains separately accessible. Android installation and performance are not established by the browser tests.

## Changes and how to reproduce

- QA8 low loop 41.10 m: yes, two distinct authored rails/boards were vertically piled on the same world line; the nearest upper rail is only 5.8 mm higher. Do not copy the user's screenshot (it has another overlay). The Forge recipe now takes the high line around the outside, finishes the high descent before the trailing merge and briefly widens the actual supporting structure under the converging rails. The common return is one physical edge, not two hidden/overlapping decks. Both outer walkways meet the shared path; the unsafe inward duplicate slabs end before the fork. The regular high/low banks are retained outside overlapping approach envelopes.
- While seated, hold 前进/后退. A reversal first brakes to zero, dwells 150 ms, then adds bounded reverse traction capped at 1.25 m/s. Release coasts on an ordinary lane. A whole parked body must remain in its current clear corridor; lifts, rotary decks, and the fork/merge protection boundaries cannot be crossed backward. Same integrator and signed Rapier clearance query, no car/camera flip; automatic destinations still follow the directed graph.
- After the ordinary stop at 归谷站, choose 绕回出发站, then drive the new physical west crossover. A 60 m lane includes an outward flare, opposite-banked turns and actual same-rail reconnection. The final bounded roll stops at the same starting coordinate and station on the outbound rail. You may dismount or choose 再次出发. No warp, additional rotary port, new official map or itinerary UI. Destination self-routing/full one-shot lap modes are separate future scope.
- Camera/level/footing behavior is fail-closed; never claim arbitrary egress under a locked lift/rotary, or six edge samples without a detectable strip beside a mechanism.

## Build and exact evidence

Use Android SDK 35 plus the existing dedicated QA signer with `android/build-m01-rail-qa9.sh`. Run Forge network and reverse/clearance fixtures, `tests/m01-rail-mechanical-clearance.mjs`, then both `tests/m01-rail-qa9-*-touch.mjs` on the same exact signed build from the production AppAssets entry. A synthetic negative object must hit in the real scene envelope. Browser/geometry results do not establish native Android installation, performance, or a formal map release.
