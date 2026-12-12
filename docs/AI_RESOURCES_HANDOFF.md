# AI 专项资源入库入口 / Codex handoff
2026-12-12 · 候选交付，不是集成版本。
**状态：已确认 WindStars_AI_Resources.zip 入库，尚未复验内容。** 2026-12-12 接管核对 GitHub 目录：分支 handoff/ai-resources@f8731b11a2ae555cd48d04753365f9cf25c9675b 根目录存在该 ZIP，大小 1,941,306 bytes，与预期一致。尚未重新计算 SHA-256 或解包运行测试；使用前按下方预期摘要核验。

预期 ZIP: WindStars_AI_Resources.zip，1,941,306 bytes，SHA-256 `af0f875356ebc1eacd8f0a37c9d17db9793e7e4880249b8ae5a257adeaacf0f8`。51 个源文件/证据文件，另含 README_CODEX.md 与 MANIFEST.json。解压后按清单校验，不执行未知脚本。候选目录：
- F01_QA：免费 GPT 四个自动测试入口和公共辅助，基线 b3f920dd5286b533e8164195d06459fb7ce1522a，语法检查通过，真实运行 NOT RUN。优先复验，不重写。
- G01_NPR：Gemini 的 NPR、天空、水面、植被、天气候选代码、demo 源码、日志和截图；独立 Three.js 0.178，主工程 0.180，待集成验证。测试人物不作为正式资产。复杂人物/骨骼/光追保留给 Codex。预生成 demo.bundle.js 已排除，按需重建。
- TA_Reference：原技术美术配置、HLSL 与资源链接；按 Three.js 实际接口移植，第三方素材授权逐项核实。
- C01_Animation：角色运动/IK/弹簧骨骼/风场候选，报告称 15 项核心单元测试通过，真实适配未验证；不替换已有 WorldCore、存档及内容协议，不创建第二循环。

原始来源的 SHA-256：
- WindStars_F01_QA.zip: a23faa1de98ffd31bfd097924a0334328e746f3e0a77a62c97a019e6789212f8
- WindStars_G01_NPR_Delivery.zip: d3802bcb48dbc0a49fa571426aab42c8ec003c0b4d20828907e9d519ed384462
- TA_WindAndStars_Module.zip: ee0c27c0be21a778d2783faf3429dbc0416725aafc83836051179d8d3a6f57a9
- wind-stars-modules.zip: cbf0cab3e119a3fd09eda92c198c010d5e5c2909107188f51a33fd7924a7f1f8

接管：从当前 S1 工程工作树读取 AGENTS、验收报告、进度；先审查 PR #1/#2 与另一路世界核心重叠，按包内 README_CODEX.md 复验 F01，再逐项择优集成；不得一次覆盖 src，不修改 main/develop 或擅自合并。G02、F01 Gameplay 尚未收到，不能计为完成。公开仓库不收神里绫华 Blender、签名密钥或授权未明资产。基础文本敏感信息扫描未发现常见凭据，不代表完整审计。

## 2026-12-12 接管核对（项目管理）
- S1 候选基线：feature/worldcore-content@b3f920dd5286b533e8164195d06459fb7ce1522a，PR #2；依赖 S0 PR #1，两者均未合并。main/develop@f5043d1。
- 另一核心分支 feature/v03-world-core@672cc45eedeacd1368763af9e2dbbaad56614d40 与 S1 分支分叉（相对于 S1：ahead 2 / behind 8，共同祖先 f5043d1）。由 Codex 比较稳定区域 ID 与存档映射后择优集成；不并行重写核心，不自动合并。
- Releases 已确认存在 Quaternius 原始素材 Stylized-Nature-MegaKit-Standard.zip（104,088,529 bytes，含单独 PROVENANCE.json）：https://github.com/rrfdth2-sys/WindStars/releases/tag/asset-quaternius-nature-standard-298f6732b872
- glTF 候选包 WindStars_Quaternius_Nature_CC0_glTF.zip（43,347,603 bytes）：https://github.com/rrfdth2-sys/WindStars/releases/tag/asset-quaternius-nature-gltf-e471872c817b 。优先审核此包；禁止两包重复导入。授权、几何/纹理预算、实际加载及哈希复验 NOT RUN。
- F01 QA、G01 NPR、TA 与 C01 的既有候选资料按本页清单复验，不重造。F02/G02 的独立交付及活动工作树未由本轮 GitHub 证据确认，不标完成。
- 本轮只更新本交接文档；未修改源码、其他分支、锁文件或 PR 状态。GitHub 元数据与文档只读核对完成；所有构建、浏览器、真机及候选测试 NOT RUN。下一项独立任务建议为自然素材目录、授权及移动端预算静态验收；不执行场景集成。

## Asset batch 02 · Quaternius Medieval Village MegaKit Standard (2026-12-12)
- Source: https://quaternius.com/packs/medievalvillagemegakit.html ; original License_Standard.txt states CC0 1.0. Standard free subset only.
- Original archive: Medieval Village MegaKit[Standard].zip, 161003471 bytes, SHA-256 e60dea67c10f30dccccfbff92a7933f5ea5cfe99be0e2a0fa5118cceabeec5c4.
- Prepared candidate: WindStars_Quaternius_Medieval_Village_CC0_glTF.zip, 56138386 bytes, SHA-256 44cdb52166d5bc3050bc32be7e5406317cdbc1a3afd298dfcb2e96ba803c1334. **NOT UPLOADED to Release**: current connector lacks binary Release attachment upload and container DNS cannot reach GitHub. Proposed tag asset-quaternius-medieval-village-gltf-44cdb52166d5 (not created). Do not assume a download URL exists.
- Kept 176 glTF + 176 BIN + 22 PNG files, original license and preview, plus ASSET_INDEX.json; omitted redundant FBX/OBJ and non-glTF texture folder. ZIP CRC and all local glTF buffer/image URI existence checks PASS. Runtime/rendering/collision tests NOT RUN. Cross-pack exact dedup NOT RUN (first release archive bytes unavailable here).
- Categories: Roof 39, Prop 23, Overhang 20, Wall 20, Stairs/Stair 19, Floor 12, Corner 8, Door 8, WindowShutters 8, Window 6, HoleCover 5, Balcony 4, DoorFrame 4. Per-file mesh triangle counts min/median/max 4/125/6356 (not scene draw-call counts). 19 textures at 2048², 2 at 512², 1 at 1024²; theoretical uncompressed RGBA8 base levels total 310 MiB, excluding mipmaps. Avoid loading all at once; use shared texture cache, selected assets, mobile profiling and compatible KTX2 where appropriate.
- Gemini: choose modular walls/roof/floors/stairs/windows/props to design one original village house and coherent village composition. Codex: integrate only approved models; build Rapier collision descriptors separately, verify doors/stairs/floor heights, preserve WorldCore IDs. Do not import duplicate formats, expand map indiscriminately, or assume custom collisions from paid Source edition.

## Automated asset intake · 2026-12-12
- Commit 58bb01706089b397d69817dddb1a9545b7d45c84 extends the existing push-triggered .github/workflows/asset-ingest.yml with tools/assets/gltf_subset.py and updates assets/intake.json. Future batches use a reviewed direct official URL, CC0 license and known source SHA-256; glTF profile requires expected model count and output filename. No duplicate FBX/OBJ, no automatic engine integration. Restricted HTTPS redirects; archive safety, hash, license and dependency validation must pass before publication. Never overwrite existing releases.
- Local test using the original user ZIP: 176 models, 374 glTF/dependency files; ZIP CRC PASS; output 56,146,450 bytes; SHA-256 8b641f05856abe1048f5f6c1a0e38d501e316be498b9175d131fbf99e2ce91fe. Regenerated archive differs in packaging from the previous manually prepared ZIP. Actual cloud output SHA-256 is recorded in PROVENANCE.json.
- GitHub Actions run https://github.com/rrfdth2-sys/WindStars/actions/runs/48989492888 triggered and observed queued. Expected tag asset-quaternius-medieval-village-gltf-e60dea67c10f. Release not yet confirmed; source download and cloud publication pending. Rendering, collision, mobile and cross-pack dedup NOT RUN. No changes to main/develop or core code.

## F02 Exploration intake · 2026-12-12
- User-supplied WindStars_F02_Exploration.zip SHA256 0c13524a3bff087b5d7e2a9420de1da18d2166094ce0ebe25f67a70e1458329c. Candidate source, test, config, baseline and original test report (17 files) staged under candidates/f02-exploration; Git blob hashes all matched original archive. Concise replacement README documents integration. Original archive, original detailed README and historical raw logs not in this commit.
- Original ZIP CRC PASS; local rerun npm test Node 22.16.0 / TS 5.8.3: 37 PASS, 0 FAIL. Precise TS5.9.3, F01 re-run, host and mobile tests NOT RUN. F02 does not modify core or F01. Candidate only; Codex to review integration after baseline coordination.
- Village CC0 asset automatic run 48989492888 failed HTTP 403; mirror run 48989563505 failed SHA-256 mismatch. Both stopped before publish, no village Release confirmed. Never bypass source hash check; retain original prepared archive for manual import or verified official download. Nature kit Releases unchanged.

## Unified recovery entry · 2026-12-12
Read docs/CODEX_START_HERE.md first and docs/PROJECT_STATUS.md for the current cross-AI task ledger. Historical entries above are evidence, not the latest task status. Update the ledger after each verified milestone or interruption.

## A02 内容级校验改进（2026-12-12）
- 从已审核精简包计算375个文件（176 glTF、176 BIN、22 PNG、原始许可）的规范路径及逐文件SHA256清单摘要：1b94af469ba567ad9f819c704aca44e5bc9560997ee7ee790ba9b2e4b896b429。不发布未验证的预览图或重复格式。
- 本地测试：重新压缩及反转文件顺序 PASS；单个BIN字节变更被拒绝 PASS。原始ZIP SHA256仍保留，实际镜像ZIP SHA256写入PROVENANCE；仅完整375文件内容一致时可发布。云端实际匹配及发布待核实。
- 新公开镜像 NextGenRunGames 标明原版免费Standard及CC0；先验证内容，再尝试OpenGameArt旧镜像。无需账号/密钥。若不匹配则停止。未修改核心工程。

## A02 发布成功 · 2026-12-12
- Actions run 48992591129 全部成功。日志确认来源ZIP与用户原始文件SHA-256完全一致（e60dea67c10f30dccccfbff92a7933f5ea5cfe99be0e2a0fa5118cceabeec5c4），161003471 bytes；375原始文件、176模型的规范内容摘要再次匹配。Release附件实际SHA-256 1ba882b4db12cad92d6f56fa8e56378b89b02a3f69631ffefe5370b21dde1f60，55,889,551 bytes，另有PROVENANCE.json。下载：https://github.com/rrfdth2-sys/WindStars/releases/download/asset-quaternius-medieval-village-gltf-e60dea67c10f/WindStars_Quaternius_Medieval_Village_CC0_glTF.zip
- 仅保留已校验的glTF、BIN、PNG、许可与新生成索引；未保留预览及FBX/OBJ。先前失败记录为历史，不再使用旧下载方案。真实游戏集成/性能/跨包查重NOT RUN。
- G02、F01 Gameplay、F03先前文件名检索未返回可访问的Library结果，不能确认不存在或重新开发。实际源码交付仍待获取。核心分支未动。

## F03 音效候选入库 · 2026-12-12
- 原包 WindStars_F03_Audio.zip SHA256 9c2b2e162efca9d198c519d31cd7df55cfad08c274f02fa8f18f603b73a31ab3，CRC PASS。候选目录 candidates/f03-audio/；12个原始源码/测试/配置/空清单文件Git blob哈希全匹配，新增简明交接与本轮验证说明。原ZIP、原详细文档及历史日志不另行存入仓库。
- 本轮实际 npm test 38/38 PASS；npm run test:browser 10/10 PASS；Node22.16.0、TS5.8.3、真实headless Chromium。测试静音缓冲、关闭手势限制，不是正式音效/移动端验收。精确TS5.9.3、真实素材/听感、主工程及真机 NOT RUN。
- 原项目已有环境/脚步音；共享AudioContext与单一循环，保留现有正常功能至替代验收，不重复播放。无正式音频资产；后续风格、授权、文件体积与解码内存限制需审核。未修改核心代码。

## C02 原始候选（2026-12-13）
16文件原始blob匹配，原ZIP SHA256 9dfc9683a399eb6f0d47e74e20cddc4ccf1ea2937dd9e7c04ebc23ef3c193683；本地严格源码类型检查及14项数学复跑PASS；真实Rapier本地因DNS缺依赖NOT RUN，双版本CI待核实。起飞及异常风速缺陷已复现；详见 candidates/c02-traversal/INTAKE_REVIEW.md。仅候选归档，不动核心。

## C02 R1 集成与统一调用（2026-12-13）
- 用户要求管理AI接手Claude。修订已接入S1隔离分支 8ab8ca316793b5ed5009a5f542287f810e16c540；原版保留。GitHub CI 49000162429：依赖安装、数学/边界测试、完整构建通过，浏览器回归尚待核实。保留技能、能量、单Rapier循环、旧上升气流路径。无真机/完整听感或性能验收。
- 新增 docs/CODEX_RESUME.md、assets/CODEX_RESOURCE_INDEX.json、tools/assets/codex_resources.py；资源按需取用，候选/阻塞状态分开。不自动合并，不改变原核心分支。脚本实际下载测试未运行。

## 最终CI核验
CI 49000162429 全部成功：19/19 数学/边界，完整构建，5项真实宿主物理检查，驿站门楼梯回归及内容包/存档流程通过。未执行完整 test.mjs 操控回归、Android真机及手感验收；C01动画映射、F02/F03、G01美术仍待选择性接入。旧脚本上升气流路线保留，水体仅适配现有地形，不是通用地下水域。 证据 https://github.com/rrfdth2-sys/WindStars/actions/runs/49000162429
