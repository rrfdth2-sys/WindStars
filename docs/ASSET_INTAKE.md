# WindStars asset intake queue
2026-12-12. Candidate assets only; no game integration or release of the game itself.
The following archives are locally inspected and SHA-256 recorded. Do not treat them as uploaded until the corresponding GitHub release attachment is verified.
- Stylized Nature MegaKit[Standard].zip — 298f6732b872e4cf7b30e6e7abf9641c7f6dc6b326df37ac089533ed7e3d58c9 — Quaternius, CC0, original source: https://quaternius.itch.io/stylized-nature-megakit ; author mirror: https://opengameart.org/content/stylized-nature-megakit ; 68 models. Eligible for verified remote ingestion.
- WindStars_Quaternius_Nature_CC0_glTF.zip — e471872c817bb65187d7a7e6e4e6bdd5eb14b0d964e5e2e8504de04ec00613ec — derived local glTF subset, includes license and index. Original file upload pending; can reconstruct a functionally equivalent subset from the verified original.
- WindStars_F01_Gameplay.zip — c3c1561bcc14d117f4308aa8502dd8aa5774cf0df205fc167bc9dc171eaaf4a0 — 18-file independent TypeScript dialogue/quest/reward candidate; exact archive upload pending.
Existing WindStars_AI_Resources.zip was listed on this branch previously; don't duplicate it. No G02 file is present in the active local environment.
## Automation
Proposed intake workflow on handoff/ai-resources: a push changing assets/intake.json or the workflow triggers a bounded download from a reviewed HTTPS source. Require exact SHA-256, CC0 declaration, ZIP validation and safe name; never execute archive contents. Publish as a draft-free prerelease with a unique content-derived tag; do not overwrite other releases. Network, permissions and Actions runner execution must be verified separately. No secrets required beyond repository GITHUB_TOKEN. Non-CC0 / login-gated / locally generated assets require a separate authorized upload path.

## Verified execution / 2026-12-12
- Workflow is committed and triggered. First run 48986757290 downloaded 104088529 bytes and verified the exact original SHA-256 and ZIP integrity. Release publishing failed with HTTP 403 Resource not accessible by integration despite the log reporting Contents: write. Do not claim the original is a Release attachment yet.
- Local reproduction of the glTF archive from the verified original produced the exact expected SHA-256 e471872c817bb65187d7a7e6e4e6bdd5eb14b0d964e5e2e8504de04ec00613ec. Script: tools/assets/rebuild_nature.py. Cloud compression output must match before publishing.
- Workflow commit 49405bfc8b3054b8538d237361ae85f1626a9113 saves source and rebuilt output as private Actions artifacts with 30-day requested retention before attempting Releases. Run 48987267441 is queued; artifact creation has not been verified as of this note. See https://github.com/rrfdth2-sys/WindStars/actions/runs/48987267441.
- F01 Gameplay is local-only; the connected GitHub tool cannot stream its local ZIP bytes directly. No upload success claimed. The existing WindStars_AI_Resources.zip was read back from the branch; avoid duplication.
- Current design focus: landscape and free exploration first, minimal optional NPC/dialogue and story; use reusable assets, no large RPG systems.
