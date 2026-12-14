# M01-M isolated 280 kg straight roundtrip: limited PASS

This one-factor calibration retains the same signed A v3, G07 mechanical readback, four-wheel cart, straight profile and 60 Hz physics. Only a passive transverse force is added while at least two treads report actual contact, over the entire run and outside a station too. Law Fz = clamp(−m·vz/1s, ±50 N); no pose/velocity edits, no stop-specific threshold or synthetic contact. The prior zero-damping physical HOLD remains immutable. This test is an engineering-model calibration, not independent validation of suspension, friction under slip, full loads, or real world rail engineering.

| Metric | Unchanged baseline HOLD | Supported transverse treatment |
|---|---:|---:|
| Outbound center s | 7.46844864 m | 7.46844864 m |
| Signed direction transition and first reverse | t329 / t330 | t329 / t330 |
| Actual transition travel / grant | 0 / 0 | 0 / 0 |
| Return center s | 2.58469391 m | 2.58469391 m |
| Final true COM speed | .00174455 m/s, t799 | .00008863 m/s, t543 |
| Consecutive supported home rest samples / controller | 0 / returning | 12 / returned |

No authorized-displacement overrun or hard-end violation, no resetting velocity. Peak nominal transverse actuation .056972 N, sampled work dissipated .00003948 J, never positive power. Blocked physical hinge again produces ACTUATOR_TIMEOUT t346 at outer station with no reverse permission/power. An unloaded ungated moving impulse comparison exercised the law up to 49.9854 N, sampled dissipated work 1.5662 J. No-tread-support comparison had exactly zero lateral force/work, even after same impulse. Unloaded check is not authority certification. See [receipt](../checks/m01m/calibrated-supported-lateral-roundtrip.json); raw SHA-256 62c82974e4d93cf77beed903a8c00c4a309f040d642add5f479d7988c520490f. Replay original staging in [HOLD report](M01M_SIGNED_PHYSICAL_RETURN_HOLD.md), setting `M01M_LATERAL=supported-1s-50N` and running `node tests/m01m-calibrated-lateral-bench.mjs <fresh-dir>`. Only this measured 280kg known-flat isolated host passed. Not claimed: customer route, Android, new physical brake/power lever, turnout, slope, installation, safety under actual wheel torque and derailment.
