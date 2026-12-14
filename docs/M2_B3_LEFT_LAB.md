# M2: left turnout lab (DEV only)

This is an incremental branch of the WindStars M2 experiment, **not** a switch in
the production world. The historic MAIN comparator at `7ac1ed2` is unchanged.
Its physical rear pair lost contact at ticks 224–226. A missing nose still allowed
a traversal. Those failures are not cleared by a geometry pass.

## First restore point

From repository root, using Python 3, NumPy, jsonschema and Pillow:

    python3 -B tests/m2_b3_contract.py PRIVATE_B2_EXPORT PRIVATE_B3_ZIP
    python3 -B tests/m2_b3_adapter.py PRIVATE_B2_EXPORT PRIVATE_B3_ZIP PRIVATE_OUTPUT

The B2 directory is the SHA-pinned output of `tests/m2-export-closed.py`. B3 is
the original Turnout ZIP named in the handoff, not RailMachinery, and is not
published here. Keep the working outputs outside the checkout. No intake preset
is authoritative, including the one marked HOST. The private builder is used only
after the pin checks in this CLI; never use the supplier's switch labels as physical readings.

* Measure the **actual** B2 triangle coordinates and both visual/physical copies.
  The entry tangent is outward, opposite travel. B2 uses ground origins plus a
  0.18 m Y offset; B3 positions are at rail top. Yaw +90° maps local +Z to game
  +X and local −X to game +Z. Offset the rig by 4 m. The independent branch exit
  is not at the main exit Z. See `checks/m2/b3-contract.json`.
* This 280 kg car and 1.56 m axle spacing are the live experimental fixture,
  not B2's static demonstration car. Keep the 1.00 m clear gauge distinct from
  1.06 m centre spacing. The .052 m lip, .044 m thickness and .098 m check
  opening are out of range of the supplier's trial schema. The separate strict
  lab profile accepts only these pinned values. No vendor schema was relaxed.
* Reuse B3's builder, role hierarchy, mesh collection, common collision material,
  lever mesh, rail section writer, sensor identities and GLB writer. Replace
  the merged root with role-specific spans and correct the incompatible head
  paths, blade tapers, toe/heel clearance, movable frog insert, rod and lock
  geometry in the adapter. The only generated artifact used here is one COL
  experiment. It is not the supplier's LOD0, a full visual asset or a gameplay grant.
* `checks/m2/b3-private-geometry.json` measures all 12 top corner positions in
  the final GLB. Corner fit is not a swept-vehicle test. 1.6 mm seams are real
  cuts, not covered by any panel. Sensors are only positions at this stage.
  Candidate rail sits on discrete ties; ballast and full foundation qualification
  remain open. No registry, Forge, Android, official save, merge, B24 or APK change.

## Physical preflight (revision 2, stationary only)

    CHROMIUM=/path/to/chromium node tests/m2-b3-host.mjs PRIVATE_OUTPUT/left-col.glb PRIVATE_RESULTS

Run against the existing real-game asset set (including the ignored public/
GLBs and Basis decoder). The first boot without them timed out; that was NOT a
physics result. The re-run opened the game, used its actual scene, renderer and
Physics class in a separate disposable world, then checked the player coordinates,
carrier count and both storage snapshots. This is a collision diagnostic, not an
art preview. See `checks/m2/b3-host.json` for hashes, version and raw samples.

* Earlier rod/stand interference and blade heel overlap required machining
  the relevant spans. A 36-tick lever trial failed closed on a later stroke.
  Revision 2 uses a 60-tick request ramp with physical arrival required.
* Six Rapier bodies keep their original colliders and joints for six consecutive
  alternating throws. Each physical end and withdrawn pin are checked, not just
  the requested state. Two blade, two nose, two rod-slot/locking-pin and three
  occupancy readings come from colliders, joint/body transforms and shape queries;
  the middle of the turnout is protected separately. The follower drives use real
  joint feedback, not a claim of independent passive force transfer.
* All eleven rejection fixtures run before the throws. They inject a hostile
  grant to the existing M2/lever gates at rest. They test brake **requests**, not
  the stopping distance of a moving car. The positive control is deliberately
  disconnected from traction. Only the signed A gate can issue live authority.
* `m2-native-rig.mjs` and `m2-steel-head.mjs` preserve the previous worker's
  isolated bench. This test supplies the single B3 layout, not two snapshots.
  Six unloaded strokes are not a loaded-contact pass. Subsequent exploratory
  host-physics diagnostics showed intermittent unloading and unstable mechanical
  feedback under load. Through-drive and real authorization remain HOLD.

## Rolling witness 01: emergency stops and two distinct HOLD causes

The command above now reruns the stationary suite **and** the new rolling
witness in the same browser. Previous exact evidence is retained at
`ef44530`; do not compare wall-clock times byte for byte. Read
`checks/m2/b3-rolling-01.json`; the separate private game image and
per-host-tick trace can be matched by the two SHA-256s.

**What changed and why.** The far-offset rig quantized a retracted/inserted pin
at the smaller solver dt. Measure in rig-local metres; offset only the rendered
group. Three reduced-coordinate hinges, each on its own physical pivot, prevent
spurious off-axis flex. A shared multibody parent trapped in Rapier 0.17.3.
The guide trial using overlapping fixed and moving constraints was unstable and
is rejected. None of those failed sketches is a live fallback. Blade and insert
mass now use the actual collision volumes and candidate 7850 kg/m³ steel;
axis torque uses the collider inertia plus the parallel-axis term. A seated
servo remains compliant and does not qualify as a passive mechanical lock.

The 28 m reference alignment, 280 kg mass split, wheel and lip envelopes and
1.56 m axle centres remain pinned. This **new** bench frees pitch, yaw and roll,
uses 6 explicit Rapier steps per 60 Hz host tick, and includes a visible 7.5 m
run-out at the measured branch exit. No route force or pose correction.
The bounded 50 N damping candidate opposes measured side-slip only on loaded
treads. Drawbar tests follow the body's real heading. The 6 mm round-edge
variant is a separately labelled hypothesis, **not** the original B2 wheel.
Grant injection is deliberately isolated from traction. Faults actuate real
braking. This is not gameplay dispatch, live M01-A permission or A2 validation.

* All eleven stationary refusals held; six alternating throws took 102 ticks
  each on the new unloaded hinge setup. Missing insert and missing locking pin
  each triggered measured emergency stops from 0.35008 m/s in seven ticks,
  19.14 mm longitudinal travel, 189.89 mm front clearance at the entry plane.
  These are slow-roll witnesses only, not full-speed stopping guarantees.
* Main / unfilleted: in the old ±120 mm window, positive reactions on **both**
  wheels were observed at 6/6 forward-axle and 7/7 rear-axle ticks. The crossing
  wheel used the real movable nose. This includes the braking interval, not a
  successful traversal: the insert rotated at 0.01627 rad/s at tick 218,
  above the 0.012 limit. Outside the window, other unloaded ticks remain.
* Diverging / unfilleted: the blade read 1.00498 (normalized travel) at
  X=5.31070 m, outside the 0.002 end tolerance. The trolley stopped early.
  Both round-edge trials also stopped for loss of seating. No reverse runs
  after the four failed departures. Substep failures are recorded separately
  from host-tick decisions; neither proves uninterrupted wheel support.
* Trace: per wheel, a contact counts a 60 Hz tick only when every substep
  contains a positive-upward normal. Positive impulse counts the integrated
  tick, not every substep. Gaps are Rapier nearest signed 3D distances in
  metres, not nominal flange spacing. A negative gap is solver penetration.
  Body offset tracks the arc; wheel offsets use actual axle centres to avoid
  including rigid-wheelbase chord sag. A zero-tick window is NOT RUN.

Next: couple physical locking seats to the rod and frog, without relaxing
speed, contact or end-position thresholds. Repeat in both directions before
considering any live movement grant. Forge admission, Android and B24 remain
outside this experiment.

## Physical crank and jaw transmission (rolling-02, supersedes rolling-01)

Rebuild the private collision asset with the adapter above. Use the command
from rolling-01 with the new output directory: the pin in
`checks/m2/b3-private-geometry.json` must match. Filename and logical asset ID
are stable; version the actual content by SHA, **not** just by its name.
Only text checksums, code and `checks/m2/b3-rolling-02.json` are published.

A single physical crank acts against the sliding carriage, which captures both
blade pins and the crank pin of a recessed pushbar under the moving nose. The
pushbar and its forks are rigid parts of the carriage. No second track and no
servo drives those four followers. Only the handle and locking pin are
actuated. Local engineering hypotheses: 7850 kg/m³ steel on the three head
spindles, passive bearing torque −3 I ω, slot clearance 80 µm / side and
50 µm solver allowance. The carriage and pin use prismatic impulse joints.
Each spindle uses a separate fixed pedestal with a revolute multibody joint;
sharing the roots caused an unreachable WASM trap on 0.17.3. A real foundation
and service recess in the host geology remain unbuilt. The collision GLB is
a physics experiment, not a final art asset.

**Chromium / actual host Physics and renderer**, six 1/360 s solver steps per
60 Hz tick, same 280 kg bench. Sensors are checked after **each** substep:
the first loss now cancels external thrust immediately and latches the test
brake from the next host tick. No nominal A grants are issued. The private
shot is the approaching front axle, not a claim that it crossed.

* Six alternating throws locked in 86 / 88 ticks. Measured normal impulses
  on the first stroke (N·s): lever→rod 36.47; rod↔blades 12.13 / 12.18;
  rod↔movable insert 15.47. All four pairs had positive contact impulse on
  each stroke. No early insertion while the carriage was in transit.
* All **13** injected unsafe conditions refused the input grant; 0 applied
  motor directions. Actual blade and insert obstructions both stalled the
  chain. A removed crank pin was separately rejected. The rolling missing
  nose/pin trials stopped in seven ticks from 0.34995 m/s with 189.93 mm
  front clearance; these are not full-speed stopping tests.
* A separate 100 N, 12-tick transverse load on the carriage registered
  14.03 N·s at the locking pin versus 0 without it. Maximum displacement
  1.130 mm with / 2.067 mm without. **HOLD**: this is load transfer, not
  sufficient pin rigidity. A prismatic guide is the next independent test.
* All four nominal starts are **HOLD**. First lost seating at X=4.86562 /
  5.97745 m (main, stock / rounded tread) and 4.88887 / 4.82935 m (branch).
  The pin and blade flags alone still appeared aligned at the first loss,
  but speed or end-position checks correctly rejected them. No run reached
  the crossing in this revision. Reverse **NOT RUN**. Keep rolling-01's
  crossing-window result distinct; it cannot be combined with this linkage.
  Full route, Forge, mobile performance and Android remain unapproved.

## Wheel carriers, proof of both exits, independent recount (rolling-03)

Run with the **same private GLB** as rolling-02. With Chromium, the repo's
locked dependencies and host assets available, from this exact commit:

    CHROMIUM=YOUR_CHROMIUM WS_NAV_TIMEOUT=180000 node tests/m2-b3-host.mjs PRIVATE_OUTPUT/left-col.glb PRIVATE_RUN
    node tests/m2-b3-recount.mjs PRIVATE_RUN/m2-b3-rolling.json PRIVATE_RUN/m2-b3-private-traces-v5.json

The recorded report is `checks/m2/b3-rolling-03.json`. The second CLI independently
checks the source and trace digests, contact counts and actuator conditions.
Its public arithmetic summary is `checks/m2/b3-rolling-03-recount.json`, not
a second host run. Earlier reports must be reproduced at their own commits.

* Same six permanent joints, wheel/rail envelope, 28 m bench and 280 kg
  total. The standing and slow-roll fault witness uses the rigid test car.
  The new drawbar candidate moves four 12 kg carriers out of the 220 kg
  chassis; 172 + 60 + 48 = 280 kg. Each runs on a ±38 mm guide. ForceBased
  spring preload = sprung quarter-weight, k=24 kN/m, c=720 N·s/m. Damping
  applies to independently measured slip at the loaded axles, ≤25 N each.
  Reset forces **and torques** each tick. An early suspension trial incorrectly
  omitted the initial 2.55 m station offset; another accumulated torques
  between steps. Both were rejected; never use those trial measurements.
* Two prismatic multibody guides keep the rod and lock shaft on their axes.
  Three additional bearing catches are **ideal Rapier fixed-joint constraints**
  armed against the measured relative pose, after independent bolt and seat
  confirmation in an empty turnout. This is not a structural load rating,
  a real pawl asset or a static rail replacement. All original moving bodies,
  permanent joints and solid colliders remain. Missing catch is separately
  tested; no automatic re-arm. 100 N guide deflection now 0.164 mm vs
  1.888 mm withdrawn, versus 1.130 / 2.067 mm previously. Six normal strokes,
  14 emergency refusals. Slow-roll removed nose and pin still brake.
* Actual browser game host and renderer: **four independent worlds**, each
  carrying one car and one physical mechanism on a complete outbound and
  return trip. No reset within a round trip. No lost seat or switch under
  occupancy in 3,798 host ticks total. Eight station stops within 11.45 mm;
  both wheel pairs made contact throughout the narrow ±120 mm crossing window
  in all eight legs. The crossing wheel received actual insert reaction in
  every window tick. No off-rail wheel impulse detected. No official movement
  grants, player riding, route alternation under repeated loading or live game
  installation proved here. The pictured elevated fixture is an instrumented
  cutaway; it lacks a foundation, final materials and approved surroundings.
* **HOLD**. Stock profile straight out/return: zero missing-contact substeps
  and zero wholly unloaded wheel ticks. Stock branch: 131 / 93 missing
  wheel-substeps and 11 / 9 wholly unloaded wheel ticks. The optional 6 mm
  profile branch had zero wholly unloaded wheel ticks; two missing-contact
  substeps remain on the negative-Z rear wheel at return ticks 227 and 228,
  car X=9.08225 and 9.05996 m. This is outside the narrow crossing window
  for that axle. Check the closure/wing and opposing guide, not just the nose.
  A manifold without positive impulse is counted separately, including all
  such substeps in the straight trials. Keep the original profile as control.
* Solver candidates, not production configuration: 6 substeps per 60 Hz tick,
  8 extra / 1 internal PGS iteration on main and 12 / 4 on branch. Chromium
  host diagnostic p95 ranges 16.4–25.4 ms including probes but excluding
  rendering. No mobile performance claim. Android **NOT RUN**, A2 and Forge
  **HOLD**. Re-test both routes in one uninterrupted physical world before
  considering the experiment complete.

## Single apparatus alternating routes (rolling-04)

Run the same host command with a fresh private output directory and the
additional argument `sequence`. Pair `m2-b3-rolling.json` with
`m2-b3-private-traces-v6.json` in the recount command. The earlier independent
worlds and sharp B2 control remain archived, not overwritten. See
`checks/m2/b3-rolling-04{,-recount}.json`.

* Six moving bodies and **one 280 kg sprung rig** with the experimental 6 mm
  tread/flange edge radius, one physics world, no respawn or reset. Four real
  throws (branch, main, branch, main), each locked after 83 ticks, maximum
  stationary drift 0.828 mm. 2,665 occupied requests refused. At rest the
  independent interlock negative suite still runs before driving. In separate
  moving fault fixtures the actual nose or locking pin is removed; from
  0.34985 m/s both stop after 7 ticks in 19.113 mm, with 189.944 mm margin.
* 3,793 driving ticks, eight completed legs including reverse, target error at
  rest <11.36 mm on every leg. Each wheel had a positive reaction in every
  host tick and no off-steel wheel impulse. Each ±120 mm heart observation
  window passed the per-wheel full-tick contact/load check. This is **not**
  uninterrupted contact: on the negative-Z rear carrier the first branch
  return lost two 1/360 s substeps in ticks 227/228; the next branch return
  lost two in tick 291. Manifold-without-load substeps are distinct; all
  counts retained. Intermittent contact remains **HOLD**.
* Instrumented Chromium p95 14.3–15.9 ms before rendering, peak 198.7 ms.
  This is an isolated drawbar-force test, not a gameplay travel grant,
  a structural rating or a performance clearance. Android **NOT RUN**;
  A2, gameplay and Forge admission **HOLD**.

## Deliberate restricted-speed counterexample (rolling-05)

Use mode `shunt`; see `checks/m2/b3-rolling-05{,-recount}.json`, traces v7.
The experiment limits both routes to a target of 1.2 m/s and leaves all prior
support criteria and the higher speed control unmodified. The largest recorded
ground speed was 1.2029 m/s. The older solver and 720 N·s/m damping are unchanged.
Only 0.5 N·s or larger flange/body contacts are candidates for the eight listed
per-leg peaks (raw Rapier values, not calibrated load cells).

A no-render diagnostic suggested no blank substeps, but the **actual Chromium
game** contradicted it. On the first branch departure the front positive-Z
wheel lost eight 1/360 s contacts over ticks 285–286, including one whole tick
without a positive tread reaction. The same wheel's minimum signed contact
distance to the first branch guard was −2.262 mm. This is outside the narrow
nose window. Investigate the guard entry and the approach yaw; do not use the
lower target alone to clear the HOLD. All 8 legs still reached their stop,
5,081 driving ticks, 3,846 occupied denials, no off-steel wheel impulse and
14 safety negatives. P95 16.8–24.7 ms before rendering. **HOLD** for actual
traffic and physics, no Android run or Forge admission.

## Same speed, changed passive damping only (rolling-06)

Command mode `critical`, trace v8, original revision 4 COL. See
`checks/m2/b3-rolling-06{,-recount}.json`. The earlier 720 N·s/m controls are
not replaced. For this specific 12 kg hub and 58 kg sprung quarter the
relative vertical oscillator has a reduced mass of 9.942857 kg. At the
unchanged 24,000 N/m spring rate this gives a comparison damper
2√(k μ) = 976.99247 N·s/m. Not a claim of critical damping for the whole
chassis. `node tests/m2-b3-heave.test.mjs` checks four relative-mode inputs
and nine invalid cases, not physical transit.

* Tested at the previous 1.5 m/s branch and 2.5/2.0 m/s straight targets on
  one assembly without changing the transition or accepting a wider gap.
  **8/8** legs stopped; distance error <11.39 mm. **0** missing tread contact
  manifolds in 91,032 wheel-substeps compared with 4 for rolling-04. No
  whole tick without upward impulse on any wheel. No off-steel impulse on
  measured turnout treads. All 2,663 occupied requests rejected; 14 stationary
  refusals and both low-speed emergency stops re-tested.
* **Not continuous measured load:** 158 of those wheel-substeps lacked
  positive vertical impulse despite a manifold. Raw vertical solver sums
  differ from the gravity + momentum balance by −5.68% to +0.87%;
  do not calibrate load from this count. Minimum signed flange/guard probe
  −0.696 mm. P95 28.0–57.9 ms on a busy cloud CPU before rendering. Do not
  claim mobile performance or infer structural safety. The low-speed fault
  at the blunt branch guide remains a separate, unwaived gate.
* The older 20 mm edge-radius trial was rejected in headless diagnostics:
  it did not eliminate blank substeps on repeated branch use. That profile
  was **NOT RUN** in Chromium and was not adopted. No hidden steel, bearing
  masks, route steering or teleportation. **HOLD** until guard transitions,
  impulse diagnostics and the live movement interface are validated.

## Revision 5 guard entry — retained failure, not an acceptance

Run the original Python builder with a private, new target and append
`--guard-leads`. It preserves the 0.600 m check rail and extends both ends
by 0.240 m using a quadratic run-in. Its 0.024 m outward relief comes from
the B2 side play, .500 − .454 − .022. The actual GLB with the single guard
is still private. `checks/m2/b3-guard-geometry.json` records 22 matched faces,
0.098 m working and 0.122 m lead openings and four rejected vertex/section
corruptions. Corner fits are not assertions of swept dynamic clearance.

Run the host command with mode `guard-shunt` on the new left-col.glb.
The four new hardware-loss negatives (either end of the guide, wing,
closure) require an actual removed solid, broken hardware identity, lost
lock and emergency rejection. The original deck and approach sleepers
are now also measured as non-steel contacts. The real game reached the
stationary throw suite but failed at **zero-based lap 3** before a rolling
run. The standalone non-rendered stroke diagnostic did not reproduce it.
Do not use that diagnostic as a pass, change the tolerances or replace
one physical gate with another. See `checks/m2/b3-guard-preflight-07.json`.

### Fourth-stroke contact witness

Repeat the identical Chromium stationary suite with the paired manifold
collector enabled. In two new runs the fourth movement was refused at
tick 60 (rod travel ≈35%). The largest nonzero opposing impulse was
2.85793 N·s between diverging blade span 10 and tie 04, almost horizontal
(normal −1, 0, 0.00057), with only 0.057 mm reported penetration. The
opposing linkage contacts measured approximately 0.203 N·s each. See
`checks/m2/b3-guard-stall-09.json`. No turnout drive legs followed that
failure, and a stalled rod is not an authorization. Next: check the swept
blade joint against the top corner of the loaded seat, not just its two
end poses. Keep the solid ties and the same mechanical fault thresholds.

### Revision 6 — seat shoulders and real speed refusal (rolling-10)

Run the private adapter with `--slide-seats`, then the game as above with
`slide-shunt`. The geometric audit projects all 56 actual blade underside
corners across the whole shaft travel, including interior extrema, against
the two top edges of three bearing chairs. A 96 mm bearing face on a 160 mm
foot lies between the two nearest swept bands (37.82 and 56.44 mm from
centre). Real top height 120 mm and support at all three locations remain.
The minimum measured shoulder clearance is 8.44 mm; the previous square
edge is rejected, as are four more chair corruptions and four guide corruptions.

* In the real-game isolated world, 18/18 stationary rejections and six
  successive throws at 83/84 ticks worked on one assembly. Both low-speed
  insert/pin losses still stopped the test vehicle in seven ticks.
* Low-speed shunt **HOLD**. At tick 167, substep 1, x=5.41565 m, measured
  rod speed 0.01517 m/s exceeded 0.012, though the insert still read seated.
  Thrust was removed; the 280 kg body stopped at x=5.65018 m. 223 host
  ticks, no top contact missing, four unloaded wheel-substeps, no whole
  unloaded tick. That is not a successful pass. Other runs NOT RUN.
* The game runs a second witness on the unpowered stationary car after all
  drives, comparing force events, contact manifolds and momentum change.
  Raw event and manifold sums agree within 0.00003 N·s, but exceed required
  support by 8.33% at 4+8 solver iterations and 6.25% at 4+12. The local
  0.17.3 WASM embeds rapier3d 0.26.1. Its [one-body update](https://github.com/dimforge/rapier/blob/v0.26.1/src/dynamics/solver/contact_constraint/one_body_constraint.rs#L279)
  accumulates the previous impulse before warm starting; the
  [reported sum](https://github.com/dimforge/rapier/blob/v0.26.1/src/dynamics/solver/contact_constraint/one_body_constraint_element.rs#L134)
  includes the final impulse. This is consistent with one extra iteration of
  reported load at *static equilibrium*. It is not a correction for moving
  contacts. Do not scale readings or qualify load from either API alone.
  Receipts: `checks/m2/b3-slide-geometry.json`, `b3-rolling-10.json`,
  `b3-rolling-10-recount.json`. Next: measure rod mass from the steel stock,
  retaining all position, speed and impact thresholds.

### Measured prismatic stock (rolling-11, low-speed shunt)

Same private revision 6 GLB, `steel-shunt` in the host command.
`node tests/m2-b3-stock.test.mjs` exercises overlap, face adjacency,
disconnection and invalid sections (three positive and five negative).
The previous ad hoc 8 kg connecting-rod mass cannot represent these 16
solid steel sections. Their total box volume × candidate steel density
would give 53.355 kg, overcounting weld intersections. Exact occupied
volume × 7850 kg/m³ yields **51.549538 kg** (independent Python corner
integration and JS sweep). Actual solver slider mass **51.549541 kg**.
The slide is prismatic: this is not a rotational mass tensor or a
manufacturer calibration. Car and suspension unchanged from rolling-10.
No added actuator, route force or looser threshold.

* The real Chromium fixture repeated 18 stationary negative cases, two
  measured test stops (19.113 mm in 7 ticks from ≈0.350 m/s), six alternating
  changes, the 100 N pin comparison (0.095 mm pinned, 1.834 mm withdrawn)
  and a continuous loaded branch/main/branch/main cycle with both directions
  at 1.2 m/s. All eight rail legs completed, measured stops within 11.345 mm,
  3,846 occupied throws refused. One physical assembly; no respawn.
* Independent trace recount: 5,081 rolling ticks, 121,944 wheel-substeps,
  zero missing upward-facing manifolds, zero entire zero-load ticks, zero
  off-steel tread impulse ticks. All eight centre-window checks held.
  **52 unloaded wheel-substeps**, however. Minimum signed flange distance:
  guide −0.324 mm (the earlier blunt-guide comparison was −2.262 mm),
  track head −0.615 mm, tie +7.270 mm. Peak measured axle lateral offset
  25.711 mm; peak chassis rise 0.446 mm. Per-leg raw vertical residual
  −4.49% to +2.58%. Bench P95 before render 14–28 ms; not a device result.
* **HOLD**. This isolated test is a drawbar test, not A-issued live movement.
  Review zero-reaction gaps separately, including under higher target speeds.
  See `checks/m2/b3-rolling-11.json` and `b3-rolling-11-recount.json`.

### Higher-speed contact metrology (rolling-12, retained HOLD)

Mode `steel-critical`, otherwise the same private build as rolling-11.
Straight targets +2.5/−2.0 m/s and branch ±1.5 m/s. Critical damping is
for the **relative vertical** quarter model only. For every zero-upward-
impulse substep, query the closest actual steel directly (Rapier solid
pair distance after the step, upward normal ≥0.9, within 2 mm of head
height). This independent measurement is not a support grant. The receipt
records actual flange, tread, steel role, signed gap and vertical speed;
the verifier matches all probes to the private trace and missing contacts.

* Eight legs finished on one rig, 3,793 rolling ticks and 2,663 refused
  occupied throws. All eight centre-of-insert checks held; no complete
  zero-load tick. But 167 wheel-substeps had no upward reaction and a
  positive measured tread gap (1.16 μm–2.418 mm). Three consecutive
  substeps **did** lose the manifold. Retain that failure even though
  each complete leg arrived and no full 60 Hz frame read zero.
* Repeat branch return, rear −Z wheel, tick 227 substep 2: 17.21 N·s
  **raw** flange indication at the sharp end of closure_branch:9,
  x=8.53425 m, normal Y=0.580. At 227/4–228/0 the tread left the
  incoming wing, with the worst gap over wing_branch_in at 227/5.
  This is before the centre of the movable tip. No claim of uninterrupted
  rolling, even at a correctly seated turnout.
* Smallest flange distance to guide −0.459 mm, railhead −0.806 mm,
  tie +7.095 mm. Largest axle offset 24.289 mm, body rise 0.646 mm;
  maximum stop error 11.364 mm. P95 21–25.7 ms before rendering.
  No live permission, device run or new admission. See rolling-12 and its
  separate arithmetic recount. Next: address physical flange/rail junction
  behaviour without deleting a solid, widening tolerances or steering the car.

### Disconnected hardware and nominal shunt follow-up (rolling-13)

A handle being present is not evidence of a physical component. At
construction, record each collision and solver group and active contact type
from the actual collider. Re-read the handle, enabled flag, sensor flag and
these filters on each safety scan. A mismatch makes the assembly unavailable;
the next mechanical tick latches MISSING_SOLID. Real injected failures keep the
body and collider handles, but turn off a guard's collision filter, the pin's
solver filter, a blade's active contact types, change the nose to a sensor, or
disable a seat. This does not check every possible post-construction mutation.

* 23/23 fault runs declined movement and handshake. Six pin-locked throws and
  both in-motion removal stops passed; 7 ticks to stop, 19.113 mm travelled,
  at least 189.943 mm clear. No consumer of a signed-A movement grant.
* One real eight-leg 1.2 m/s cycle under the stronger hardware scan. Recount:
  5,081 ticks, 121,944 wheel-substeps; 3,846 occupied throw denials. No
  missing manifold, unloaded complete tick or off-rail tread impulse, but
  52 zero-upward-reaction substeps as before. Direct poststep witness:
  50 positive gaps, worst +0.564 mm at switch_blade_str_side:2, two signed
  overlaps down to −0.133 mm. No such zero is counted as positive support.
  Per-trial P95 before render 17.6–26 ms. Exact report and recount:
  checks/m2/b3-rolling-13*.json.
* Experimental HOLD. A lateral tread/rail contact witness at the old
  higher target remains necessary. Neither Android, riding, Forge promotion
  nor production integration was run by this experiment.

### Signed-A permission boundary (not a physical replay)

With the pinned A ZIP and existing signed-return inputs in the usual
M01P_A_ZIP, M01M_BASE_DIR, M01M_A_RETURN_PATCH and M01M_A_RETURN_CONFIG
environment variables, run `node tests/m2-b3-signed-boundary.test.mjs`.
The staging helper checks the original archive and each Git blob; only the
test and the numeric denial receipt are published.

One synthetic commissioning packet from the exact unchanged flat fixture
received a nonzero reply. **Not** exercised on the vehicle. Thirteen mutated
probes were refused, each with zero speed and grant, 3.2 m/s² brake and
a latched refusal on the next normal packet. Cases include an actual detent
value for the diverging route (even fully thrown), incomplete seating, loss
of wheel support, stale proof, reverse gear, extended outbound or return
limits, moved endpoint/station, a bend, an added switch and a second edge.
A green M2 lock can never be substituted for A's signed operating envelope.
No re-use of the command output, controller changes, permission broadening,
traffic, physical replay or release. See checks/m2/b3-signed-boundary.json.

### Independent all-rail interval test and failed alternatives (rolling-14)

New `node tests/m2-b3-shape-bound.test.mjs` includes 11 analytic, orientation,
negative and unsupported-input cases. `steel-critical` reuses the rolling-12
higher targets plus rolling-13 hardware scan. The private trace is **byte
identical** to rolling-12 (17945839490c938a122efafab7b40ec7d9323486ca53a4b3c88b021309db3a20),
so no second copy is required. Keep its original receipt separately.

On each no-load observation, independently project the *actual* tread
cylinder axis and its rounded surface onto world Y. Compare the exact
lowest tread point to the highest point of **any** of the 78 steel
colliders using box support functions or transformed vertices. This uses
neither manifold normals, nearby-pair distances, route position, nor
broadphase candidate selection. A positive lower bound proves separation;
a non-positive bound is inconclusive, never support. The audit counts
bounds above 1 µm to distinguish them from printed precision. It does
not affect control or allow any unload.

* Chromium host: same eight legs, all 23 fault rejections, no grant. Of
  167 unloaded wheel-substeps, 145 definitely put the *entire tread*
  above all steel, 22 inconclusive by this independent bound. Only 1/8
  legs sustained every loaded wheel-substep. The three absent manifolds at
  227/4, 227/5, 228/0 have lower bounds 2.234, 2.301, 1.899 mm. The
  independent 3D closest-pair query of 2.418 mm is consistent with the
  second lower bound. This is not just a contact-cache dropout. Per-trial
  P95 37.3–42 ms including these sensors/probes, before rendering, on a
  shared software host. No Android timing claim.
* See `checks/m2/b3-rolling-14*.json`. The old field fullContactAndLoad
  remains the legacy whole-tick summary. everyWheelSubstepLoaded and
  the detailed recount are stricter. Never admit against the former.

Separate Vite SSR screening (actual Physics and Rapier, **not game**).
`checks/m2/b3-seam-hypotheses.json` names exact private script/log archive
SHA-256s and counts. In a matching checkout supply the private V6 COL as
described in the archive and run `node --input-type=module < NAME.mjs`.
These are discarded hypotheses, not alternate actuators. An initial shaft
mass split failed the exact floating-point 280 kg assertion and never ran.
Changing prediction distance, flange fillet, unsprung mass,
lateral compliance, or fixed branch hull topology did not clear all gaps.
Doubling substeps retained 235 unloaded samples. A short-beam passive yaw
experiment lost no manifold but still had 69 unloaded samples and −2.047 mm
head penetration. Its wider, physically connected successor stopped on the
fifth leg with moving nose feedback beyond the 0.012 limit. It did not pass.
No steering, mass change or solver relaxation from these trials is installed.
Next: latch the dyno brake when a tread actually loses its manifold, without
altering the missing support or granting A movement. **HOLD**.

### Actual loss-triggered drawbar cut-out (rolling-15)

New mode `steel-watch` uses the same high-speed test. For the recount,
supply the private rolling-12 (or identical rolling-14) trace as the
third CLI parameter, after this run's report and trace. No manual fault
injection, artificial gap, steering, pose write or extra force is used.
At the first missing upward tread manifold the external bench resets its
own persistent force/torque, latches the loss, and uses the existing brake
law from the next 60 Hz control tick. It does not clear mechanical occupancy.
This is protection on the test drawbar, **not** production control.

* Chromium and the real host physics completed 5 legs. Sixth leg HOLD;
  legs 7 and 8 NOT RUN. The first 2,669 ticks are identical to the prior unarmed
  trace. Same loss on rear −Z at 227/4, still physically locked in branch,
  no upward wheel reaction, 2.234 mm vertical lower bound. All six observed
  runs used the same vehicle and geometry.
* Loss at 1.472 m/s. Emergency braking at tick 228, 2.78 ms of simulation
  after detection. At tick 274, below 0.001 m/s after 0.786 s; held for
  12 ticks, signed route travel 0.34154 m. The car remained in the protected
  zone; a fresh throw was denied. 1,924 total occupancy refusals during
  rolling. No auto rearm. Per-trial diagnostic P95 25.3–33.8 ms.
* The 3 absent manifolds and 103 unreacted wheel-substeps remain in the
  trace. Real contact not fixed, A movement and devices **not** cleared.
  New SSR fault injection separately found the legacy solid-integrity scan
  did not track fixed run-out/approach pieces or detect displaced fixed
  heads. Keep these withheld until fixed and re-run. See rolling-15 receipts.

### Reject displaced heads and disconnected approach solids (rolling-16)

A valid body or collider handle does not prove a usable rail. An isolated
Vite SSR run with the real host Physics and Rapier found **six unsafe local
M2 permits** at rest in `c07545d`. No command was forwarded to traction.
See `checks/m2/b3-fixed-faults.json` and reproduce from repository root
with `node tests/m2-b3-solid-injection.mjs /path/to/host-v6/left-col.glb`.
The comparison uses hypothetical matching input at tick 14, not live M01-A.
Use this probe only in a disposable checkout of the pre-fix snapshot to
repeat the negative baseline. This is distinct from browser acceptance.

* Observe the fixed approach, run-out, branch sleepers and aprons by
  independent Rapier handle as well as internal COL spans, not a requested
  route. Check actual enabled/solver/collision settings, kind, static
  position, rotation and fixed box half-extents against construction
  state. Pose tolerance 1e-6, not a licence to shrink the wheel profile.
  Signature is **not** a full mesh digest or a decorative fit check.
* Turning the branch rail into a sensor, disabling the main exit,
  disconnecting entry solver groups or a branch support, dropping
  closure_branch:9 by 6 mm and rotating wing_branch_in:0 now all invalidate
  lock, identify the role, latch MISSING_SOLID and demand emergency braking.
  The extra browser mutation shrinks the right approach half-height by
  4 mm. No mechanical request or grant can stand in for these readbacks.
* Chromium/real host preflight: **30/30** fault rejections. The two physical
  pre-entry stops, removable-pin proof and six alternating strokes remained
  active. The 2,728-tick guarded traversal trace exactly matches rolling-15
  (SHA-256 `2d1754da32656ecafc34f27934eda845d53889ad43fa8f449f984f1cd0015de8`).
  Keep one private trace. Run the same steel-watch and three-input recount
  commands as rolling-15; private filenames retain the mode suffix v15.
  Per-trial diagnostic P95 20.6–29.3 ms, no rendering or device budget claim.
  Six legs attempted, five completed, three missing manifolds and 103
  unloaded wheel-substeps. The hardware negative fix did not cure the
  rear-wheel kick. Last two legs, player, Android **NOT RUN**. No Forge,
  branch movement or mechanical admission. **HOLD**.
* Additional private SSR-only screen: 3 mm shoulder chamfer, no display
  collision pairing, 155 unloaded wheel-substeps, nearest steel gap up to
  1.949 mm on unloaded probes. Rejected, not installed; diagnostic archive
  SHA-256 `80857307cdd0585e694a39650d2b32a7170e2a56501b1af8755ca9522f57932a`.

### Shape and local mounting: real readback (rolling-17)

A second fault family kept handle, role, collision flags and shape type
unchanged. An SSR probe at `5561a0b` observed **five** local M2 permits
after damage that a fixed-transform check cannot detect. These were
laboratory inputs and were never sent to a traction consumer. Reproduce
with `node tests/m2-b3-solid-injection.mjs PRIVATE_COL.glb --mount`.
The original six-case probe still runs without the flag. See
`checks/m2/b3-mount-faults.json`.

* Capture raw Rapier local hull vertices or box half-extents at verified
  construction. Inspect fixed parts in world space; compare the moving
  pieces in their actual parent-body frames (position tolerance 3 µm,
  quaternion components ±1e-6 with sign equivalence). Compare immutable
  convex vertex coordinates exactly. Only Cuboid and ConvexPolyhedron
  are accepted in this fixture. No cross-tick cached sensor readings.
* Mutations: lower the signed rail span heights to 60% of original for the
  closure, wing and blade parts in three separate copies. On fresh copies,
  displace one blade collider −16 mm locally and rotate another 0.24 rad
  about local Y. Relative transforms are read on the next solver update.
  The detector now identifies the affected role and refuses all five
  after the same 14-tick handshake. It does not inhibit ordinary full-throw
  rotations. Same-vertex alternate mesh topology was **not** tested.
* Chromium real host: **35/35** rejections, six full strokes, same pin
  proof and the 2,728-tick guarded raw trace is byte-identical to rolling-15
  and rolling-16. The three missing manifolds and 103 unloaded wheel-substeps
  are unchanged. P95 33.2–59.0 ms per diagnostic tick on shared software
  rendering host; cost increased in this run, no attribution or mobile
  budget clearance. The new raw readbacks are lab instrumentation only.
* Two SSR-only scarf cuts on the fixed closure-to-wing joint were also
  **rejected**. Moving the two common seam corners ±30 mm along their
  respective side edges (cross-section path shift below 0.14 mm) left
  two blank substeps on reverse passage by the blade heel, not the same
  closure, in the first screen. The opposite cut lost mechanical readback
  during leg 2 (carriage 0.01474 m/s versus 0.012 m/s limit); 3 missing
  substeps to that stop. Evidence archive SHA-256
  `372018b70346d68a079758e11ca328715bdbfa3dc985d78ebe06e2adf165665d`.
  Neither cut is installed. Do not infer one local scarf resolves the
  broad interaction of flange, wheel and rail. Through motion stays **HOLD**.

### Refuse a cached manifold without a loaded tread (rolling-18)

Use `node tests/m2-b3-host.mjs PRIVATE_COL.glb OUT steel-strict`
(the same v6 COL digest and same browser setup as rolling-17). Then
`node tests/m2-b3-recount.mjs OUT/m2-b3-rolling.json OUT/m2-b3-private-traces-v18.json PRIVATE_ROLLING_12.json`.
The legacy `steel-watch` mode remains a metrology comparator, not a
dispatch option. The new **strict** mode cuts the experimental drawbar on
the first absent upward tread manifold **or** the first wheel substep
without a positive upward reaction. No impulse normalization, new rail,
speed reduction, artificial steering, pose injection or gap correction.
This is conservative shutdown of the test machine, not physical acceptance.
The aggregate `fullContactAndLoad` is an old tick-coverage statistic only;
`everyWheelSubstepLoaded` and each zero-reaction witness must be examined.

* Chromium, real host Physics / Rapier: **35/35** physical and interlock
  refusals, six alternating full strokes. Same immutable v6 steel, same
  sprung 280 kg fixture. First 119 complete ticks and the first incident
  match the unarmed rolling-14 run. At 119/0, forward branch approach,
  front −Z wheel, car x=4.77901 m: the manifold still existed but measured
  tread reaction was **zero**. The entire rim was at least 0.36571 mm
  above all steel; closest measured head pair +0.49114 mm. The preceding
  flange contact at switch_blade_str_side:4 had a 10.027 N·s raw indication
  and wheel-centre vertical speed +0.260 m/s. This is NOT a calibrated load
  or proof that the insert itself was faulty. The first refusal is upstream
  of the frog. Retain the independent reverse heel and frog cases.
* Removed test thrust in the detecting substep. Emergency braking at 120
  (13.89 ms simulated latency), from 1.487 m/s to <0.001 m/s at tick 158
  (0.664 s), signed travel 0.36373 m. Held 12 ticks with the protected zone
  occupied, rejected all 135 occupied throw attempts during motion and
  refused another throw after stop. 170 observed ticks, two unloaded
  wheel-substeps, zero missing manifolds. No resumption, no complete
  traversal. Remaining seven legs **NOT RUN** in this strict mode. P95
  45.8 ms diagnostic tick on shared host, Android **NOT RUN**.
* Run `node tests/m2-b3-stop-audit.test.mjs` with the same three
  arguments as the recount. The original was accepted for arithmetic
  audit and **16/16** modified reports rejected by assertion, including a
  false release mark, premature stop and missing zero-reaction witness.
  This only challenges the checker; it is not a second physical run.
* The screenshot is a diagnostic elevated render group, not an installed
  railway. No apron collision spans the turnout [4.0,10.9] m; all approach
  and runout supports are excluded from wheel-bearing steel.
  Private raw trace SHA-256
  `4d4c0923a3154c6c9f2a63f8f9515c110e3a55bdb2a47fab76ff7d9639d43a73`.
  Physical passage, players, live authority, Forge and release remain **HOLD**.
  Next experimental target is wheel/guide contact transfer at the actual
  blade entry, with A2 ownership reconciled before changing force law.


### Local gauge-face lead-in comparison (rejected, entry only)

The rolling-18 corner identified **front −Z**, upstream of the heel and
crossing. A local profile experiment used the exact private v6 COL, not a
second layout or an extra guide. It cuts the gauge face of
`switch_blade_str_side` in plan only, easing toward its original curved
gauge line. The far face, rail height, toe/heel, spindle, rod and pin are
preserved. The wheel, sprung 280 kg jig, 1.5 m/s drawbar program, solver
configuration, protection limits and A movement boundary are unchanged.
The altered steel and its actual collision come from the same GLB, never
from separate visual and hidden support geometry.

    python3 -B tests/m2_b3_leadin.py PRIVATE_V6_COL PRIVATE_LEAD_COL
    python3 -B tests/m2_b3_leadin_negative.py PRIVATE_V6_COL PRIVATE_LEAD_COL
    CHROMIUM=YOUR_CHROMIUM WS_NAV_TIMEOUT=180000 node tests/m2-b3-entry.mjs PRIVATE_V6_COL PRIVATE_LEAD_COL PRIVATE_ROLLING_18_RAW PRIVATE_RESULT_DIR
    node tests/m2-b3-entry-recount.mjs PRIVATE_RESULT_DIR/entry-report.json PRIVATE_RESULT_DIR/entry-traces.json

* Static, after float32 GLB round-trip: 3.766 mm clearance relief at the
  recorded contact, 5.155 mm maximum cut. Local width 26.768 → 23.002 mm;
  all remaining sections ≥66.7% of their previous width. Every changed
  cross-section remains inside its original solid in both switch states.
  The exact asset digest is `eb29ba0f7b916e3bff6cabe435e4b96bbb2cf0c333a0def35c3ec10fa09be34b`.
  Rebuilt byte-for-byte; five invalid geometry proofs rejected. Not a
  structural load rating or measured working clearance under dynamic load.
* Same Chromium session, actual game scene and isolated Rapier worlds:
  unchanged fixture reproduced the old front-wheel 119/0 trigger within
  **1.43 μm**, 108 identical initial ticks but not an exact full replay.
  Under the candidate, no flange impulse and a positive tread reaction
  were observed at 118/5, but the **same** front wheel triggered at
  122/5, 95.7 mm later at the next blade span. Both runs had upward
  manifolds throughout; zero-reaction counts [rear−, rear+, front−,
  front+] were **[0,0,2,0] → [0,0,1,0]**. See the independent recount.
* First-event steel comparison: old whole-rim separation at least
  0.352 mm; candidate closest upward contact +0.011 mm but no positive
  whole-rim lower bound, so global separation is **not** established
  for that trigger. Raw pre-cut flange peak 9.881 → 9.158 N·s;
  wheel-centre vertical speed at those peaks +0.256 → +0.136 m/s.
  These are comparisons, not calibrated force or load. One trial per
  geometry cannot establish robust improvement or provide dispatch authority.
* Both started the same brake on the next control tick, stopped at
  x=5.142/5.219 m and refused a throw while still in the protected zone.
  Each occupied run blocked 138/148 in-motion throw requests. With
  the cart and all rims still short of the heel, these trials ended
  without reaching the bounded entry target (x=5.28 m). No limit was
  relaxed to keep rolling; no A2 force, additional damping or cart pose write.
  The retained report is checks/m2/b3-entry-v1.json, raw trace SHA-256
  `999b173f7ed2aad8b712437d41476f2209e52ddf519399cd0a4a2f959a341b0c`,
  image only of the same diagnostic, not formal art.
  Other routes, repeat strokes under load, player riding, Forge, Android and
  release **NOT RUN** for this hypothesis. Candidate **HOLD**, not installed.
  A subsequent approach needs evidence for continuous load transfer across
  adjacent blade spans, not another isolated relief chosen by parameter sweep.
