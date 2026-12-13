# 开发进度
更新日期：2026-12-12
## 已完成
- 私有 GitHub 仓库创建；本次建立协作规范、路线与进度记录，并创建 develop 与四个专项分支。
- 已导入并读回验证 docs/V03_MASTER_TASK.md（完整交接文档）。
## 尚未收到的候选材料
- wind-stars-modules.zip：动作/物理/风场/更新候选模块；此前会话记录核心 15 项测试通过，仍需复验及引擎联调。
- TA_WindAndStars_Module.zip：技术美术候选模块；HLSL 参考需移植。
- 神里绫华 Blender 工程仅作为技术研究参考，不导入或重新分发授权未明确的角色资产。
## 下一步
在导入分支完成验证后优先完成更新架构和 V0.3.1 示范包。逐项审查候选模块，避免覆盖现有工程；运行测试并记录实际结果。
## 交接规则
每次独立提交记录 commit、已完成、测试证据、未完成、阻塞和恢复位置。

## S0 · 12 月 12 日

- 基于 develop@f5043d1 的 feature/import-v03-workspace。以 git log -1 和 GitHub PR 获取当前 SHA。见 docs/IMPORT.md 和 docs/LOCAL_CHECKPOINT.md。
- 已导入至本地 667aac1 的游戏代码和测试。npm ci、npm run build、npm run smoke 通过。checks/s0.txt 为 12 帧 SwiftShader 低档测试，平均 538.74 ms，不能用于判断荣耀手机性能。
- 原型 node update-test.mjs 完成两版浮岛的安装、碰撞、采集、损坏拒绝、重启与回滚，见 checks/prototype.txt。原型未满足正式内容协议和二层建筑验收。
- 风险包括原型 localStorage 的容量、缺少正式迁移机制和真机验证。保留 wind-stars-v1 数据和旧 ID。安卓签名仅在本地使用。
- 下一步从 src/content.ts、src/expansion.ts 开始实现正式 worldId=windstars 的存档、清单、原子切换与双层云岭驿站。恢复时先 git status --short && git log -5 --oneline，再读 docs/V03_MASTER_TASK.md，按最近阶段复测。
- checks/import.txt 中，干净目录重建通过。GLB、Basis 两份转码器 SHA-256 一致，构建产物与工作区 667aac1 逐文件一致。

## S1a · 内容契约和离线工具
- 分支 feature/worldcore-content 从 develop 快进至导入 PR #1 的 a7f7919。原型保留至新加载器完成。协议 1、worldId windstars、核心 0.3.0。
- src/core/protocol.ts 用纯 UTF-8 JSON 容器、逐文件校验和显式类型注册。tools/release.mjs 构建三份独立示例，updates 目录与基座分发目录隔离。没有发布在线服务。
- npm run packs、npm run test:protocol 和两包联合 check 通过，检查记录在 checks/protocol.txt。覆盖哈希、越界路径、未知指令、依赖环、版本和地块冲突。
- 下一步在 src/core 实现 IndexedDB 的版本槽、激活确认及恢复、旧存档稳定映射。前端尚未切换到正式协议。

## S1b · 事务存储
- feature/worldcore-content，PR #2，上一检查点 8f63569。src/core/library.ts 增加带版本指针、代际校验、首次启动试运行和回滚的 IndexedDB 存储。
- tsc --noEmit、node tests/journal.mjs 通过，checks/journal.txt 有 12 条浏览器断言。测试在载入模块后禁用网络，模拟已登记的新版本启动中断、显式加载失败、磁盘数据截断和并发安装。此处尚未验证完整游戏离线启动。
- 继续实现存档与在线目录，随后接入页面和正式扩展场景。保留旧存档键并先备份。

## S1c · 存档架构
- feature/worldcore-content，PR #2，上一检查点 f0c9824。src/core/save.ts 以 schema 2 存储稳定地点、星光、任务、局部位置、配置、时钟、扩展集合。旧数据先原文备份，v1 映射供兼容。
- node tests/saves.mjs 在 Chromium 通过 9 项断言，见 checks/saves.txt。首测发现迁移与重读的序列化顺序不一致，现已在首次迁移前完成同一套规范化。验证重复启动、过期页面写入、导入前快照、损坏拒绝。
- 下一步完成目录来源验证、Range 恢复、离线缓存、二层建筑并接入单一游戏循环。此提交为独立接口测试，不代表 Android 验收。

## S1d · 内容分发
- PR #2，上一检查点 0bf453f。引入 P-256 签名目录、受限同源相对文件、IndexedDB 分段暂存、ETag 与字节范围校验。新增 npm run serve:packs 与生产离线缓存生成脚本。
- npm run test:remote 通过。见 checks/remote.txt。真实本机请求 bytes=113- 返回 206，过期 ETag 返回 200，内容哈希与目录签名篡改均拒绝。仅 localhost 验证，未发布或配置正式服务。
- 下一步接入 UI、场景和 SW 注册，在正式入口做安装、走上二楼与重启回滚验证。

## S1e · 建筑组件
- PR #2，上一检查点 f9b40d9。src/world/timber.ts 提供坡屋面、阳台、原木结构、双扇门、阅信桌和 18 级楼梯。地形和植被预留固定地块。
- node tests/timber.mjs 在 Chromium + Rapier 运行。首测右转时台阶挡路，平台加宽 0.8 米后通过，见 checks/timber.txt。两层实走位置相差约 0.02 米，高差 3.60 米，楼面查询 8.90 米。
- 下一步将此组件和世界存储接入游戏主场景，做正式协议端到端测试。

## S1f · 正式加载器接入
- PR #2，上一检查点 fa5b4cd。游戏使用 WorldCore、协议 1 和新存储，保留朝云、暮云两个星核的旧进度映射。交接前的单键开发包被正式 .wind.json 取代，原型仍可在导入 PR #1 查询。
- npm run build、node tests/world.mjs、node tests/offline.mjs 通过。实走开门、上楼、取信、读档、备份、卸载回基座、重装均通过，checks/world.txt。首测发现出生点冲突和低台阶误触攀爬，已修复。checks/offline.txt 验证正式浏览器壳缓存完成后断网重载、安装、重启和卸载。分阶段测试的较早构建随后修复了停步和重载时的高度累加，发行前需最终回归。
- Android WebView 通过受限消息端口导出存档或照片到用户选定的文档，未申请网络和存储权限。checks/android-s1.txt 核对签名和编译资产。该工作区 V0.2 与 S1 使用同一临时测试证书，版本码 2→3。未做真机验证，禁止提交密钥。
- 下一步完成 npm run test:update 与 A01–A06 汇总。S2 规划村庄到矿洞和星落峰的可玩路径。

## S1 完成 · A01–A06
- feature/worldcore-content，PR #2，运行时提交 c660057。npm run test:update 在真实 Chromium 通过 0.3.1 → 0.3.2 → 回滚 → 卸载 → 重装，保留两星核记录。证据 checks/upgrade.txt。更早的各项测试及限制见 docs/ACCEPTANCE.md。
- 下一步 S2 在独立分支从 develop 快进至本阶段，并把永久村屋、森林门后的矿洞、三维遗迹、可乘移动平台和山顶空路接入 WorldCore。先测通实际路径与层级恢复，再继续 S3。

### 2026-12-12 · feature/exploration-route · C02 / F01
从干净的 b3f920d 核对 8ab8ca3 单父提交后在其上开分支。handoff/ai-resources@12f8e3e 仅经资源索引、codex_resources.py 和包清单 SHA256 校验选取 F01_QA，不合并。原始断言保留。npm run build、esbuild 打包后 node /tmp/traversal-math.cjs (19)、npm run test:traversal (5)、node tests/timber.mjs、node tests/saves.mjs、node tests/f01-stairs.mjs PASS。node tests/f01-door-cycle.mjs 首测 TC09 第18帧 canStand 失败，修复移动门复查后含 TC09–11 全过。存档、更新协议无变更。test.mjs 改用共享 Vite/Playwright 启动和首帧就绪，保留 v1 断言并检查 v2。续跑 node tests/f01-loft-save.mjs、node tests/f01-pack-isolation.mjs、npm run test:world 与 npm test，再接 C01。安卓真机 NOT RUN。

### 2026-12-12 · feature/exploration-route · C02 俯冲修复
bc62f95 上复验。npm run test:world PASS。FAST=1 npm test 初测 40/41，上升后平飞再俯冲的响应过慢。区分向下目标速度 17 m/s 与上升 11 m/s，缩短加速常数，保持连续加速度上限，原断言复测 41/41 PASS。数学复测 19/19。修复前 MOBILE=1 FAST=1 npm test 7/7 PASS，下一步复测动作、触控及实机。

### 2026-12-12 · feature/exploration-route · C01、G01、F03 实际宿主
基于 b603b63，候选均来自 handoff/ai-resources@12f8e3e，取已验哈希的 C01_Animation/secondary/wings、G01_NPR/characterNpr 的色阶与边光、candidates/f03-audio 的 mix、types、footsteps。独立演示人物、物理、音频后端和未发布音乐未引入。npm run build、node tests/presentation.mjs（Chromium SwiftShader 实际渲染、左右翼镜像/侧倾、游泳相位、室内/昼夜/传送/距离脚步）PASS。node tests/f01-loft-save.mjs 五次重载与导入 PASS。截图 v03-shots/s2-flight.png。未做录音听感和安卓真机验收。下一步 F02，保留 SaveBook 的 visits 和单一宿主摄像机。

### 2026-12-12 · feature/exploration-route · S2a 七站与星庭
ced7888 后新增 src/world/starCourt.ts、src/exploration 和 HUD 接入。F02 源自 handoff@12f8e3e 的 candidates/f02-exploration，取 common、exploration、photo.guideLines，复用已有传送、存档与镜头。使用原 visits 保存稳定 ID，未变协议，天空岛避开扩展包合法空间。node tests/f01-pack-isolation.mjs 两向卸载及重装 PASS。npm run build、FAST=1 npm test 41、MOBILE=1 FAST=1 npm test 7、npm run test:traversal 5、node tests/route.mjs PASS。分段测试以 warp 设置起点，真实行走入门、从山巅飞抵渡口、对齐桥头后走过桥、存读档、传送、构图线。实拍 v03-shots/s2-bridge.png。下一步从出生点独立跑 tests/journey.mjs，不用 warp，安卓真机仍未测。

### 2026-12-12 · feature/exploration-route · S2b 连续探索
70b7d98 上新增 tests/journey.mjs。首测下降落在茶棚屋顶，目标改为西侧空地。校正导航的到达减速和刹车等待时间，保留检查各站站稳及发现数断言。npm run packs、npm run test:protocol、npm run build、node tests/route.mjs、node tests/journey.mjs PASS。最后一项在 Chromium 中从初始存档以键盘事件驱动固定物理步长，未调用 warp，七站依次站稳，终点高度 100.012。新增空岛树使用局部种子。安卓版本码 4，签名与 S1 匹配，真机 NOT RUN。下一步按低画质截图检查树冠的跨层 LOD。

### 2026-12-12 · feature/exploration-route · S2c 镜头、跨版本验证与交付
fd2c55d 上补充 src/main.ts 双肩位射线与近距离遮挡保护、src/nature.ts 按高度分层，古镇同机位复拍通过。node tests/scenery.mjs、npm run test:update、npm run test:protocol、npm run build PASS。保留 [分阶段验收](checks/s2.md) 与实际升级记录。安卓测试 APK 版本码 4 同证书，非真机验收。恢复时先 git status -sb 和 git log -5，再读 checks/s2.md。后续优先做安卓覆盖升级与输入验收、林间石廊深层空间，保留已验证路线，避免重建宿主。

### 2026-12-12 · feature/s2-strata · S2d 纵深切面
- 从 88113ee 独立分支续建听风楼、银月门矿道、晶厅、深湖和水下密道。核心 0.3.1，原协议不变，月脉双庭独立包待宿主验收。
- npm run packs、test:protocol、build 及 Chromium SwiftShader node tests/depths.mjs 通过。入口前定位一次，随后 W/S 往返，双侧表游被石墙阻挡，潜水通行。未测真机。
- 恢复点为高空渡台、地图、连续路线与存读档。

### 2026-12-12 · feature/s2-strata · S2e 五层星图与渡台
- 在 5716a94 上复用七站和 WorldCore，增加分层雷达、自动定位/手动选层、地标传送、水下定位及安全停靠存档，山巅东栈道和天衡台接通。
- STRATA=1 node tests/journey.mjs 全程键盘、月门往返与七站 PASS。云舟曾卡在等高圆形泊位，改为独立支撑位移与带升唇的泊位。node tests/ferry.mjs 触摸启航、两方向位移与上下船 PASS。npm run test:remote、tsc --noEmit PASS。
- tests/strata.mjs 初测门廊传送偏低 0.14 m，修正后全落点及错层拒绝、听风楼阁楼重载、导入双庭已通过。下一步完成剩余跨层验证、视觉复核和发包。

### 2026-12-13 · feature/s2-strata · S2f 使用已入库资源
- 核对 handoff/ai-resources@17622de，codex_resources.py 核验两套 Release 的 SHA、CRC 和原许可证。Nature 与 Village 剪选模型经 Resources 接入村口、森林、天空与矿洞，保留许可证。原包不放入 Git。
- tests/strata.mjs 同坐标三层传送、错层拒绝、阁楼、地湖、重载、导入和卸载通过。tests/collection.mjs 和 STRATA=1 node tests/journey.mjs 通过。实景发现密殿与边界远景石块相交，待下一阶段排除。
- 恢复点按用户最新指示扩大到全地图，已完成路线、物理和存档不重做。

### 2026-12-13 · feature/s2-strata · S2g 全图资产与定制风格
- 接续 9b205dc。永久坐标固化到 src/world/plots.json，627 处树位、754 处岩位。移除旧版程序化拼树、木箱壳和洞壁石块生成。近远树冠、法线及风动材质定制。AGENTS.md 已写入先查资源、优先复用约定。
- node tests/scenery-data.mjs、node tests/collection.mjs、STRATA=1 node tests/journey.mjs、node tests/ferry.mjs PASS。修复远景山石贯穿密殿。观察图有一次把桥上测试点错误放到了桥下，调整测点并用步行过桥截图复核。
- 恢复时先查检查目录和 docs/SCENERY.md。APK、Web、完整源码交付及跨断网安装验收记录在下一提交。

### 2026-12-13 · feature/s2-strata · S2h 五层可玩交付
- 代码 11d589c，基座 88113ee。最终实景检查、七站无传送与地下往返、双向云舟、桌面 41、触屏模拟 7、20 项协议、Web 断网导入/重载/卸载通过。对应证据、各次运行范围与限制见 checks/strata.md。
- APK 与前版同证书、版本码 5，已验签和核对 Web 资源。0.3.1 核心与 windstars.moon-spire-0.3.1.wind.json 独立发包。正式发行、GPU 帧率及安卓真机 NOT RUN。
- 恢复先核对本分支和工作树，沿用 docs/SCENERY.md。下一步在安卓旧版导出备份、覆盖安装、运行银月门与云舟路线、安装并卸载月脉双庭，再核对移动端画面、材质内存与触摸行为。保留旧七站 ID 和层级坐标。

### 2026-12-13 · feature/layered-world-visuals · 风车坡美术断点
- 远端 feature/exploration-route 为 88113ee，工作基线 c56c25f 已有五层与 CC0 库。保留世界坐标、动画和 C02。复用本地已校验的 scenery.glb。
- 新增可复现的 Playwright 画布采样，基线九张已采。首次 S3 草坡、湖岸画布通过相机/人物/天气等逐项对比，发现粉树遮挡叶轮和屋顶，已调整树位待复拍。tsc --noEmit 通过。下一步光照、矿道与完整回归。

### 2026-12-13 · feature/layered-world-visuals · 湖岸光照断点
- 地表按半米采样投影树、石、建筑遮蔽，叠加坡面岩层、笔触、环境反弹色。沿用 PCF 软影与平面镜像，提高距离层次、浅岸泡沫、菲涅耳与日光高光，修改天穹、云和高档后期。区分地下、室内和高空光照。
- tsc 通过。高档同参数出生点、湖岸和听风楼已实拍。检查发现湖岸近镜花遮人，增加视点距离衰减，终版重采。未做硬件光追或实机验收。

### 2026-12-13 · feature/layered-world-visuals · 月脉入口及 0.3.2 核心
- 从银月门沿廊向北可步行进入有覆土和门拱的斜轨。辉晶洞窟开挖浅河与木桥，渲染和碰撞共用河床截面，复用 WorldCore/SaveBook、稳定 ID 与 C02。
- STRATA=1 node tests/journey.mjs 无传送七站与 L0→L-1→L-2→L-1→L0 往返通过。node tests/spring.mjs 覆土顶、轨道、河床、桥面、深层、天空、横穿过桥七次存储恢复通过。最大位置误差 4.86 厘米。
- npm run packs 与 test:protocol 通过；updates 零差异。新核心 0.3.2 版本码 6，Android APK 与 0.3.1 签名证书一致。等待同机位九组对照与触控分层星图回归，真机未测。

### 2026-12-13 · feature/layered-world-visuals · 矿顶接缝与河岸复查
- 复拍发现辉晶洞原有地面镶边延伸到水面，已在西侧河道留口，补齐桥灯和柱身细节。矿顶从 Z=-55 延伸至原始开口北沿 -56。下层斜轨、角色、存档、内容解析和地标 ID 未改。
- tests/spring.mjs 追加 Z=-55.5 落地与恢复断言。八处全部通过，最大偏差 0.04858 米。版本码递增为 7，可覆盖前一份版本码 6。APK 签名与 0.3.1 相同，21 个文件与静态构建一致。下一断点为收齐对照图、全程按键与离线验收日志。

### 2026-12-13 · feature/layered-world-visuals · PR #6 首轮交付与资源核查
- c56c25f → 16786bc（风车花坡）→ 2e3f881（光照水面）→ 0c01d18（入口和浅河）→ bd4e509（北沿接缝及桥灯）。开发分支 feature/layered-world-visuals，PR #6 指向 feature/s2-strata。未合并。
- 版本码 7 重跑无传送七站、上下层与步桥落点、八处存档恢复。九组比较用同一游戏画布尺寸、机位、天气、时刻和档位，浅河复拍用摄影模式。版本码 6 的 Playwright 触控星图、同 XZ 传送和 Web 离线安装与回滚均通过。详见 checks/visuals.md。真机待测。
- 核对交接索引 17622de、原包 SHA256、CRC 及最终 APK 节点。自然包 11/68，村镇包 4/176，和 0.3.1 同一批模型。清单在 checks/visuals/scenery.csv。后续先试装库存瓦顶、窗扇、廊架及林下植物，再考虑补制。无须重建引擎、重做七站或重下两个已缓存包。

### 2026-12-13 · feature/connected-world-studio · 锁定 Build 7
- 已核对 handoff/ai-resources@87aaa52 及 docs/S2_X_CONNECTED_WORLD.md。f3532f0 与原 APK、dist 字节核对通过。npm run test:protocol、npm run test:storage、node tests/strata.mjs 和 STRATA=1 npm run test:offline 均通过；证据 checks/connected/b7。新开发分支不合并主线。

### 2026-12-13 · feature/connected-world-studio · 阶段 1 · 0.3.3 Build 8
- 基线回归见 bac0068。npm run studio 在 /studio.html 开启五层开发工具，草稿在本机，试走使用独立会话存档。校验导出的 JSON 放入 src/cartography/world.json 即随核心构建。沿用 WorldCore、现有 GLB、Rapier 和原云舟支撑解算。
- node tests/studio.mjs 通过，木箱高度 1.075 m，定位恢复偏差 0.0175 m。协议、构建、同签名及资源一致性通过，原图与日志见 checks/connected/editor。Android 未上机。下一步实装并验收多站交通与新洞道。

### 2026-12-13 · feature/s2x-connected-network · S2-X 1 / 东矿网
- 从 Build 8 4c9f5af 独立接续；已读 handoff/ai-resources 的 S2_X_CONNECTED_WORLD、资源索引及本分支 SCENERY。两套 CC0 缓存经构建工具核验，沿用现有 15 款和材质。未引入另一套运行时。
- 原辉晶厅东墙接折光矿厅，矿轨南侧经蕨林斜井通往第二地表出口，北环接沉星阶道。深层干路直通星泉密殿，另一向走悬瀑、潜入琉璃暗河后到达潮汐祭场；水陆分支都可返回。使用同一组三维格网生成坡道、顶壁、落地与区域；沿用原矿洞岩纹、浅河水帘、分层地图及存档。
- tsc --noEmit、FAST=1 node tests/veins.mjs（15,121 帧、不启飞、无传送）、STRATA=1 node tests/journey.mjs（旧七站及旧地湖往返）PASS，见 checks/s2x/mine.txt。实际设备、全量保存、交通与签名尚未验收。下一断点：复用现有 carrier 接入矿梯、缆车、空港升降台及多站云舟；不改已有分支。

### 2026-12-13 · feature/s2x-connected-network · S2-X 2 / 四线九站
- 东矿网 fff6042 增量：青铜矿梯贯通矿轨和银松林；古镇索道→听云栈道换乘→流芳花园→悬桥→观澜天台→浮光观星岛→原天衡台。两座升降梯、缆车和多站云舟复用旧 carrier 与单一 Rapier 物理步。新增九个安全泊位、离站拦杆及分层站号/方向；保留旧云舟。三站船在中站走到甲板左、右半区可指定相邻方向；长距离召回仍逐段实际航行。
- 修正首次试行中跳跃滞空和同高下船卡边；移动中按相对甲板位置约束落地，码头使用与旧云舟一致的抬唇。原有翼行及抵达后自主下船保留。天空岛使用共享树木、花草、风动和照明；观澜亭可进入，悬桥共用连续弧形支撑面。
- tsc、MINE=1 FAST=1 node tests/sky-network.mjs（5,749 帧）、FAST=1 node tests/sky-network.mjs（9,087 帧）及其天空实景重测（9,066 帧）通过，均由出生点正常键盘操控，不启飞或传送；检查跳跃、乘坐、途中保存的安全泊位和双向返回。详见 checks/s2x/routes.txt。下一步继续召回/重载、交通外观、更新包及核心交付；真机未测。

### 2026-12-13 · S2-X 3 / 中站召回修复
- 新增 tests/transit-cases.mjs 定点压力检查。首次实测发现天衡港召回至浮光港时，旧直线斜切候船位置并推移角色约两米；修正为沿码头外法线离泊与进港的曲线，仍由同一运动学刚体连续支撑。
- 复测九站共 11 次召回、行驶中重复输入、跨两段而不抄近路、开关星图、缆车后半程重载到山站、五层按钮及已发现站点传送通过。修复后从出生点不启飞不传送再次往返天空（9,084 帧）。旧分层恢复、旧双庭包安装/卸载、沉水重载亦通过，见 checks/s2x/transit.txt。下一步 0.3.4 核心及可选数据包。

### 2026-12-13 · S2-X 4 / 0.3.4 Build 9 与朝露西庭
- 上一版 98d41e0。调整悬桥端部坡度、天空图范围、索道吊臂与船舷。新增协议 1 可选包 windstars.aurora-garden；Build 8 原解析器和既有包可同时识别。Build 9 激活西庭实体连桥；移除包时若人正在桥上，则回到永久花园，而不是落入虚空。核心地图无需附加包。
- 通过 npm run build、packs、test:protocol、test:storage、audit:models；浏览器三段无飞行无传送实测分别为地底 15,124、矿梯 5,743、空运 9,072 模拟帧。另测召回、桥上存档/重载、实物存档文件导入导出、卸载回退与成品离线加载，见 checks/s2x/pack.txt。
- Android 另包名体验版校验通过。原包名只生成已对齐未签名候选，不可直接安装，必须由原签名持有人本地完成签名；没有读取或提交签名密钥。Android 真机安装、原应用覆盖升级尚未验证。下一步整理截图、回归清单、签名核验与交接。

### 2026-12-13 · S2-X 5 / 全程无传送闭环、照片与离线签名套件
- 核心仍为 060de45（Build 9）。将分段测试共用的行走与乘坐动作提取至 tests/network-stages.mjs，新增 tests/grand-tour.mjs。单页单次出生连续 32,682 个 60 Hz 物理步经过五层、矿区环路、干路、暗河、矿梯、索道、天空平台和三站云舟后返回出生点，最终 XZ 误差约 6 厘米。全程不启飞、不传送、不重载。此为模拟时长，非真机帧率。
- tests/s2x-photo.mjs 经正式拍照功能与 WebGL 缓冲区记录 12 个独立取景点；使用定位夹具，不代替连续通行证据。检查新增包的本地签名测试目录和数据下载、续传、无效签名拒绝。见 checks/s2x/grand-tour.txt。
- android/S2X_SIGNING.md 与 sign-upgrade.mjs 供原签名持有人离线使用。临时错误证书负测已验证拒绝输出，不携带任何密钥。下一步汇总分层存取与兼容回归；原签覆盖和手机验收仍未执行。

### 2026-12-13 · S2-X 6 / 交接
- 代码核心 060de45，闭环验收 737eda4。五层存取额外覆盖矿梯与地空升降四个叠层泊点、琉璃暗河实游穿幕重载、非法层号及与顶壁相交的虚假坐标拒绝。旧存档迁移、包间隔离、编辑器、原云舟、旧湖及两种离线装卸回归通过。详见 docs/S2X_RELEASE.md 及 checks/s2x。
- 已生成并校验 Web、独立包名 Android 体验版、原包名未签名套件、朝露西庭与实测证据包。未签发原版同签名包，未运行 Android 真机，不将浏览器结果视为手机性能。恢复点：先核对本分支 HEAD 与 checks/s2x/SHA256SUMS.txt；原签持有人在本地核验后再做覆盖、导入导出与整段实走。未合并其他分支。

### 2026-12-13 · S2-X 缆车回修 1 / 建筑净空
- 用户反馈古镇索道起点穿屋。用 Build 9 基线复现：原坐标 [51,3.42,82] 停靠时，车顶与 [49,6.68,79] 既有建筑的旋转碰撞体重叠。原建筑保持不动；起点移到东侧开阔地 [59,7.7,80]，保留站点 ID 及原候车区存档落脚面。只清理新泊位与近端运行面内冲突杂物。
- 缆车及双线改用同一持平站口曲线。实测逐帧 Rapier 外廓扫描上、下各 1,163 步无环境碰撞，并从出生徒步登站、空运往返 9,730 步，未用飞行/传送，见 checks/s2x/cable-clearance.txt。接下来实现车门、互锁、牵引齿轮和站台信号；这一节点未发布新 APK。

### 2026-12-13 · S2-X 缆车回修 2 / 车门、联锁及牵引
- 低站建筑净空 b9c5543。新增两端物理滑门和车身侧壁；仅靠稳站的一侧开启，人在门槛上会在移动前取消发车并重开。上下站门闩、站台安全横栏和交互状态联锁，车内站稳关门后发车，停稳再开门。各向用同一连续缆线，运行斜坡采用积分缓启/巡航/缓停，双绳滚轮、站架齿轮与灯色随实际位移/方向变化。
- 真玩家键盘登车、封闭门不可通过、门槛重开、加减速、往返照明/机械、重复交互、行中起跳与断点重载通过。全车外廓逐帧 1,423 上行 + 1,423 下行零碰撞，五层 33,827步闭环、无飞行传送重载。见 checks/s2x/cable-interlock.txt。下一步打包 0.3.5 / Build 10，保留两个旧应用。

### 2026-12-13 · S2-X 缆车回修 3 / Build 10
- 机械回修 e01f5f6；0.3.5 并装版安卓识别名 art.windstars.realm.s2x.cablefix，签名、清单、资源逐字节与 Web 一致性见 checks/s2x/cable-build.txt。原包及 Build 9 互不覆盖，旧下载、内容包与存档保留。Build 9 临时签名未保留，不能在其上直接升级。用户可先导出、导入复核，保留备份后再自行移除旧体验版，或只试 Web，不主动卸载旧程序。
- 交接文档 docs/S2X_CABLE_B10.md，复验命令 npm run test:cable；照片脚本 tests/cable-views.mjs。仅索道范围，无需重新打内容包。Android 真机及原签名升级 NOT RUN，没有合并任何分支。
- Build 10 成品的断网重开、朝露西庭安装、重启保持及移除返回永久地图已通过。交付包括实测图九张与一段 8.83 秒游戏分段实录（两段之间剪接，段内原始 6fps 采样）；交付哈希见 checks/s2x/cable-build.txt。

### 2026-12-13 · S4-W / 01 · W01/W03 字段及重力基准（独立分支）
- 基线：远端 feature/s2x-connected-network@68db6691db6324bb4cae04149b0cb4a4a49157a2 (Build 10)，树 6753fc3b2d2da0fbb36371ed99cfb9c653e48392。handoff/ai-resources@ed887664 的 CODEX_START_HERE / PROJECT_STATUS 仍记录 Build 8，未作为源码。独立 S3-E@1458b96d、E09@c77bd9bd 核对时未合并；未发现 C03 命名分支，不代写游泳、潜水或骨骼。原作衔接点是 traversal/swim.ts Water.current。
- src/cartography/water/{network.json,schema,field,map}：八个水域，含同 XZ 多层隔离、实测地形/矿廊床面、流向、坡度、弯道、绕墩、风、入湖衰减及瀑布受水区。node tests/s4-field.mjs、tsc --noEmit 通过；原始结果 checks/s4/field.txt。当前仅数据和计算，尚非画面或交互验收。
- CHROMIUM=/tmp/chromium OUT=../evidence/s4water/before node tests/s4-views.mjs：基线真实 WebGL 高画质固定机位六张，见 checks/s4/before.json 和 before.sha256。测试定位并非连续实走。其余 W02/W04–10 待测，Android NOT RUN。恢复从 src/art.ts 旧圆柱瀑布改造起，保持旧随机数序列及上升气流功能。不改发布渠道、内容协议或玩家数据。

### 2026-12-13 · S4-W / 02 · 天空岛星雨悬瀑
- 接 845d05fde214afb8f387fdf68151e83b820c88c4。移除原 36m 圆柱与螺旋线，保持随机序列、上升气流、角色控制、旧存档不动。浮泉→溪床→崖口→多股曲面与岩壁分束→雾滴和泡沫→下泄；重力飞行时间参数、简化岩体分流，不是全流体仿真。复用已审 qtn:nature:Rock_Medium_1、原场景、Rapier、风速和音频总线。
- CHROMIUM=/tmp/chromium node tests/s4-falls.mjs 通过，checks/s4/falls.txt：射线击中岩体、四档预算 112/256/512/768、近/远 7452/600 三角形、遮挡低通 880 Hz、水下 490 Hz；仅滤波参数，未声学实录。四次真实 WebGL 高画质相机与 Build 10 同位，见 checks/s4/w02-cameras.json、w02.sha256。主机 tsc --noEmit PASS。
- 恢复：在现有 60 Hz Adventure→Traversal Water.current→Rapier.move 接入 W04，后续水下光学、生态、洞穴、编辑器、回归与视频仍待做。Android NOT RUN。

### 2026-12-13 · S4-W / 03 · W04 接入
- 接 73ac8ae3f8d9e3e16bd4619892e0da12eb36f0f2。统一采样取代旧地表/地湖分支，原 Traversal.step→commit 与 Rapier 60 Hz 照常执行；未更换 C02 游泳算法/骨骼。相对水速推进、按密度物体浮力和阻力、冲击区限速与逃离、入水/出水/划水/潜泳水纹、潜水镜头和旧槽位水下定位。
- tsc --noEmit；CHROMIUM=/tmp/chromium node tests/s4-motion.mjs 通过：定点场景顺逆流、自由漂移、冲击区离开、湖底接触、重新上浮、Rapier 木箱回浮和水下保存重载，见 checks/s4/motion.txt。第一次木箱仅观测 95 步，尚在上升；增加 265 步确认稳定，未改物理。独立 FAST=1 CHROMIUM=/tmp/chromium node tests/grand-tour.mjs 五层旧环线 33857 步、984 步游泳，期间未用定位、飞行、重载，见 checks/s4/grand.txt。
- 下一步 W05 地表流场着色与水下光学、W06 生态、W07 洞穴、W08 制作工具、W09–10 回归及演示。C03 另分支与 Android 真机未验证。没有变更存档格式或覆盖玩家数据。

### 2026-12-13 · S4-W / 04 · W05 水下光学
- 接 4cc05349bbca0b41714cd01eb023ee0acf302e9a。既有水面材质复用原反射/折射缓冲；GPU 取 256² RGBA8 水流图做局部平流、扰动及浑浊度，沿岸色素湿润，水下深度吸收、焦散、上视折射窗、分级光束和悬浮物。复用原太阳、半球光、雾和相机，未增加渲染循环。夜镜地湖、琉璃暗河、辉晶浅溪床面与渲染改取同一数据，浅溪中心在米格间作线性插值。
- CHROMIUM=/tmp/chromium node tests/s4-optics.mjs 通过（实际 WebGL 水下低档绘制、连续过水、四档预算及地湖分离）；node tests/s4-field.mjs、CHROMIUM=/tmp/chromium node tests/spring.mjs、tsc --noEmit 通过。初始高档着色器漏声明 rain，已修复并重抓高档画面，未采用错误画面。checks/s4/{optics,spring}.txt。完整多画质性能与正式截图稍后复测。
- 下一步 W06 水下植被和鱼群，W07 洞穴/遗迹，W08–10 工具、性能、演示。Android 真机未测。

### 2026-12-13 · S4-W / 05 · W06 水域生态与桥墩
- 接 df2e839b2c03e9fa12e707111997758382f5bfff。11 处生态点按稳定 ID 和种子生产；原生银鳞鱼、灯翼鳐、藻丛、受局部流场与深度影响的水草。E09 没有通过审核的鱼/藻模型，石块复用已审 qtn:nature:Rock_Medium_3。旧桥墩按实物尺寸补 Rapier 实体，鱼群转向、邻域避让、沿床限界、距离分级和休眠。没有第二套游戏循环。
- CHROMIUM=/tmp/chromium node tests/s4-ecology.mjs 通过，各区 11 秒，152 条鱼/鳐、663 个植被簇，桥墩实测迎面回避；原始 checks/s4/ecology.txt。高档 07-lake/08-surface/09-bed/06-river WebGL 绘制无控制台错误；tsc --noEmit 通过。测试定点定位不算路线通过。
- 下一步 W07 浅滩至深槽、遗迹拱门和双口岩洞；之后重验生态防穿、W08 制作工具与 W09–10 演示。真机未测。

### 2026-12-13 · S4-W / 06 · W07 连续双环
- 接 67741f3603648d5126bd3334b323d6bf87c6b7e3。本来镜月湖与暗河不相通；本次分别在两处扩建，不冒充一个连通水槽。镜月湖旧水面之下：地形/碰撞共用下切峡谷、沉钟星仪、双侧贯通的三维浮灯岩廊与仰星出口。暗河以旧网格单元扩建回光密道、蓝萤庭及两个开口。复用现有五层/存档，附加 7 个稳定 ID、潜水提示及深度；鱼群额外检测 Rapier 障碍球。
- tsc --noEmit、node tests/s4-field.mjs、CHROMIUM=/tmp/chromium node tests/s4-ecology.mjs（13 区、167 尾、746 株，逐步验证无越界）、node tests/s4-dive.mjs（新档从出生点无传送/飞行/重载完成湖泊及地下双环，14,666 步、3,688 游泳步、7/7 地标；上浮遇拱顶停在 Y=-6.443）、FAST=1 node tests/grand-tour.mjs（原五层及交通环线 33,854 步）通过。日志见 checks/s4/{field,ecology,dive,grand}.txt。
- 继续 W08 结构化编辑与试走、W09 多档预算、W10 视频与旧包回归。W07 截图用 tests/s4-views.mjs 固定镜位，实走另证。未合并任何开发分支，未动 Android 包或玩家存档。

### 2026-12-13 · S4-W / 07 · V0.4.0 集成前冻结
- 运行时冻结于 aedd7b35e544c9b9290aff6f557e0743502d573f。此提交只含验收工具、证据和交接；未合并、未替代正式版本。详见 docs/S4_W_FREEZE.md。
- PASS：npm run build、test:protocol、test:storage、S2X=1 test:offline；6 对同机位前后照片、14 张最终图、流场采样图、224 帧实录（其中 123 帧连续游过拱洞），实际 WebGL 三档各两机位短采样。对应 checks/s4/{release,film,bench}.txt。独立 Web 包 21 文件另解压并在本机逐项核验。桌面软件渲染不可作为手机性能。
- NOT RUN：W08 工坊生产与导出、C03 合成、Android 真机/签名包、包含全部分支的 V0.4.0。按冻结要求未交付未验证的水域编辑草稿。下一步仅在明确允许的集成分支解决 C03 运动态/波纹与地形优先级，复测原交通、双环、存档和真机。
