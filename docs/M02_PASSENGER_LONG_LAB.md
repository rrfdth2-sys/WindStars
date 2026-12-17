# West-central low-grade passenger long lab (private native candidate)
No new infrastructure is added to the independently verified 90.329 m lab. This 160.697 m corridor is independently sited in the existing L0 world and conventional passenger vehicle mode. Both berth decks are 12 m and tangent/level. Maximum grade 1.979%; minimum radius 105.13 m, zero cant. Keep all current outlets sealed. This candidate does not connect to the world network.
 
Reproduce using the exact previously approved field districts.json SHA-256 `6644c4fca4abf56598e3be3bc54091fb0999768163c0af5066cb312a33710204`:
 
```
node tools/m02-passenger-alternate-survey.mjs /private/districts.json > /tmp/passenger-long-survey.json
node tools/m02-passenger-long-native.mjs /private/districts.json /tmp/passenger-long-survey.json
```
 
Use `--emit` on the second command to regenerate the exact tracked geometry/receipt. Five separate sectors were tested. The coarse shape grid retained 2,920 separate corridors after preliminary protection checks, then 625 detailed grid/grade/profile alternatives were measured. The initially promising 175.63 m is HOLD: exact 0.22 m dense protection scan encountered an outer-body protection conflict at s120.34 m. The test chooses the 160 m nominal approach with one old-road band. Do not treat the rejected variant or the fine-grid screening results as built length.
 
The successful approach raises the entire independent deck without touching the original terrain or water. The old road has a 6.90 m protected span without new pier or excavation in the route; minimum verified clearance 4.374 m over 105 cross-section readings. Native Rapier checks 86 founded supports and two fixed physical station decks, then the existing fixed-step game speed/brake controller takes an 8.36 m passenger vehicle to both berths, no teleports. We retain obstacle stop, wrong gauge, unverified sweep, missing pier and unbraked reversal negatives. The native fixture does not admit any external models and does not represent Web play, true Android, public access, station footpaths, rider/boarding, or connection to the separate island line.
