# B24 private update — 2026-12-14

Private candidate only; no public APK or main-branch merge. Runtime source: `9f32f9c7f71ad661cac8a64403fdf3426cf46636`. Packaging recipe: `350bbed88e345f9b3f52c0f47c959439fb530d58`. [Exact extracted-appassets receipt](../checks/b24/unsigned-extracted-production.json).

- Six scoped updates: ambient petals/lights, flight plunge, neutral dive depth, Echo wet-route art, and the balcony / crystal waterfall source and runoff passes. No W11, experimental mine frames, new density layouts, or formal mountain changes.
- `art.windstars.realm.release`, versionName `0.4.0`, versionCode 24. B23 reference versionCode 23 SHA-256 `3454e0340c36c6f9a023ffdde2b25625e3aaa44f756eb457d1354e04eeced19a`.
- Signed APK: 13,532,592 bytes (+4,096 from B23); SHA-256 `7450f311861139f418a50fd06a62f0dab7ad19bb8cda4a19b3cb13f4c8e68658`. Single signer; v2 and v3 verified; SDK 35, zipalign -c -P 16 4 PASS. Certificate SHA-256 matches B23: `1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393`.
- Signed archive entries are byte-identical to exact tested unsigned archive `ae928c47fece7491908898ccb964c3c6401aeb35611ad30478243758cdb416c1`. Actual browser boot from extracted Android assets and synthetic B23 cold storage replay PASS (see receipt), not the Android package-manager/device test. Android update/install, device memory/performance, and real player saves: NOT RUN.
- Recovery: retain B23 and export the save before upgrading. Do not uninstall to work around a failed update. Android downgrade is not claimed to work; use the existing backup and decide recovery separately. B20/B21 remain withdrawn. Next unused production versionCode is at least 25.
