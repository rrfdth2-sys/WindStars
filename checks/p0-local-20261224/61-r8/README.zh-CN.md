# R8-61 · 完整世界桌面候选

这是 [R8-57.1](https://github.com/rrfdth2-sys/WindStars/tree/c7732ae0147cc84b1a3a935c0deabf012fc68991/checks/r8-unified-20261226) 的独立私有 Web 增量。默认开启 `VITE_WS_PRIVATE_P0_FORGE_58=1` 与 `VITE_WS_PRIVATE_P0_TERRAIN59=1`。未引入 59 预热、60 或额外地图。画质与地图范围不变，保留 shader 原始报错。构建和启动自检通过，正式发布 HOLD。

## 输入及复验

- [58.1 四文件补丁](https://github.com/rrfdth2-sys/WindStars/blob/50eec4443fdb20dc5e750f44ab891354a488a820/checks/p0-local-20261224/58-r8/player58.1.patch)直接作用于 57.1。8,757 字节，不能叠在 58 或 regions-only 上。
- [59 主补丁生成器](https://github.com/rrfdth2-sys/WindStars/tree/a696c13482f9069cfb4bbad714652dc2635f2aa7/checks/p0-local-20261224/59-r8-terrain)与同目录的两份 TS 配套。直接使用其 19,306 字节主补丁，或按下例从同一提交生成。两份补丁均在[新配方](recipe.json)锁定长度与完整 SHA-256。
- [源校验](source.json)沿用原算法。输入 845 项，修改 5 项，增加 2 项，另 840 项仅读取。单独回退两份补丁、两个顺序合流、回到原源树后重放均一致。新源摘要 `7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21`，见[逐文件摘要](source.manifest.json)。
- [生产回执](web-coach.json)沿用原 29 项开关并加上述两项，单独绑定原角色。只运行原 `tools/m02-unified-web.mjs`，保留工具、世界来源、入口、V2 和 49 焦点检查。TypeScript、30 项 V2 检查和 6 项读前拒绝均通过。
- [Web 清单](web.manifest.json)实际 98 项，28,047,213 字节，摘要 `8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e`。相较 57.1 增加一个独立可达的 p0-terrain59 分块。77 项名称与字节均相同，包括全部 70 项固定资源。除入口 HTML 和脚本外逐字节一致，见[文件变化](web-delta.json)。
- [私有 ZIP](package-proof.json)共 121 项，17,788,888 字节，摘要 `8f8d080a34fe7556e3e644f89116e278ea5cd2f1bff10ceb8e8235e875a9e1f9`。只含 98 项生产 Web、17 项原运行组件和 6 个入口与元数据文件。ZIP 完整性、逐项比对和启动器 `--verify` 通过。工作区验包复用已逐字节核对的 Web，用硬链接避免重复大文件。

Linux 私有重建需预先准备原 57.1 的检查目录 CHECKS57、已验 WORK57（包括 coach、web-coach 和原回执）、REC、上面两个固定提交的补丁及工具。WORK 是与 WORK57 同盘的全新独立兄弟目录，目录内未改文件与旧源共用只读输入，不可直接编辑。使用 Node 24.24.0、Git、Python 3，依赖版本由配方锁定。所有输出均取新地址。

```sh
set -eu
umask 077
node "$CHECKS59/overlay.mjs" "$WORK57/coach" > "$PATCH59"
node compose.mjs "$CHECKS57" "$WORK57" "$CHECKS58/player58.1.patch" "$PATCH59" "$WORK"
node build.mjs "$CHECKS57" "$WORK57" "$WORK" "$REC"
python3 package.py "$CHECKS57" "$WORK" "$NEW_STAGE" "$NEW_ZIP"
```

请完整解压到新目录。Windows 需 Node.js 22 或 24 及本机 Edge 或 Chrome。先用 `node play.mjs --verify` 核验，双击 `Start-WindStars.cmd` 以高画质开始，保留终端。专属资料目录为 `%LOCALAPPDATA%\WindStars\R8-61\Profile`，与 57.1 分开。旧包和旧回执保持不动，回退关闭候选再打开原包即可。未上传游戏、私有素材、种子或个人存档。

原 G、B25、正式地图和 5.8 m NO-GO 双挡架保留，封闭 Forge 不授予通行，新轨 0 m。客车开门授权未解决，全量保护保留。首次转镜仍可能卡顿。未签发或测试 Android，未验证真机帧率。
