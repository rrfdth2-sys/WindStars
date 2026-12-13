# WindStars · 单一恢复入口

> **跨会话恢复（2026-12-13）：** 先读 [PROJECT_STATUS.md](PROJECT_STATUS.md) 顶部「最新跨会话交接」。S6-B 最新核对 `3ef2388668846111c0e00629db7652bfa9cb35ce`，E10-B M6 `46178db35b4f505d021cde3bd9904b468315a661`，S5-A 设计交付 `52dd350a06e0c8bbf38215474c9655033882e0f9`，R01 B12 已签名 `aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7`。新增用户决策：六元素（风、水、火、冰、草木、岩）及首个雪山 DLC，Claude/Gemini 分工与交付规范见总账。仍先完成现有基础设施，核实实际分支及未提交任务，不重复开发。下方旧恢复点仅供追溯。

> **2026-12-13 23:13 最新恢复入口：** 先读 [PROJECT_STATUS.md 顶部“最新恢复点”](PROJECT_STATUS.md#最新恢复点--2026-12-13--s6-b-全域地下矿脉优先于下方历史记录)。S6-B 实际远端 feature/s6b-underground-world@0190a62f3e92804193e194098134fa7245bb3c84；原233冲突已修复，932/932 格心、37,096探针与首批西线3019合法+965负例有PASS日志。全域未完成，未默认启用。先核对最新远端、Dot 与本地工作树，继承既有工坊和保护截面；下一小批建议按 docs/S6B_PRODUCTION_PLAN.md 干层 A，禁止重做既有样板、不擅自合并或改玩家存档。实测证据与限制见总账。R01 正式包签名及 E10 素材准入仍独立处理。
核对日期：2026-12-12（北京时间）。本分支是候选资源与项目管理交接，不是正式游戏基线。
## 2026-12-13 用户最新优先级（覆盖旧任务顺序）
NPC、对话、日程、任务等扩展内容后置；已有候选保留，不删除、不重复开发。地图与自由探索优先，尽早交付本地可运行游戏基座，后续用内容更新包逐步完善。保留当前有效玩法、存档、物理及单一运行时。
当前核实的开发分支 feature/exploration-route@88113ee6dcf01e62fb6ae946e20bddb6e5924077，详见该分支 checks/s2.md：七站连续路线从出生点用实际按键通过，不用warp；F02发现和摄影辅助已接入，无新NPC；C01翼骨、G01三阶光照和边光、F03混音脚步已选择性接入；阶段测试41桌面/7触摸/19数学/5宿主物理、内容包升级回滚、构建及安卓版本码4测试APK签名记录PASS。该报告来自Codex，管理AI未独立复跑。尚无可下载APK附件经核实，安卓实机NOT RUN。最终提交未全量复跑历史套件。
本轮优先：保留已验证七站路线→精修主要观景区与地形、建筑、植被、道路、水域、镜头；补可达性和必要多层碰撞→可离线安装的Android测试包、构建产物、SHA256及安装/升级说明→实际导入、回滚、存档保持验收。新增NPC及全面性能优化不阻塞首版；不盲目扩大地图或强行用素材。
内容更新与核心更新必须区分：现有协议1 .wind.json 支持已注册 timber-inn、sky-terrace 等声明式内容，不允许注入代码；新类型、外部模型资源能力、核心逻辑和原生壳仍须兼容核心升级。不要把所有后续版本承诺为仅内容包。Android现有壳无网络权限，先支持本地文件导入；可选签名在线目录须独立配置与授权，勿声称已部署自动推送。签名、包名、版本码和存档迁移应兼容，不提交密钥。
## 新窗口先做这三件事
1. 读取本页及 docs/PROJECT_STATUS.md，确认任务归属、阻塞、下一步；然后核对当前 git status -sb、git log -5 --oneline、远端分支和 PR。当前工作树及真实测试证据优先于历史摘要。
2. 只读取当前任务涉及的源码与资源，不把全部历史、压缩包、二进制或日志放进模型上下文。
3. 完成最小独立任务后更新 PROJECT_STATUS.md 对应行，并在实际开发分支记录提交、测试命令、结果与恢复位置。不能运行则 NOT RUN，不猜测其他 AI 本地状态。
## 一次获取
在当前开发仓库执行以下命令，仅 fetch，不切换工作树，不合并：
```sh
git fetch origin refs/heads/handoff/ai-resources:refs/remotes/origin/handoff/ai-resources
git show origin/handoff/ai-resources:docs/CODEX_START_HERE.md
git show origin/handoff/ai-resources:docs/PROJECT_STATUS.md
```
如有本地未提交改动，保留；实际开发仍在自己的分支。不要把 handoff 的 src 当成最新运行时。
## 可调用资源索引
| ID | 位置 | 状态 |
|---|---|---|
| F01_QA / G01_NPR / TA_Reference / C01_Animation | handoff 根目录 WindStars_AI_Resources.zip | 已确认存在，1,941,306 bytes；使用前校验 ZIP 哈希、阅读内部 README_CODEX.md/MANIFEST.json；候选适配未验收 |
| F02 | candidates/f02-exploration/ | 原始17文件哈希匹配；本轮独立37/37 PASS；主工程/真机 NOT RUN |
| Nature | GitHub Release asset-quaternius-nature-gltf-e471872c817b | 43,347,603 bytes；CC0 候选，优先使用精简版 |
| Village | GitHub Release asset-quaternius-medieval-village-gltf-e60dea67c10f | 55,889,551 bytes；176模型、375个原始文件内容校验PASS；CC0候选 |
| F03 | candidates/f03-audio/ | 38/38 Node + 10/10 Chromium PASS；无正式音频资产；宿主集成NOT RUN |
| F01 Gameplay / G02 | 未确认已入库 | 不擅自重造；核对已有交付及当前工作树 |
## 统一恢复与资源调用
**docs/CODEX_RESUME.md** 是本轮最终恢复指令；机器可读资源表 assets/CODEX_RESOURCE_INDEX.json；按需获取工具 tools/assets/codex_resources.py。只读调用，不自动合并或更改工作树。
## 按需取文件
```sh
stage=$(mktemp -d)
git show origin/handoff/ai-resources:WindStars_AI_Resources.zip > "$stage/WindStars_AI_Resources.zip"
printf '%s  %s\n' af0f875356ebc1eacd8f0a37c9d17db9793e7e4880249b8ae5a257adeaacf0f8 "$stage/WindStars_AI_Resources.zip" | sha256sum -c -
# 先检查压缩包清单，再仅解压所需模块至临时目录
unzip -l "$stage/WindStars_AI_Resources.zip"
# F02：仅在需要时取候选目录
git archive origin/handoff/ai-resources candidates/f02-exploration | tar -x -C "$stage"
```
自然 glTF 直接下载（仅需要自然场景时）：
https://github.com/rrfdth2-sys/WindStars/releases/download/asset-quaternius-nature-gltf-e471872c817b/WindStars_Quaternius_Nature_CC0_glTF.zip
SHA-256: e471872c817bb65187d7a7e6e4e6bdd5eb14b0d964e5e2e8504de04ec00613ec
村庄 glTF 直接下载（需要建筑时）：
https://github.com/rrfdth2-sys/WindStars/releases/download/asset-quaternius-medieval-village-gltf-e60dea67c10f/WindStars_Quaternius_Medieval_Village_CC0_glTF.zip
SHA-256: 1ba882b4db12cad92d6f56fa8e56378b89b02a3f69631ffefe5370b21dde1f60
两个精简包合计99,237,154 bytes（约99.24 MB），不要重复下载原始包。
不同时下载原始104MB包。下载后复验摘要与授权。上述命令示例面向 Linux/Codex，未在本轮运行，不声称集成成功。
## 资料分层
- PROJECT_STATUS.md：当前唯一跨 AI 进度摘要、任务占用与恢复指针；各工作分支 DEVELOPMENT_PROGRESS.md、实际代码、PR 和测试日志是底层证据。
- AI_RESOURCES_HANDOFF.md：历史来源、详细哈希、资源审核与入库记录。
- AGENTS.md / docs/V03_MASTER_TASK.md / docs/ROADMAP.md / docs/ACCEPTANCE.md：技术约束与原阶段目标；若旧复杂 RPG 规划与用户最新定位冲突，以观景探索为核心的最新决策为准。
- docs/PARALLEL_DEVELOPMENT.md：旧并行任务约束；任务状态以 PROJECT_STATUS.md 最新核实条目为准。

## 美术资产准入规则（用户决定，2026-12-12）
- 风格一致性优先于素材利用率。素材库是候选参考库，不是必须导入的清单。仅使用与 WindStars 原创日式二次元幻想观景风格一致的资源；不合适的保持未使用，不为消化素材强行修改场景、世界观或玩法。
- 逐项筛选轮廓、比例、色彩、材质、细节密度、光照适配与移动端成本。原样合适则复用；仅在小幅材质/配色调整即可统一风格且成本合理时适配；否则弃用或仅作参考。特别注意低多边形中世纪建筑不必然符合日式幻想美术。
- Gemini 提供实际选用清单、场景预览及未选原因；Codex 只集成审核通过的子集与必要依赖。无明确风格匹配证据不计为已选用。未采用素材可留在 Releases，不进入运行时资源或游戏包；不得因入库而批量加载。

## F03 音效接入
读取 candidates/f03-audio/README.md。共享 AudioContext，避免与旧环境/脚步重复；保留原正常音效直至风格合适且授权明确的素材和适配均通过验收。仅取该目录，不加载整个候选包。

## A03 候选音效资料
见 docs/AUDIO_ASSET_REVIEW.md 与 assets/audio_candidates.json。未经试听批准不得作为正式素材；审查 artifact 不等于资源 Release。

BGM 另由用户按需提供原创候选；先核实商用及再分发范围、试听，再决定入库；避免新增重复音乐引擎。

BGM-01/02/03 已收到并本地轻量化；用户确认付费订阅生成并授权项目上传。三首合包 WindStars_BGM01_03_Candidates.zip，SHA256 9a5e49eb6ab1f59a990b391f08688a78d8cce5b2c4ed39053f379c541e0ab4e4，5785686 bytes。暂未发布音频本体；待人工一次上传或有合法二进制传输通道后复验Release。勿猜测下载地址，勿重复生成；游戏听感验收后才集成。

## C02 已有集成版本
用户要求接手 Claude；原始候选已保留，新修订已接入独立游戏分支 feature/c02-traversal-integration。先读 docs/CODEX_RESUME.md（集成提交、CI 与选择性调用命令）。不要重复开发或把原 C02 候选再导入。原离线性能任务延期。

CI 49000162429 全部成功：19/19 数学/边界，完整构建，5项真实宿主物理检查，驿站门楼梯回归及内容包/存档流程通过。未执行完整 test.mjs 操控回归、Android真机及手感验收；C01动画映射、F02/F03、G01美术仍待选择性接入。旧脚本上升气流路线保留，水体仅适配现有地形，不是通用地下水域。
