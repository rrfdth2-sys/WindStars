# R8 actual full-world Web query attribution — capture scope PASS, fluency HOLD
Both exact 95-file composite builds, all R7 flags same; fixed low quality/adaptive OFF, 265×146, 3 real CDP touch captures per variant, no user save. OFF 3e00084e96fa39d0911764690ebaf0293aeed071b7e97110b28f013bd7078d0f, ON 72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d.
|Metric|OFF|ON|
|---|---:|---:|
|Native guard step windows|330|402|
|Spatial query envelopes|172865|139829|
|Queries per step (aggregate)|523.8333333333334|347.8333333333333|
|Reduction per step|—|176 exactly on aggregate (33.6%)|
|All frames / active camera frames|17 / 3|25 / 7|
|All rAF P50/P95 ms|1616.5 / 5283.3|949.9 / 1916.6|
|All simulation P50/P95 ms|333.6 / 569.5|238.7 / 353.2|
|All Rapier P50/P95 ms|210.7 / 386.8|178.4 / 261.5|
These are actual query counters, not an equivalent-duration frame rate claim, guard windows include control/tail, and camera sample gate fails (<10 each). No claim of smoothness or Android/Windows hardware. Six synthetic old keys equal, zero page errors/missing resources, both caps active and all 52,211 retained. Exact R8 yard call/board/seat/reload regression launched. No production map/geometry/interlock changes, no new rail/APK.
