# M01-M measured progressive service calibration (isolated PASS)

Compare against [fixed fully seated service](M01M_PHYSICAL_SERVICE_AND_POWER.md) on the same P rails and 280kg chassis, actual power and gear sensors, same G07/A pins, same lateral support model, 60Hz, same manual input trigger at t155 and 1.350002m/s. Not an automatic or production brake. Only change: ordinary braking rises with measured Rapier physical brake shaft travel (2% deadband; intermediate demand below 85% of full net service), not the requested angle. Traction is removed at the request, then full service hold predicate requires three confirmations of actual endpoint contact/angle/rate. Emergency and A safety brake independently bypass the manual axis. No pose/velocity writes or larger motion authority.

| Same-speed manual test | Prior end-seat-only | Measured progressive |
|---|---:|---:|
| First added service braking after request | 1.683 s | .083 s |
| Added deceleration above rolling coast exceeds .2 m/s² | 1.683 s | .283 s |
| Request to measured true rest | 1.883 s | 1.250 s |
| Distance from request to true rest | 1.5913 m | .9951 m |
| Physically confirmed full-hold endpoint | t256 | t256 |

Progressive chassis actually settles at t230, before the true seat, and remains without traction; full hold state remains at t256 with 27 subsequent/current consecutive measured rest samples. Travel reduced 37.5%; values are not claims for real terrain, pilot control UX, arbitrary loads, obstacles or slopes. On same physical jam, the emergency injection after actual contact again takes effect at t191 without any brake endpoint confirmation; A revokes authority, no power follows stop, measured rest s3.97214. Not a physical obstruction detection claim. Brake energy is handled through the existing force input; wheel-pad thermals/contact physics, actual turnout, installation and Android NOT RUN. No formal rail or APK work.

Replay the same [fixture inputs](M01M_CALIBRATED_SUPPORTED_RETURN.md) with `M01M_LATERAL=supported-1s-50N node tests/m01m-progressive-service-bench.mjs <fresh-dir>`. [Machine receipt](../checks/m01m/physical-progressive-service.json). Raw test JSON SHA-256 8f10d385053bff2cd05db1f53ccb37e1140839f4951e1df57633a5d21d6f1ab4.
