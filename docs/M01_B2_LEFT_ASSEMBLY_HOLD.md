# B2 left turnout | live assembly compatibility HOLD

The two separately validated closed-state GLBs are not physically co-installable. The independent check decodes both candidate collision GLBs and compares their exact geometry/role membership:
`python tools/m01-transit-b2/check_left_assembly_compat.py <private-B2> checks/m01-transit-b2/straight4-collision-replacement.py.part`.

- Exact shared mesh pieces: two common approach rails, sleepers 00 and 01. Existing full ballast and check guard meshes differ. A shared plinth and remaining sleepers must be deliberately partitioned and confirmed bearing under the new arrangement, not marked shared because their labels match.
- At 151 sections × six inner flange samples, retaining opposite stationary steel intrudes into **77/906** MAIN and **72/906** DIVERGE flange locations. In each case the actual opposite wing entry and frog nose cause it. A change at the toe alone cannot realize either safe state, and a toggle of both whole GLBs is not a mechanical definition.
- At the end of the 1.12 m tongue region, diverge deflection is 78.272 mm and tangent changes 8.021°. The divergent chord is 1.119086 m. The heel/tangent and distal pose cannot both be reproduced by simply rotating the straight blade about its common heel. These are geometry deltas, not actuator stroke/calibration.

## Mechanical acceptance contract for a future isolated piece
1. Separate immutable plinth/common approach, moving paired tongue and throw linkage, indexed movable frog plus visibly retained wings, rail contact guards and true collision roles. Verify the linkage simultaneously reaches both measured local poses without overlap with inactive steel. If a fixed-wing/crossing alternative is chosen, reprofile it and require both flange paths at their actual mesh surfaces and both axle contact patches.
2. Add visible hard-stop solids and measured pins/latches at each endpoint. Prove contact using the same real collision mesh and solver, and derive actual clearances from wheel flange/tread and pose; no fictitious endpoint switch or interpolation-only trim. Positive locked endpoints need uninterrupted wheel support and empty predicted flange paths; wrong endpoint, obstructed tongue, missing frog link, if either limit/lock is unknown, or contradictory contact must fail closed. During link travel the train cannot receive a route reservation.
3. Derive safe motion in isolated rig, then demonstrate dynamic travel both states both directions, including measured stop reconstruction and hazards. Existing native MAIN stand-in trial does not qualify this shared assembly.
    
No runtime plugin or controller was attached. Measured negative cases only, no physical hard stops placed. Right side, A2, live mechanism, Android, and production remain unapproved.
