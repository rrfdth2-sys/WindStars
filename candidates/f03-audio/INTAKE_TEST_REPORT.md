# Independent intake test evidence
2026-12-12. Original ZIP SHA256 9c2b2e162efca9d198c519d31cd7df55cfad08c274f02fa8f18f603b73a31ab3; CRC OK.
Commands run on extracted original source:
- npm test: strict TS 5.8.3 build succeeded; Node v22.16.0 TAP tests=38, pass=38, fail=0.
- npm run test:browser: build succeeded; real Chromium via CDP: 10/10 passed.
  AudioContext resume, missing asset, 1000-frame loop deduplication, gain changes, polyphony cap, onended cleanup, pause, restart, idempotent dispose, shared context preserved.
- Git blob comparison: 12 original files (7 TS, 2 tests, 2 configs, empty asset manifest) matched.
Not run: actual sound content/decode quality, gesture restriction on real device, TS5.9.3, game integration, mobile WebView, performance. No sound assets included. Historical author logs retained in original upload, not this candidate directory.
