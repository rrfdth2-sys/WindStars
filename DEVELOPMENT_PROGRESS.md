# 开发进度

## 2026-12-12 13:00 UTC · feat(world): anchor the original map to stable regions, layers and IDs

基于 `4d4fefc`，分支 `feature/v03-world-core`。

- S1.1 完成。基座、核心 0.3.0，协议 1。src/world/base.ts 固定 7 个地标、30 枚星光和 6 座浮岛，src/world/core.ts 负责空间定位及分块。保留原米制边界与 Rapier 单一循环，详见 docs/WORLD.md。
- 基线 4d4fefc 全量桌面 41 项、触控模拟 7 项通过，记录在 verification/v03/baseline-results.txt。草原截图重现原件 SHA-256 c014c56beaaf639619084aed93b220aa4a5c9658b1645b4d5460ca7d578c09d2。
- 本阶段 npm run test:unit 5 项、npm run build、FAST=1 npm test 和 FAST=1 MOBILE=1 npm test 41+7 项通过。真机未测，存档仍沿用 v1。下一步接入备份、迁移和安全落点，随后做内容包校验。

## 2026-12-12 UTC · S0 接管与 V0.2 基线

- 从 `develop` 的 `f5043d1` 建立 `feature/v03-world-core`。接管时用 GitHub compare、`git ls-remote` 与 `git log --all --stat` 复核，`feature/import-v03-workspace`、`develop`、`main` 及四个专项分支同点。前八次提交仅含 7 份文档及配置，未发现可恢复的工程提交。保持其他分支不变，走 PR 集成。
- 已读 AGENTS、总指令、路线、进度、两份 START_HERE、原 README、TESTS 和 verification。外包 WindStars_V03_Codex_Handoff.zip 的 SHA-256 为 `b3f205756ff7b800fdb31b112ab0b1aedb4374a9b1f2bcedd73ccc697e0f52f7`。外包总指令与规格已嵌入 docs/V03_MASTER_TASK.md，保留仓库版本。
- 恢复用户提供的 WindStars-0.2-Review.zip，SHA-256 为 `7cbb9c36e0acb7daaf1824b4338ac61ffb9248ced34af02f4ede2b0b96684392`。保留地图、技能、物理、模型及生成器、许可、Android 壳、锁文件。合并 README 和忽略规则，测试截图改写至 shots 或 SHOTS_DIR，保护原 v02-shots/meadow.png。verification 根目录原日志仅作历史参考。可用 `node tools/handoff/inspect.mjs <目录>` 只读核对原包或解压目录。
- 基线为 0.2.0，Three 0.180.0、Rapier 0.17.3、Vite 6.4.6、TypeScript 5.9.3。原存档 wind-stars-v1 含 open、found 两个编号数组。物理、角色和渲染沿用游戏循环。
- 尚缺 `wind-stars-modules.zip`（动作、物理、风场、更新候选模块）及 `TA_WindAndStars_Module.zip`（技术美术候选模块）。待到件后隔离复验，不能以会话记录代替测试。无需未授权角色资产或用户密钥。
- 验证环境为 Linux、Node 24.22.3、Chromium 156、Playwright 1.66、SwiftShader，无 /dev/dri。npm ci、npm run build、node tools/audit.mjs、sha256sum -c verification/models.sha256、node --test tools/handoff/inspect.test.mjs 均通过。Three 与 Rapier 存在体积警告。npm run smoke 实测 12 帧，WebGL 上下文正常，控制台无错误，短样本帧间隔 581.41 ms。安卓及真机性能未测试。
- 恢复入口为 `git status -sb && git log -5 --oneline`，随后运行 `npm ci && npm run build`。S1 先将 src/land.ts 的 7 个地标与 src/main.ts 的 30 枚星光映射到永久 ID，再迁移存档、验证独立更新包。每次提交按标题在 Git 历史定位，后续条目补记上一提交短哈希。
