# M01 QA10: call an empty turntable before boarding

The isolated preview keeps its QA9 rail paths, banks, lift, and four ports. This fix does not alter the official map, B25 or any save. Use the existing private Android preview signer; native install/performance are separate from the browser evidence.

## Reproduce and verify

In QA9, travel to 归谷站, choose 绕回出发站, return along the new crossover, choose 再次出发 and set 观景高台 as the destination. The empty table is still lined up with the west return outlet. The reported cart stopped at about 39.04 m and stayed there without a calling control. The same directed route/controller reproduced an indefinite pause near 39.24 m. In the release candidate, the vehicle holds outside the turntable. The same empty call operation is available as 召唤转盘 in manual driving; an automatic trip requests alignment and continues only when its actual inbound port is locked and open.

The call requires a fully stationary vehicle, facing its real ingress, with the whole chassis clear of the deck, no occupant, and a real swept check on the whole accessible approach up to the safety limit. During empty rotation the real gates are closed, traction is disabled, and the car remains located on its current track rather than following the turning bed. A rotating or occupied deck, real obstruction, wrong phase or already aligned port does not start a new rotation. This uses the existing physical turntable module, not a coordinate reset or a stronger propulsion command. The original on-deck 左转 and 右转 remain separate, valid options.

Build with `android/build-m01-rail-qa10.sh`. Reproduce the exact QA9 package with `M01_RAIL_REENTRY_MODE=baseline` and run both `auto` and `manual` on the SHA-checked QA10 package using `tests/m01-rail-qa10-reentry-touch.mjs`. Tests consume the package's actual AppAssets and exercise timed touch/real rendered state. Run the directed reversible fixture and the matching-visible-box/Rapier obstruction fixture independently. No Android or official package claims arise from these tests.
