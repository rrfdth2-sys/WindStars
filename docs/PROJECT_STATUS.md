# WindStars · 项目进度总账
核对日期：2026-12-13（北京时间）。项目管理快照；不是所有 AI 本地工作树的实时视图。每个已完成状态均限定验收层级。
## 当前决策
- 原创二次元日式幻想3D观景、自由探索优先：自然风景、建筑、植被、光影、天气、动作/飞行、摄影与轻量探索。暂不扩展复杂战斗、经济、背包、角色养成或强制主线。
- Codex 在 feature/layered-world-visuals 继承 feature/s2-strata@c56c25f、88113ee 与 C02@8ab8ca3，未合并到 develop。其他本地工作树状态 UNKNOWN。
- 不为候选数量而扩展范围。目标是精修出生点周边约200米并形成村庄、森林、山顶、天空岛的探索路线；V0.3.1 风景探索体验版仅为建议交付名，非正式发行。
- 用户明确要求：符合游戏风格才使用，不符合则不用，不强行融合已购入/下载/入库素材。具体资产准入规则见 CODEX_START_HERE.md；候选库存不等于运行时选用清单。
## 基线和阶段
| 项 | 状态 | 证据 / 恢复入口 | 下一步 |
|---|---|---|---|
| main / develop | 未集成源码 | f5043d1a79cc72edb401c28019b2d764f6d089e4 | 不直接覆盖 |
| S0 导入 | 有既有验证记录，待合并 | PR #1；feature/import-v03-workspace@a7f7919c1f16086a45252aed6fc29b8885025317 | 审核与S1共同历史 |
| S1 更新、存档、云岭驿站 | 既有A01–A06浏览器PASS，真机NOT RUN，待合并 | PR #2；feature/worldcore-content@b3f920dd5286b533e8164195d06459fb7ce1522a；该分支docs/ACCEPTANCE.md、checks/ | 优先作候选适配基线，复验后决定合并 |
| 另一路WorldCore | 稳定区域/ID候选，有历史测试；与S1分叉 | feature/v03-world-core@672cc45eedeacd1368763af9e2dbbaad56614d40 | Codex比较重叠和有效差异；不双重实现 |
| S2 立体空间 | Build 8 五层编辑器、隔离试走与路网加载 | checks/connected/editor | 用编辑器铺设支路并实走 |
| S3 美术、动画 | 风车花坡、岸线与门廊首轮完成。两个 CC0 包 15/244 款，未新增种类 | checks/visuals.md、checks/visuals/scenery.csv、docs/SCENERY.md | 优先替换单栋村舍的屋面、窗扇和木支撑，保留可走结构 |
| S4 天气、光照 | 地表遮蔽、湖岸、天光、分区灯光；九组等机位画布核对通过 | checks/visuals/compare.txt、tests/visuals.mjs | 后续天气和真机分档验证 |
| S5 高级渲染、性能 | 未确认完成 | 原总任务书 | 能力检测、降级、真机测量 |
| S6 打包与发行 | Build 7 f3532f0 已补完整触控、分层星图、断网、存档与更新兼容回归 | checks/connected/b7/ | 仅浏览器 SwiftShader 与验签，安卓真机未测 |
## 并行任务与资源进度
| ID | 负责人 | 当前状态 | 证据 / 位置 | 下一步 |
|---|---|---|---|---|
| F01 QA | 免费GPT / Codex | 门、楼梯、阁楼重载及导入、云港与驿站双向隔离 PASS | tests/f01-*.mjs | 保留断言，真机待复查 |
| F01 Gameplay | 免费GPT | 未确认独立交付入库 | F02原报告引用F01接口，不能替代实际文件 | 查找旧交付，避免重复对话实现 |
| F02-01 NPC | 免费GPT | 独立7/7 PASS，待集成 | candidates/f02-exploration | 保留2名可选原创NPC，与F01择一复用 |
| F02-02 发现/探索 | 免费GPT / Codex | 分段及无传送全程 PASS，月门和七站共用 SaveBook.visits | tests/route.mjs、tests/journey.mjs | 手机真机复验 |
| F02-03 摄影 | 免费GPT / Codex | 选取 guideLines，手机构图线与隐藏 PASS | src/exploration/guides.ts | 沿用宿主相机 |
| F02-04 提示/标记/收集 | 免费GPT | 独立8/8 PASS，待集成 | 同上 | 地图投影、遮挡与独立存档 |
| F02-05 测试 | 免费GPT/管理AI | 本轮37/37 PASS | npm test；Node22.16.0、TS5.8.3；a5f6c244de4f6051e020e2f45b57a0c7c2113167 | 精确TS5.9.3及游戏端复测NOT RUN |
| F03-01~05 音效 | 免费GPT / Codex | 区域混音及距离脚步已接到唯一 AudioContext | src/sound、src/audio.ts、tests/presentation.mjs | 保留合成音乐，待授权素材试听 |
| G01 NPR | Gemini / Codex | 软三阶、暖色明暗边界及轮廓光随宿主日照，Three 0.180 Chromium PASS | src/character.ts、src/sky.ts | 无分区材质，不套用脸部 SDF |
| G02 环境 | Gemini | 历史有交付文件名，未确认当前仓库入库与测试 | 待核对WindStars_G02_Environment.zip | 先验收已有文件，不重造 |
| G03 场景布局 | Gemini | 建议待执行，活动工作树未知 | 计划：村庄、森林、山地；优先复用自然/建筑资产 | 先确认G02范围；完成一个精细可用场景 |
| C01 动作/IK | Claude / Codex | WingRig 接入单根翼骨，C02 游泳相位与侧倾，保留原 IK 和 Mixer | src/animation/wings.ts、src/character.ts | 接地与翼膜仍需美术复审 |
| D01 空间模块 | DeepSeek | 暂无经核实交付；不优先使用 | 旧并行任务书 | 先核对现有S1建筑，不重造 |
| TA 参考 | 技术美术 | 已入库参考；未适配 | AI Resources ZIP/TA_Reference | 许可逐项确认，按WebGL移植 |
| A01 Nature | 管理AI / Codex | Nature 原包 SHA、CRC、CC0 核验，11 款网格接入 | docs/SCENERY.md，checks/strata/geometry.txt | 后续优先复用既有资产 |
| A02 Village | 管理AI / Codex | Village 原包 SHA、CRC、CC0 核验，4 款场景物件接入 | docs/SCENERY.md，checks/strata/styles.txt | 保留原门、楼梯和永久建筑 |
| PM 自动入库 | 管理AI | 第三次云端发布PASS，已核实Release及附件 | 99d3304；runs/48992591129 | 后续使用原始ZIP哈希和已审核内容摘要；不重复下载 |
| A03 音效素材 | 管理AI | 复跑成功；3/4候选下载（森林、草/石脚步、木脚步），雨声超600秒审查上限拒绝；全部待试听 | run 48994400160 / artifact 16624719296；docs/AUDIO_ASSET_REVIEW.md | 更换或审查长雨声来源；试听、解包/预算/授权验证后才正式发布 |
| C02 运动物理 | 管理AI / Codex | 继承 8ab8ca3，俯冲惯性回归已修复，19数学、5真实物理、41桌面 PASS | src/game.ts、src/traversal/ | 安卓实机 NOT RUN |
## 当前执行顺序
1. 保留七站可玩基座。恢复先看 feature/s2-strata 的 DEVELOPMENT_PROGRESS.md、checks/strata.md、docs/SCENERY.md。
2. 核对同证书安卓安装、备份与导入、触控深潜和登船、镜头和低档树冠。仅按需调用已核验资源，缺少匹配资源再补做。
3. 保留单一 WorldCore、Rapier、动画、渲染和存档宿主。持续更新地图。NPC、剧情和全面性能优化后置。
## 断点更新规则（每次任务完成或中断）
每完成一轮规划、模块交付、阶段验收或任务中断时备份；更新对应任务行，不堆叠重复历史。必要的历史证据放所属分支进度文档或测试目录；本总账只保存简明状态与链接。记录日期、负责人、任务ID、实际工作分支和Commit SHA、完成项、变更文件、真实命令及PASS/FAIL/NOT RUN、阻塞、下一条可执行动作、资源路径/依赖。任何一方未提交的本地任务状态标UNKNOWN；不要推断其完成，也不要覆盖他人代码。写入前读取当前版本，写入后读回核验。若无写权限，输出精简交接记录供用户转交。
## 新窗口最短恢复指令
“继续 WindStars 项目。先读取 handoff/ai-resources 分支的 docs/CODEX_START_HERE.md 和 docs/PROJECT_STATUS.md，核对实际远端与当前工作树。按现有任务继续，不重新策划、不重复开发、不自动合并；完成后更新对应进度和证据。”

## BGM 候选计划（2026-12-12）
三首均已收到；轻量化及响度复验完成，用户已确认付费生成并授权项目上传，音频本体尚未发布。生成与下载时确认商用授权，保留来源记录；不直接仿制既有游戏音乐。不将未经选定的曲目上传公开仓库。后续按听感和实际游戏表现筛选，沿用宿主音乐系统。

## BGM-01 / BGM-02 候选交付（用户上传）
- BGM-01 Sunlit Rolling Hills.mp3，183.72s，4,365,497 bytes，原SHA256 31fa5748b1dbfdf9bd2a5858bb20c3bd6f16f1947f4b442592a0bf14a297162c；原响度-16.6 LUFS，true peak -4.8 dBFS。建议旷野日间。
- BGM-02 Mountain Inn Welcome.mp3，182.832s，4,334,737 bytes，原SHA256 e1c6a3f9e15b39621e790b60821f8535f36ccd42d8b3ecd92e0310a4c4233af8；原响度-15.3 LUFS，true peak -3.3 dBFS。建议村庄/驿站。
- 当前推荐候选ZIP WindStars_BGM01_BGM02_Candidate.zip（本地/聊天交付，非GitHub Release），3,909,137 bytes，SHA256 7c9ff5a400fcd0825f5e986a21928bb2f502b3ba89f4430945cc6cfec5c682b3；CRC PASS。44.1kHz立体声Ogg Vorbis，标称96kbps，保持完整曲式，恒定增益，移除封面与元数据。BGM01 183.68s、1,956,106 bytes、-21.05 LUFS、-8.69 dBTP、SHA256 92332c5f1ed9a7bfcbf86a917c94b6de9c9eb8f301ad5bf307d9e00f3afdd816；BGM02 182.8s、1,964,211 bytes、-21.02 LUFS、-8.96 dBTP、SHA256 07250dd74b81f497479bccb6cc611316f60587a4d6a3d636bb3cc639821dc56d。替代前次32kHz候选，不重复入库。原曲结尾明显衰减，建议完整播放、2–4秒淡入淡出及可选静默间隔，不强行无缝循环，不塞入F03环境循环。音频本身未上传公开仓库，生成时商用授权和公开再分发范围待核实；完整试听、游戏端、移动端和循环效果NOT RUN。
## BGM 01–03 最新交付与授权确认
用户确认曲目在 Suno 付费订阅有效期生成并授权上传项目。官方付费下载商用许可参考 https://help.suno.com/en/articles/9601665-what-rights-do-i-have-with-a-paid-subscription 。不得标记 CC0，不将源码许可自动扩展至音乐，不保证版权保护。保留原音频来源与哈希。
- BGM03 Floating Islands.mp3 原时长187.584s、4292477 bytes，SHA256 710ef2f1df5693b2180ffa813efc5ce87b1a4c5dcfcbacc14a64763557d6a07c。与前两首同次交付；候选Ogg 187.56s、1887136 bytes、-21.05 LUFS、-9.33 dBTP、SHA256 095ec7f5265886d2878dd7bdd2d69c70ab56ce7242d611d4c59792f34fb7ec63。
- 三首候选合包 WindStars_BGM01_03_Candidates.zip，5785686 bytes，SHA256 9a5e49eb6ab1f59a990b391f08688a78d8cce5b2c4ed39053f379c541e0ab4e4，CRC PASS；原两首Ogg字节保持不变，第三首按相同44.1kHz立体声、96kbps目标和-21 LUFS处理；完整曲目、无强制循环。附MANIFEST.json及说明。
- **音频本体尚未上传GitHub**：当前连接器无本地二进制Release上传接口，容器无法解析GitHub；不使用绕过Suno下载限制的方式。用户可用已认证GitHub网页或本地gh完成一次上传。拟用tag asset-windstars-bgm-9a5e49eb6ab1（尚未创建），只发布此合包，不重复发布两首旧包；附件SHA匹配后更新总账为已入库。
- 游戏试听、完整风格验收、Android及宿主集成NOT RUN。勿重复生成音乐。

### 2026-12-13 · S3-E / 01 · 版本化区域与局部地形笔刷
- 分支 feature/s3e-studio-v2，前一远端断点 4bae5c6b7f7526780e57d39c0339339836dcccfb。未合并。
- 已核对 handoff/ai-resources 的 CODEX_START_HERE、PROJECT_STATUS、资源表和实际 Build 9：基线 4bae5c6、树 ecfe8c5。工程 v2 新增局部网格、高度和材质笔刷、撤销恢复、导入与严格边界；保留 world.json。node tests/forge-terrain.mjs、tsc --noEmit PASS，见 checks/s3e/terrain.txt。暂未接入游戏、碰撞、场景生成和编辑界面；下一步由同一份区域工程生成样条、场景和诊断。

### 2026-12-13 · S3-E / 02 · 样条放样与兼容旧矿网
- 分支 feature/s3e-studio-v2，前一远端断点 913e6e98d3a53045295e4cf6e26efc208b0a382c。未合并。
- 六种道路桥梁的中心线、横断面与坡度/折返检查；曲线隧道选择性接入旧米格，未改已有隧道数据。node tests/forge-roads.mjs、tsc --noEmit、FAST=1 node tests/veins.mjs PASS（旧矿往返 15,124 步）。见 checks/s3e/roads.txt。新桥、曲线洞的实际试走尚未验收；下一步导出结构化示范区、复用场景实例和 WorldCore。

### 2026-12-13 · S3-E / 03 · 同源 AI 编译器、已审核资源筛选与栖灯谷设计稿
- 分支 feature/s3e-studio-v2，前一远端断点 631ad9c6c6c29436994eaf082146865a698c47fb。未合并。
- 复用 E09 只读索引，CLI 读取基线/按稳定 ID 增量改区/独立种子重新生成、锁定与删除、输出 SVG、碰撞和通路风险定位。npm run test:forge、npm run forge -- generate、tsc --noEmit PASS。新图由工程 JSON 产生，14,183 地形采样、5 路、2 栋可进入木屋设计和 77 个审核模型实例；两个独立生成结果散列一致。见 checks/s3e/compiler.txt 和静态报告。三条警告仍待游戏核验，尚未实走；下一步接入原高度、Rapier、WorldCore 与分离试走。

### 2026-12-13 · S3-E / 04 · 接入真实游戏、地形碰撞与隔离试走
- 分支 feature/s3e-studio-v2，前一远端断点 1458b96dac8e1e6d85eab50ac02ac3dbeb04a1f0。未合并。
- 区域只读快照接入原 height/米格、共享实例与风动、木屋门楼梯、连续桥面、分层地图和 carrier。npm run forge -- trial 在 Chromium WebGL（SwiftShader）加载栖灯谷，9,147 个 60Hz 模拟步经过木屋、桥、坡道、矿厅和曲廊，三次乘坐、一次空梯召回，回到起点；无起飞或中途传送。5 处位置恢复、旧站点存档重投、标签页重载通过。100 个候选高程采样中 36 个未覆盖；64 个地形碰撞一致，3 处全场景射线另有遮挡，未隐去。见 checks/s3e/trial.txt、trial.json。正式地图与协议 1 未替换。下一步工坊图形工作流、资产面板、验证后导出和完整回归；真机 NOT RUN。

### 2026-12-13 · S3-E / 05 · 八项工坊工具、可复用预制与 E09 授权素材库
- 分支 feature/s3e-studio-v2，前一远端断点 6b3a51c58d01a0daadbb63bd0dd64439b9bb7930。未合并。
- 在原有 studio.html?v2=1 启用区域制作；MVP 入口保留。共用同一 Three.js 渲染器与编译器，图层、局部笔刷、模板、路线、实例多选/锁定/预制组合、灯光、检查导出接入。同步 E09 已审定 35 个文件（来源 5bd51a8f483767c9739b6cdb9c1f175e1813a9c1，逐个 blob 核对，不合并分支）。tsc、npm run test:forge、node tests/forge-editor.mjs、E09 目录/库存/浏览/打包及默认 dist 审计实测通过：244 缩略图、15 核心适配、示范 77 实例与 6+2 模型、重复增量 0 字节；贴图压缩仅候选。详见 checks/s3e/editor.txt、integration.txt。下一步复验树冠遮镜与两侧独立桥墩、落地核心导出门禁，不能按本断点直接发行。

### 2026-12-13 · S3-E / 06 · 树冠避镜、逐墩落地及可复验游戏记录
- 分支 feature/s3e-studio-v2，前一远端断点 6138822765513d5db5fc85873570bbbd6934b438。未合并。
- 以渲染器现有叶片包围盒给镜头补充避让，不给角色添加额外阻挡；两侧桥墩按实际脚下地形落柱。增加取景模式与试走证据分离，记录引擎、资源和物理测试工具摘要、载具方向、重载误差。原生 WebGL 试走 9159 步、34 段步行、乘梯 3 次、空梯召回 1 次、5 存档点及原档隔离、64/64 地形成交；3 个场景遮挡和 36 个剔除采样保留，非全图碰撞证明。地图 SHA-256 f66bbf1ceefa49b7f9b2aaac699fcee6c9c8ec2bd388cd4a7c9377cbe1603173 不变。下一步构建票据校验、署名分开的原协议包与内嵌地图 Web 核心。

### 2026-12-13 · S3-E / 07 · 审计核心美术及真实实例与碰撞体姿态
- 分支 feature/s3e-studio-v2，前一远端断点 228d0477789e7f2828bd55bcb1bf29f723cc1340。未合并。
- 同步经核实 E09 M6 六个文件（63cf17e03bc7e593bbd5b61fd004cf57e3f2f80c，按 Git blob 单独验证，不合并分支）。本目录独立重跑 tests/e09-runtime.mjs、tests/e09-pack.mjs 及核心五项美术审计通过；77 实例、51 个远景 LOD、250 个材质段、51 树干碰撞及 6 盒体均按真实 Three.js 与 Rapier 数据核对。详见 checks/s3e/asset-runtime.txt。首份集成构建发现 Vite 开发环境沿用，尚未交付，下一步修正并验证隔离启动与离线包。

### 2026-12-13 · S3-E / 08 · 游戏验收门禁、独立离线核心与协议 1 分流
- 分支 feature/s3e-studio-v2-verified，前一远端断点 82b0d54f3215b4a93ae8c9c230a835901894abda。未合并。
- 新增 forge export / build / pack。重新生成并校验引擎、地图、试玩脚本和各区存读/碰撞/载具证据；14 票据反例、改动生成数据、未登记包字段等均拦截。修正开发环境泄漏与片段入口断网刷新。生产 WebGL 黑盒实际验证原开局、展示开局、忽略伪草稿、断网重载、望灯台协议包离线安装/传送/持久化/卸载、主存档隔离及零控制台错误。S3-E 仅独立 Web 核心和隔离演示，不覆盖 B10；2026-12-13T12:29:02Z 试走 9147 步，34 段步行，3 次乘梯、1 次召回，5 存档点，64/64 地形碰撞样本一致。3 个场景首碰和 36 个未采样点是保留的限制。见 checks/s3e/production.txt、delivery.json、trial.json。下一步做增量操作与模板覆盖复查、文档和离线源码包。
- 并行保护：原 feature/s3e-studio-v2 在发布前已有另外两条提交（30f23cc）。此验收线从双方共同断点 82b0d54 独立延续，未替换对方文件，未合并。

### 2026-12-13 · S3-E / 09 · 隔离 Web 试玩发布器与逐文件自检
- 分支 feature/s3e-studio-v2-verified，前一远端断点 1a04d31db919548808f38fe6a3fcd1c720547d17。未合并。
- 同源复验既有 21 项发布物、拒绝哈希不符、目录及未列出文件，测试记录 checks/s3e/launcher.txt。正式 ZIP SHA256 e4d73b6097a8efe143a7d868f96e18af4e220f342269746b6af861379933ca83；可选望灯台内容 SHA256 29bb27aa5a5fa8c2f7921b8bf0211755549de8d3e2dd494da127d8321d4f879b，不含地形和交通，不是 APK。下一步验收增量编辑及教程。

### 2026-12-13 · S6 / 01 · 冻结原有折光矿脉，实拍 11 个改造前机位
- 分支 feature/s6-cave-generation，前一远端断点 455192bedbf12c7f5f7f0ca92d4d1c0c4302fa1c。未合并。
- 从 V0.4.0 Build 11 G6（tree 69ec17c99ad6a83e19aad0c6f97a5994c8f558e7）建立独立试验分支。玩家反馈真机通过，不代表本次自行实测 Android。tsc、Chromium WebGL 原游戏 11 张取景成功，原引擎 956536f9、栖灯谷 f66bbf1c。只计划在隔离工程使用原折光矿厅、东西矿轨、巡矿环线的联合单元作一块样板，不重铺全图。资源索引 32f9066447ef1608e83455ca649304881f9e4ed3；E10 核验至 27247fb56216b49358f090b9db5b95bf6c6503e8，287 件候选均未获运行准入，不使用。下一步工坊参数与统一碰撞外壳，图见独立交付，取景不作为试走证据。

### 2026-12-13 · S6 / 02 · 星图工坊同源岩相配方、模板与原图保护
- 分支 feature/s6-cave-generation，前一远端断点 76d9c6327315b71f69f3decc561f2505d73a9217。未合并。
- 同一配方从 V2 按钮或 forge cave 调用：三条原通道联合的一处样板。编辑区只准原有 L-1 平直干矿道，地表地形和原节点未写入；E09 合规三款模型、10 个带碰撞的实例，原栖灯谷区域仍为 f66bbf1c。tsc、npm run test:forge、tests/s6-recipe.mjs（重复与局部生成、四预设、15 个拒绝用例）、tests/s6-editor.mjs（网页改预设、撤销恢复、启动真实隔离游戏并比对 CLI bd6ec5a7）通过。实体外壳目前还未接入，不能把编辑器平面预览当作外观或通行验收。下一步接入同一米格的岩壁与 Rapier 表面。

### 2026-12-13 · S6 / 03 · 复用原洞网生成共用岩壳及水滴，完成首轮闭环试走
- 分支 feature/s6-cave-generation，前一远端断点 88163bb15fe6e914d8ab813f6655380ce48f031f。未合并。
- 运行摘要 22c06714；仅显式试样将同一组不规则顶壁、钟乳石与晶体三角形送入主场景及 Rapier。主时钟、已有音频图驱动滴水；无新渲染器或常驻音频。tsc 与原矿 6469 个连续物理步通过，双向矿梯、双向矿环、蕨林出口、辉晶旧洞、7 个定位恢复、旧 ID 与隔离重载通过。初看 7 个游戏内镜头发现井口接缝、根部过直、部分晶簇雷同，下一步修形、专门射线检查及重跑。未验收、未外推到全矿或安卓。

### 2026-12-13 · S6 / 04 · 矿车、支线、支架灯具与蕨群进场并复验
- 分支 feature/s6-cave-generation，前一远端断点 9e5165c4db7e131f47f17921cb1a733bdda873f0。未合并。
- 受试工程摘要 bc065599，区域 288aa1d1，引擎 05438027。新增 5 榀带黄灯的木架和 1 段含静态装矿车的支线，4 款 E09 资产 25 个实例（矿蕨无碰撞）；坡口过渡仅沿原有闭合坡道前 4 米原几何染色，新增底部塌落石与晶簇变化。tsc、工坊重复生成及 23 项拒绝、6463 步矿脉和 9165 步旧栖灯谷、102 实例与 51 LOD 对照均通过。当前 web 单机候选尚待加载核对，下一步做逐面物理比对、通道净空和同镜头核对。不合并、不推至其他洞、不发 APK。

### 2026-12-13 · S6 / 05 · 逐面核对、五层连续回归、同镜头与独立离线试样
- 分支 feature/s6-cave-generation，前一远端断点 b3448541d5680c86a25d91345e370a0483c58304。未合并。
- 已从导出 ZIP 重新启动 WebGL2，首屏折光矿厅、断网重载、忽略编辑器草稿及普通入口风语草原均验证，21 文件、五项核心美术哈希相符；Web SHA256 462a797bd341940bff1bde72d58dd3b1d9e8105c56e40024c2cdd4f16487d679，无 APK。11 对镜头元数据完全一致。33,974 步五层无飞行/瞬移/重载，1,122 游泳步。实测 31,842 三角面逐面吻合；960 点地板，699 可站均恢复，261 点处于岩脚等不可站障碍，原线含左右 0.68m 共 774 点可恢复。记录首轮探针先命中石脚与并发页面超时；后续以实际证据为准。待旧边缘位置诊断、审图与交付照片归档；不向其他洞铺开。

### 2026-12-13 · S6 / 06 · 标记正式迁移阻断，封存隔离试样及复测指南
- 分支 feature/s6-cave-generation，前一远端断点 917470510883a8fe11040c4598c6765d7d860752。未合并。
- 测试专用原位对照：932 个原可站合成坐标中，699 可原位恢复、233 与新增边缘障碍冲突（矿厅 88、主轨 21、环线 124）。tests/s6-offstage.mjs 默认返回 2，明确阻止误判为可推广；记录 233 个失效坐标与后续门槛。未触及玩家真实记录、正式存档处理或任何 Android 文件。详见 docs/S6_ECHO_STUDY.md。运行指纹仍为 05438027，11 对照片元数据未变。只待评审，不擅自推进迁移或推广。

### 2026-12-13 · S6 / 07 · 归档复验与停线交接
- 分支 feature/s6-cave-generation，前一远端断点 87b3851cb62b09a3b84eb6173e566b0ca5d1c656。未合并。
- 上一断点即封存源码（tree fd48ebef7542ca629afecba1e64bdf7c52c7202a）。三个 ZIP CRC、内容和哈希复读通过，详见 checks/s6/SHA256SUMS.txt。源码重解压 590 条 Git 文件及 6 个构建资产逐项吻合，运行摘要仍为 05438027；审图包 11 对原帧及窄屏/桌面离线对照图实测通过。此提交只记录摘要，不改变源包、游戏或读档逻辑。等待用户评审，233 处测试坐标的正式替换门禁仍阻断，禁止自动推广。

### 2026-12-13 · S6-B / 01 · 冻结旧地图原位门禁
- 分支 feature/s6b-underground-world，前一远端断点 d9bebc27aee5046c33a8afc9301e5e038add3c57。未合并。
- 固定原树与 932 格心，并建立 26,822 条实测非格心/接缝/线路探针；保持原 233 冲突，严格三维另有 1 格心抬高，原试样共失败 7,849 条。原位门禁明确为 BLOCKED。只提交可重复的冻结验证、样本摘要与恢复，尚未扩大改造。

### 2026-12-13 · S6-B / 02 · 复位保护截面、装载台与岩架，候选通过独立原位回归
- 分支 feature/s6b-underground-world，前一远端断点 614467e4a5290c67b33abba3f973510450203950。未合并。
- 只在旧试样中使用原位净空：低壁回退、矿石与木箱实体上移、真实装载台/支架抬高、平齐嵌轨。原位独立 fixture 932 格心 + 8,410 非格心零失败；235 旧合法路径/候台/水探针与 8 拒绝负例保持。真实 WASM/Three 32,046 面逐面一致，960 地面、774 原轨线横向试验通过。紧凑数据 SHA256 628bfb133ba767af555b78b587c1c5da5d04a66e0b33bc35f165c76ed779067d。加严 25 μm 全量/连续路线和远端独立复验仍进行，现未扩区，禁止合并或改存档。

### 2026-12-13 · S6-B / 03 · 门禁完成，封存两段西线干区的生成前数据
- 分支 feature/s6b-underground-world，前一远端断点 f96bc6ab934687943757fe0d4d5921906a76632e。未合并。
- 严格合成 37,096 条探针（含重复的独立样本）0 原位异常，三维相对旧恢复误差仅 0.3104 μm；另一精确远端树测 932+8410/25μm、28 负格心、235+8、12 次真实重载均通过。连贯五层 33,914 步/1,123 游泳步；单独东湿及湖边双回路 14,714 步/3,746 游泳步；样板 6469 步与试走重载。正式代码、更新、原水域、角色、交通、Android 未变。根审核准许尝试两段干区，先用 f96bc6a 存档片冻结西侧辉晶洞窟/沉钟遗迹旧样本 3019 合法+965 负例/4 个实际机位，现尚无新地图修改。
