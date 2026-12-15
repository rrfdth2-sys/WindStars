# M02-06: additive Creekwind South Field through service

Scope: private, opt-in production Web candidate only. No Android execution, signing, installer, B25 change or official world admission.

## Registered source

- Immutable first-world runtime and its region revision 2: feature/m02-open-world-ride at 4c0353758b948edb98e2626a6760630800d4077d; verified terrain templates retained at ce33c84f036fc69bf8366ffa5ffcc386025e37b7.
- Accepted geography: feature/m02-world-extension-geography at cf5af9edcf81dfd565a5e5f65f90e652dbdb3f71. New geometry SHA-256 38688031419c1266e03eb84ab7a70798e562a23efe082bebdae180f27cfdde1e; fitted support/apron 71a327b36555d3aeaa1c454c524d175e66b63a0b9398a961216e738c8d71f1b2. These are the corrected versions that clear the fields; the longer provisional survey is not part of this candidate.
- Read-only cartography adaptation: feature/m02-rail-region-registration at ce5bea83624dc190c7a5b2101e61a684585a87e3. Registry and compositor allow a signed route overlay, but neither of them drives the cart.
- Retains original two named berths and transport IDs. Shared endpoints are exactly [305, 20.42, 121.15] m, zero centerline gap, tangent dot product 1, same gauge. Original 72.336036 m +19.044898 m; real length 91.380934 m. Berths as continuous chainage: 东草甸站 3.600 m, 溪风村西南站 68.736036 m, 南田站 87.780934 m. New endpoint is not connected to a further railway.
- Supporting new-side geometry preserves old geometry/earthwork bytes, adds three measured strips with 404 consistently oriented triangles, respects the farm reserve (minimum 0.233427 m), old apron (0.165257 m) and surveyed loaded terrain clearance (0.338507 m). These are survey bounds, not substitute browser/Rapier proof.

## Ownership and operation

The native game owns walking, collisions, the camera and v2 saves. The single established rail arc-length controller owns the cart's motion; Rapier handles visible-solid obstruction sweeps and verifies the loaded seam's supporting formation. A region/fingerprint match and positive support are required before either direction crosses it. There is no additional rigidbody motion owner, handoff teleport or second physics engine. The non-user-facing unavailable/stale-link exercises are L1 and the first-line archive stays unchanged.

Walk to the same actual side deck, tap 上车, hold 前进 or 后退. 选择站点 offers 自动驾驶 or 手动停靠. Automatic 去南田 can pass the original intermediate stop; manual reservation does not initiate motion and only constrains the requested berth during a compatible held input. Opposed input cancels the reservation, preserving physical braking and the 1.25 m/s reverse limit. In motion, retargeting first brakes and resolves the new direction from actual rest. Unloading requires genuine stopped berth support, and the new supported pedestrian approach ties into the existing village loop path, not an extra load scene. This scope is a reversible branchless service, not a new turntable or six-region deployment.

Save data use a dedicated preview namespace with the existing v2 schema; the active carriage/authority is **not** persisted. On cold boot the player restores the supported ordinary position and the vehicle returns to its initial position. Existing original preview session and ordinary persisted slots are not used as output targets.

## Reproduction

From the isolated branch with locked project dependencies and a previously verified field-habitat snapshot, set FIELD_SNAPSHOT to that directory. This is the same verified snapshot as the first-line and civil-template gates:

    node_modules/.bin/tsc --noEmit
    node tests/m02-through-service.mjs /tmp/m02-through-service-L1.json
    WS_M02_THROUGH=1 node tools/m02-world-preview.mjs "$FIELD_SNAPSHOT" .studio-build/m02-through-new-web
    WS_M02_THROUGH=1 CHROMIUM_BIN="<existing Chromium>" node tests/m02-world-ride.mjs \
      .studio-build/m02-through-new-web "$FIELD_SNAPSHOT/districts.json" .studio-build/m02-through-touch

Use a new artifact directory. The builder checks the terrain hash, private authored source inventory, old pinned recipe and new exact fixture; test polling uses real touch, the actual appassets production origin, real WebGL/Rapier, and read-only metrics. Chromium software rendering here does not establish mobile performance. The static/L1 result, live Web receipt and exact builder manifest are recorded separately under checks/m02.
