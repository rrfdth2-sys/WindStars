# R6 fixed-resolution repeated capture (cloud Chromium only)
Controlled OFF/ON: 6 captures each, exact 95-file manifests, low quality, adaptive disabled, 265×146 and scale 0.3499999940395355 throughout both modes. Real trusted CDP touch movements; synthetic save, no user data. Capture scope PASS; overall performance HOLD. No Android or Windows hardware claim.
| Metric (ms except draws) | OFF | ON |
|---|---:|---:|
| All frames | 47 | 45 |
| Camera active frames | 12 | 12 |
| All rAF P50/P95 | 1150 / 1816.6 | 1083.3 / 2049.9 |
| Camera rAF P50/P95 | 1066.6 / 1500 | 950.1 / 2166.6 |
| Camera simulation P50/P95 | 250.1 / 493.2 | 270.7 / 324.6 |
| Camera Rapier P50/P95 | 146.9 / 288.8 | 159.6 / 199.1 |
| Camera draws P50 | 3194 | 1912 |
| All draws P50 | 3238 | 2005 |
Both modes: six synthetic legacy keys identical; zero page errors or failed requests; 52,211 Forge colliders retained, two active safety caps. Camera median draws reduced 40.1%, but P95 rAF worsened 44.4%; no smoothness claim. Independent boot/camera orientation and software renderer variance remain; no additional identical retry. No track, formal map, APK, main/develop or freeze changes.
