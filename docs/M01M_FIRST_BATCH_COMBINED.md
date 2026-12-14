# M01-M first-batch combined physical laboratory: PASS

This is one continuous run of the exact 280 kg cart in the existing uninterrupted straight P/Rapier fixture, with the accepted supported lateral calibration, A signed v3 and G07. It measures the actual three independently motorized shafts (power, brake, gear) from rigid bodies and their endpoint sensors in the same fixed-step simulation that moves the cart. No rendering pose is fed back into physics. Two layered input conditions remain independent: live actuator readings, and a real current signed A grant. Our lab input script requests one intermediate progressive-brake pause and release then the existing v3 return; it is not a game scheduler or proof of a user input UI.

| Fixed tick | Actual ordinary run |
|---:|---|
| 101 | Signed + power begins only after real confirmed power and brake-release positions. |
| 155 / 160 | Manual service request immediately disables traction. Measured angular travel begins progressive service at t160. |
| 230–257 | Real rest at s4.155420; full brake seat t256, release request t257 only after physical rest and seat. |
| 358 | Existing signed + propulsion resumes only when actual power end and brake release are measured. |
| 634 | At s7.461996, measured gear has switched; A issues the zero-grant transition and actual displacement is 0. |
| 635 | Real signed reverse propulsion begins. |
| 848 | A reports returned; cart s2.583941, sampled full speed .000157 m/s, exactly 12 supported home rest samples. |

No hard-end crossing, no authorized step overshoot, and no reverse traction before the zero-grant handover. Ordinary manual service comes from measured progressive shaft travel/release; controller or emergency braking stays independent of the shaft. Negative same combined input with actual brake shaft blocker never confirms the manual endpoint or resumes forward power, receives deliberately injected supervisory obstruction signal t191 while blocked, brakes independently and remains s3.972136 with confirmed full-speed rest. This test is not evidence of automatic obstacle detection. Screenshot is a genuine isolated game renderer frame of the proxy cart and all three shafts (green power, red brake, blue gear), not a polished terrain placement or production train art.

[Measured receipt](../checks/m01m/combined-three-shaft-roundtrip.json). Reproduce using [original pinned inputs](M01M_SIGNED_PHYSICAL_RETURN_HOLD.md) plus `M01M_LATERAL=supported-1s-50N`, with `node tests/m01m-combined-three-shaft-bench.mjs <fresh-dir>`. Raw JSON SHA-256 89e0fa63e468513254a76a3d9c7f302394f4e87f1c03b2892cc9eab44db63e41; frame SHA-256 e3a71b6391903f7df13e0e84ff95a4493ec02389b936b2fc366feab1dd571e44. Older distinct calibrated full turn, passive HOLD, and progressive brake receipts remain immutable. No claim for actual switch/turnout, grade, shuttle lift, wheel torque/pads, terrain, passengers, durable game safety, Android, or production. The production runtime, A2, B2, project map, saved game and mainline were not modified.
