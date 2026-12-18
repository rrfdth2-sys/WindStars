# M02 underground Forge candidate
This isolated geometry candidate reuses the game-grade rail compiler, rail bodies and mine-cart dynamics. It does not replace an existing route, grant public track authority, change default builds, or publish an APK.

| Reproducible construction stage | Rail mounted (m) | Added (m) |
| --- | ---: | ---: |
| Blue Lantern East & East Ridge | 148.831907 | 148.831907 |
| Range South & North | 340.481138 | 191.649231 |
| North Bend East & West | 551.725495 | 211.244357 |
| West Trunk South & North | 758.741947 | 207.016452 |

The four stage totals are successive versions, not additive. The prior spiral and this corridor remain separated by their original physical caps; no main-network opening, station, or closed loop is implied. Build arguments, route registration, official saves, release keys, and private QA assets are not included or altered by this patch.

Native reproduction (with compatible project dependencies installed):
```sh
npx tsc --noEmit
node tests/m02-forge-underground-east-native.local.mjs
node tests/m02-forge-underground-range-native.local.mjs
node tests/m02-forge-underground-bend-native.local.mjs
node tests/m02-forge-underground-west-native.local.mjs
```

The later tests traverse their new section and a limited overlap of the previous section in both directions, stopping at both ends. They check physical car sweeps, steel contact, footing and modeled local hydrology. A pass does not mean that a human has ridden in Web or Android or that the default game contains the corridor.
