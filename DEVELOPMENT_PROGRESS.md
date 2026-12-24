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

### 2026-12-13 · V0.4.0 G0 / 独立集成起点
- 分支 feature/v040-integration；直接基于 S2-X Build 10 远端 68db6691db6324bb4cae04149b0cb4a4a49157a2，树 6753fc3b2d2da0fbb36371ed99cfb9c653e48392。预审、分叉及 WIP 冻结清单见 docs/V040_PREINTEGRATION.md。此阶段只增加记录，不改变核心。
- 隔离基线重建：Node 24.24.0 / Chromium 软件 WebGL；构建、存档和协议、五层连续 33,827 步无飞行传送重载、缆车门与净空双向 1,423 步、交通召回和中途恢复、月脉双庭与朝露西庭共存、西桥实走、浏览器文件导入导出、卸包回永久庭园均通过。命令与原始结果见 checks/v040/G0-build10.txt。桌面浏览器不代表 Android 真机。
- 下一步：G1 合流 47fb6c2 / 30f23cc 的工坊，保留 Build 10 机械与旧地形。内容 ABI 继续严格按 0.3.5；发布版号稍后单列升级。未改 main / develop，尚非交付版。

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

### S3-E 工坊扩展 A · 依赖核对与数据边界
从工坊 6b3a51c 继续。handoff ed88766；核对 network 68db669、C03 096ffd7，仅参考。E09 5bd51a8 只取面板、预览、目录附表、索引及打包工具，registry 与数据主表同源；S4-W 73ac8ae 只取 schema.ts 到 studio/forge/water-api1.ts。previewWater 与区域同界且不进 District。检查 checks/s3e/production 下 catalog、forge；tsc 通过。下一步接入双入口及实走。

### S3-E 06 · 共享编辑动作与试走导出
628fdcb 后增加 forge edit / export、道路接驳提示、批量模型锁定及局部换种子。AI 使用 jade-edit.json 在东侧抬高地形、生成五组花、放置木箱；栖灯谷 9,150 步、三乘一次召回、五处恢复与重载通过。64/64 地形吻合，36 未测、3 处上方遮挡。详见 checks/s3e/production/ai.txt 和 edit.txt。开发导出需本次真实试走，E09 仅打包引用和 LOD，不替换游戏核心。下一步接入本机界面并独立对照。

### 2026-12-13 · V0.4.0 G1 / 工坊双分叉合流
- 继 G0 6c522b58ab423523fd9bdbd2f2f4011589f1536e。以两支共同起点 82b0d54 为界，从 47fb6c2 接入工坊与生产门禁/启动器，从 30f23cc 接入批量、道路连通、水域预览与增量复验。地形预留合并 Build 10 的 cablePlaza 与局部设计 cleared，保留索道和原路网。工坊共用基线已含 37 个 E09 文件，不叠加资源副本。
- 解决同名 export 的静默遮蔽：最多两参走完整全区验收；三参兼容旧流程并明确别名 produce，只作新试走审阅和 E09 子集。首次负测发现多参错误在路径错误之后，已先校验参数再查路径。拒绝覆盖已有编辑结果和向受保护目录输出。教程 docs/V040_STUDIO.md。
- checks/v040/G1-*.txt：构建、14 笔刷、6 路径、局部重编、批量锁定/重生成/撤销、浏览器面板与隔离试走、原 77 / 改 83 实例区域各 9,153 步、14 种坏票据和 5 种不安全包拒绝、全 21 文件离线启动器及篡改拒绝、正式网页普通和隔离开局/断网重载/望灯台安装卸载/原档隔离通过；索道各向 1,423 步无碰撞。64/64 地形命中一致，另 3 处遮挡和 36 处未测，不代表所有地形通过。
- 下一步 G2 核验统一资源目录、稳定 ID 与按需构建；未验证 WIP 不并入运行时。本阶段不是整合后的 0.4.0 发布包，未测安卓真机。

### 2026-12-13 · V0.4.0 G2 / 单一 E09 资源入口
- 继 G1 1129a6fafa3835269a7f22f86786b06ddcb882bf。比对 E09 63cf17e03bc7e593bbd5b61fd004cf57e3f2f80c 的 37 项：均已存在且逐 blob 一致，不再叠加。择取本地工坊草稿中有独立验收价值的 assetQuery、稳定 ID，再补齐直接模型要素归一与结构模板误用拒绝；保留同一个 compiler 和 E09 注册表。其余草稿与未测拍摄不作为发行输入。
- checks/v040/G2-*.txt：原包 68+176 模型 CC0、CRC、SHA、依赖、缩略图，15 通过准入；浏览器候选只能预览。名称和稳定 ID 的增量地区哈希相等，三份数据在浏览器和 AI 侧结果逐字节相同。77 实例 / 51 LOD / 57 实体及筛选后 83 实例 / 51 LOD / 58 实体经 Three.js 和 Rapier 复核；单区子集 6,864,656 B，重复构建增量资源 0 B。五个核心美术哈希不变，候选和开发库存未进发行。
- 下阶段 G3 只接入 C03，保留此前的站口、构建级别和原存储；再接 S4。真机、最终全量验收仍待完成。

### 2026-12-13 · C03-01/02/06/07 角色骨架、地面与载具参考系
- feature/c03-character-motion 从 S2-X e01f5f6 建立，清单 0.3.4 / 9 已含车门和净空回修。恢复文档 ed88766，未合并并行分支。原版五层闭环复跑 33,791 步见 checks/c03/baseline-tour.txt。
- 保留原角色、28 动作与 C01 WingRig。新增碰撞后位移观测、同一 mixer 的多动作权重、躯干与双腿分层、支撑相足锁及坡度 IK、起跳/落地、攀爬与自动跨阶抬脚。载具只读取原有承载位移。资源和骨架说明见 docs/C03.md。
- npm run audit:models、tsc --noEmit、node tests/c03.mjs 通过，见 checks/c03/{rig,ground}.txt。平面着地相单脚平均每步偏移 1.58 / 3.53 / 2.25 mm，不能外推至楼梯。原版对照采集中。下一步 src/animation、src/traversal/swim.ts 实现水中全身姿态，复测暗河及载具。未验收画质、真机。

### 2026-12-13 · C03-03/04 水面和潜泳
- 继 695f4b2。按物理子步驱动划水与推进、阻尼和短暂悬停，加入水面与潜泳分层、髋部支点、入水/尾流/音效和水下镜头。保留原 swim 主状态与碰撞控制。
- 首测发现旧湖深水跳跃和上浮冲过水面，修改深水上升及最终上升速度后 node tests/c03.mjs 通过 17 项，见 checks/c03/water.txt。旧 C02 数学 19 项通过，新增 10/30/60/120 Hz 水中积分两项通过，见 substeps.txt。后续微调了漂浮舒展、离岸状态及按键文案，须在最终构建复跑。
- 恢复 src/character.ts、src/animation/wings.ts。下一步飞行，五层全程与双向交通、画面对照和 Android 待验。

### 2026-12-13 · C03-05/06 飞行、承载和运动验证
- 继 096ffd7。未修改 C02 动力飞行或滑翔方程。根据空速、升降速度、加速度和近地距离控制翼骨、髋部、头和四肢。测试场加入原矿梯、缆车和云舟甲板的足锁与跳跃。复核远端 68db669 已发布 0.3.5 Build 10，较 e01f5f6 的 src 仅变更 core/protocol.ts 的 CORE 版本，C03 保持独立原基线。
- 构建通过。node tests/c03-math.mjs 23 项、node tests/c03.mjs 29 项通过，含翼频、俯冲 −14.76 m/s、回升、滑翔、收翼落地与甲板相对锁足。首次并行 Chromium 导航超时，放宽 C03 导航时间后实跑通过。新水阻五层闭环 33,935 步，未飞行传送重载；原协议 20、存储 21、Rapier 5 项通过。见 checks/c03。
- 继续验证原 test:s2x、对比实拍画面和独立 Android 交付。恢复位置 tests/c03-capture.mjs、android/build.sh。设备端尚未验收。

### 2026-12-13 · C03-02 补验跨阶与攀顶
- 继 e627d98。真实 Rapier 27 cm 台阶的上抬事件很短，初测抬脚权重峰值仅 0.050。现在保留 0.29 s 跨阶曲线，屈膝配合压髋和平衡手臂；攀爬释放后需实际向前移动才触发 0.34 s 侧身收膝翻上动作。未改变原可通过高度或墙体碰撞。
- node tests/c03-obstacles.mjs 通过，27 cm 峰值 0.999，79 cm 墙体触发 climb → mantle，均移动到另一侧。node tests/f01-stairs.mjs 原驿站三次上下楼通过。见 checks/c03/{obstacles,stairs}.txt。下一步重新打包、复核原交通和画布对比，真机未测。

### 2026-12-13 · C03-08 独立测试版与最终构建
- 运行时代码 2088448。npm run build 通过，离线壳 a9e1f4882a13450a。npm run test:c03 通过原 C02 数学 19、新数学 4、台阶与矮墙场地和 29 个宿主断言。见 checks/c03/complete.txt。浏览器测试可选 WS_NAV_TIMEOUT 指定导航等待上限，不修改原断言。
- Android SDK 35.0.0、Platform 35、ECJ 3.39.0。WS_PREVIEW=c03 以独立 art.windstars.realm.c03 签名，v2/v3 与 zipalign 通过。未使用原签名，原 art.windstars.realm 包单独对齐未签名。两份 APK 和 Web ZIP 的 21 个核心文件与 dist 逐字节一致，见 checks/c03/android.txt、SHA256SUMS.txt。Android 真机未测，不能覆盖升级旧应用。
- 继续 tests/c03-capture.mjs 的 e01f5f6 / e627d98 画面对照及原 S2-X 回归收尾。软件渲染并发时部分导航超过默认 60 秒，单独加长加载等待复跑。

### 2026-12-13 · C03-08 画面对照和回归收尾
- 继 e1b1bec。原版 e01f5f6 和 C03 e627d98 的实际游戏画布各采样 166 帧，12 Hz 无声对照视频 13.83 秒，解码通过。18 组原帧见 checks/c03/compare.md，逐帧状态和观察见 docs/C03.md。2088448 的跨阶和攀顶已独立测过，未录入这段视频。
- S2-X 矿道、双向暗河、天空交通、缆车中断恢复和地图通过。首次 60 秒导航超时的 aurora、cable-interlock 以 WS_NAV_TIMEOUT=180000 单独复跑成功，含存档导入导出、两代包共存、卸载回退和双向车门联锁。原 presentation 通过。见 checks/c03/{s2x,cable,presentation}.txt。
- 恢复到 feature/c03-character-motion 分支头，先 git status -sb 和 git log -5 --oneline，按 docs/C03.md 复验。未合并其他分支。下一步安卓真机检查水线、长发与翼面遮挡、楼梯脚底和触控帧率。原签名缺失，保留原应用及其存档。美术质量待实机评审。

### 2026-12-13 · V0.4.0 G3 / C03 角色与 Build 10 合流
- 上一检查点 8f3d138e21a4c7419498c63749d30e3b4a9eef13。引入 c5ae8c4387846a25777d0b416d03359a37524a73 的角色、骨骼、泳姿、翼面、接触与测试，同时保留工坊工具和 Build 10 打包路径；未使用旧 C03 签名脚本。上文各专项记录为历史证据，不代表最终发布的复测。
- 本次构建、C03 数学/台阶与攀爬/宿主运动、Traversal、声画、缆车净空和双向门锁通过；五层同局 33,914 步无飞行、瞬移和重载，游泳 1,118 步。原暗河往返、六个实际存档刷新落点（包括 Build 9 站台）、错误层拒绝、存储回滚和旧档迁移通过。原始日志见 checks/v040/G3-{motion,restore}.txt。
- 下一步 G4：把角色运动的水位、流场、涟漪和镜头水下判定改用 S4 权威数据，重测两条水路和全程探索，再做版本兼容与交付。尚未做真机验收。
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

### 2026-12-13 · V0.4.0 G4 / S4-W × C03 × 工坊
- 从 2a34f2278e2e93a4b66cc4f70bb9becb1f8441dd 合入 ae093aba266da54d71cf564875d498aec1b9ca71；沿用 S4 的水柱、C03 的同一 Traversal 及原始角色运动。去除重复回弹、涟漪和角色侧二次水下雾；地图、谷地、地形和新旧水路均保留。工坊改用唯一 API 1 解析器和实际流场、瀑布、生态算法；保留预览与发布隔离。详见 docs/V040_WATER.md。
- 必要回归已实跑：五层 33,935 步；水下双环累计 14,708 步，发现七个地标；缆车上下行及门锁、六点重载、人物动作、原暗河、瀑布碰撞、鱼群避障、四档光学通过。单控制器动态审查 338 步 / 309 次游泳 / 4 次划水事件 / 1 份水纹池。工坊 UI/CLI 勘测 SHA 相同，工程导出、撤销、重做及试走隔离通过。见 checks/v040/G4-*.txt。
- 恢复从本检查点开始做 G5 的 0.4.0 外壳和明确的协议 1 兼容能力、旧内容及真实存档迁移、最终核心构建。尚未作 Android 真机验收；水域草稿仅限勘测预览，未经核心复验不得进入协议 1。

### 2026-12-13 · V0.4.0 G5 / Build 11 兼容闸门与候选打包
- 继 cc17b27a7d2c2d09bbe666cdf365c14991cc1ce8。应用 0.4.0、协议 1 的单一 ABI 0.3.5。包头、基座依赖、远端目录同一规则；不扩张通用版本或权限。五个真实旧包与 Build 10 桥上存档、19 个拒绝用例、云港更新回退保护、存储及可信目录通过。
- 首次发行因两个开发侧石材 ID 被拒；修复时并行旧试走作废，未沿用票据。正式候选 fresh trial、导出、构建、静态安全检查、APK 独立签名与 ZIP 启动器验证通过。21 个 Web 游戏文件与 APK 一致，清单摘要 fb429968a29322ba70d9c5e0fa1144c74a7b24c04382357e88cf90e01ca75dfc。详细结果见 docs/V040_RELEASE.md、checks/v040/G5-*。
- 后续 G6：在同一候选上进行正式版黑盒、同源升级、带栖灯谷的数据回归及实拍记录；完成最后交接后等待玩家验收。此记录不是 Android 实机验证或正式发布授权。

### 2026-12-13 · V0.4.0 G6 / 集成收尾，只补交接与实测

- 运行冻结点为 GitHub G5 10111558dbf72da024021cc2b3ab96eaa049d788；本次不改构建输入、运行时或发布制品。接手请先读 [V040_FINAL_HANDOFF.md](docs/V040_FINAL_HANDOFF.md)，核对 checks/v040/G6-SHA256SUMS.txt 和当前 SHA。
- 复验：带完整栖灯谷输入的独立副本五层 33,941 步、双水环累计 14,708 步，七处地标；相同构建的正式 Web 黑盒与离线安装卸载、原版存档/内容包、同源 B10 → B11 实际离线壳自然切换与断网重启通过。第一次同源测试未正确等待激活已记录失败；修正测试脚本后复测，无重签或重建。另完成源包解压及重验、三档软件渲染读回和 276 帧游戏录像校验。
- 仍须 Android 真机验收、剩余遮挡和未采样地形手测。先保留原应用与备份，使用独立体验版。等待玩家确认，未合并 main/develop。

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

### 2026-12-13 · S6-B / 04 · 两段西线旧干廊独立试样，可通过工坊改参
- 分支 feature/s6b-underground-world，前一远端断点 8b06f707cec050fe8d4c3554bb8aca8e2496610a。未合并。
- 只在西线原辉晶洞窟/沉钟遗迹 2×3.7m 高位墙面施工，天然层岩和废弃支护有不同真实形态。3019 旧合法+965 负例、地板射线与旧 mesh 禁用逐缓冲区 SHA 都保留，最大 0.08133 μm；1796 实际 Three / Rapier 面一致。1397 步/0游泳往返、真实切换重载；四个旧坐标另验证冻结旧版同一首物理帧与落地。四对旧/新镜头元数据逐字节一致；Studio 实测换模板、撤销重做与游戏哈希一致。可交付工程数据 4733dae48...，ROM/水/更新协议/签名未变；栖灯谷9162步未受影响。本次只交付两处干区，未去湿区、井或L-2。

### 2026-12-13 · S6-B / 05 · 西线首批离线复验、双包校验与恢复位置
- 分支 feature/s6b-underground-world，前一远端断点 060190127835dc8aa18a32ec49898b57111ee711。未合并。
- 封存两段西线干廊审图与 Web。程序源仍为 060190127835dc8aa18a32ec49898b57111ee711，后续只新增可操作 README、精确入口测试及证据。Web 21/21 文件从 ZIP 解包真实离线重载，正常入口仍风语草原、不读无效编辑器输入，原存档保护、不多装 Android；四对照片 393px/1280px 独立离线读取。两包 SHA256、实际测试与下一恢复位置见 checks/s6b/SHA256SUMS.txt，未合并、其他区域等待审核。

### 2026-12-13 · S6-B / 06 · 源码包重解压后通过整套原位验收
- 分支 feature/s6b-underground-world，前一远端断点 0190a62f3e92804193e194098134fa7245bb3c84。未合并。
- 0190a62 树打包的 641 个 Git 源文件逐项验签，额外六个场景资产与独立 Web SHA 同；源码包 SHA256 6862a9a3a0f27a35067282385c9921b1cbd23c35db254244ee278edd187af9f2。新解压程序代码独立生成西线规范数据 4733dae4…/文件 bd293bca…，浏览器重新通过 3019 合法、965 负例、地板/碰撞/禁用完整壳哈希。此进度只补补充交付证明与干净环境启动说明；已交付的三包和程序未改，不升级正式世界。

### 2026-12-13 · S6-B / 07 · 首批西线真实连续走查与最终复验清单
- 分支 feature/s6b-underground-world，前一远端断点 3ef2388668846111c0e00629db7652bfa9cb35ce。未合并。
- 将已通过西线试样录为 213 个真实帧、20 fps、10.65 秒的无声 MP4，步行从辉晶洞窟至沉钟遗迹，末尾自然转镜。路径及每帧验证未瞬移、未下潜、未飞行、未剪辑；全片实际解码并核看三段帧。哈希 5269e9d3b3705508dfa0c63d9cf7a7a08423ab5cf97ba1f8efacc2c1f3a6115f。仅证据/复现工具/文档更新，三个已交 ZIP 未更动。未扩到湿区、井、深层或正式地图；等待下一范围审核。

### 2026-12-13 · S6-B / 修正西线干廊的顶壁穿帮与粗模表面
- 分支 feature/s6b-underground-world，前一远端断点 65d814ea82b859d28720ca26e2e8c77d75ec8131。未合并。
- 第二轮仅为选中的西线 `laminated-v1` 隔离试样修正透入封闭旧顶的湖面片元，并连续处理顶与左右岩面。未改变原顶、地面、边壁碰撞、站点、存档或湿区系统。独立真 WebGL/Rapier 与封存西线 V1：1507 顶/地探针、6576 侧壁射线、30825 水域采样及原顶/侧各 mesh 摘要一致；实际旧湖及东水路 14714 步，保存隔离。工坊实际切换与撤销通过，规范编译摘要 d35c5efb0230ec5716c307c3d48e4824490692d689c2a1b5be94b0afd098302c；详见 docs/S6B_WEST_RIM.md。新一批区域暂停，正式游戏、APK 均不启用；下面单独准备可复验的离线样板和实录。

### 2026-12-13 · S6-B / A 干层真实岩壳扩建通过原位门禁
- 分支 feature/s6b-underground-world，前一远端断点 42d07fa7e8f09686bab3be01f39990a2c0b123c2。未合并。
- 沉星阶道、潮汐祭场与密殿东廊共 824 格共享 Studio/原世界数据的真实双侧及顶部岩壳；不改原坡面、拓扑、灯位、交通、水体与存档。31209 原合法（0 m 新位移）、4312 旧负例、6660 接触（下部≤0.477 µm，1 条仅上部轮廓变化）、16890 湿/干采样、3961 双层物理步以及 7 次旧格式真实重载全部通过，默认不启用。主壳 +1584 面、199 draw calls 不增、无新碰撞体。三组同机位游戏帧，记录见 docs/S6B_A_DRY.md 与 checks/s6b/A-*。下一批 B 天然干区，保持悬瀑水边和矿梯扫掠体。尚未正式地图发布，无 APK/自动合并。

### 2026-12-13 · S6-B / B 天然洞室和蕨林原斜井通过门禁
- 分支 feature/s6b-underground-world，前一远端断点 dca6f54db4a0a4b8f9f82e5da0e0b63164b592c2。未合并。
- 悬瀑望台与蕨林斜井合 222 格、37 处净空以上石垂，共用旧同源 Three/Rapier 壳，无新物件且不碰青铜矿梯或湿区。真实修正蕨林旧开放口看到的假全域湖片元（仅选中样板+实测干入口，真实水地图与物理不动）。7999 原合法 0 m 偏移、1227 负例、1620 旧射线高/低保护、4226 水样与原交通一致；4959 步干路双向、隔离端重载 0m、14711 步实游原湿路通过，三组同机位帧，工坊有效。文档 docs/S6B_B_KARST.md，检查 checks/s6b/B-*。另加的九例旧存档整页压力回放还在运行并另录，不影响当前已验收的实际两次路线与隔离恢复。下一批 C 先冻旧潜水体积、水帘和旧水位，仍无正式版、APK或合并。

### 2026-12-13 · S6-B / 补齐 B 原档重载及独立光学复核
- 分支 feature/s6b-underground-world，前一远端断点 60327facf0e582c147f4d462f44cf48b84f7717f。未合并。
- 9 个旧格式真实开页/重载通过，最大候选和原版差 3.823 µm；另从远端 60327fa 同树独立重新核对真实水面、遮挡镜头和 10878 个干底遮挡区采样，无任何实水被裁，37 悬挂岩、旧图和旧水深/流速未漂移。仅补 B 证据，不重新打包、改地图或主动升级水帘。

### 2026-12-13 · S6-B / C 水蚀岩面保持完整原潜水体积
- 分支 feature/s6b-underground-world，前一远端断点 98d580f86b1840229c4e6fe82f69041192dd526f。未合并。
- 琉璃暗河、回光密道、蓝萤庭 408 原格作旧水线矿蚀，上部真实曲壳 +424 面，改变的顶≥旧水位之上 2.60 m；低密道只变岩面。72,966 原判定无漂移（其中 42,406 旧可潜合法、14,460 旧湿负例），7,858 水场采样、3,060 旧接触，低面最大 0.477µm 数值差，旧水帘/流场/生态/交通/地形/保存均不改。14,705 步真实双水路通过、5 个旧格式真实重载全 0 m；三区同机位游戏帧。见 docs/S6B_C_EROSION.md 和 checks/s6b/C-*。D 只做原西线剩余段，挂瀑视觉复用待 D 后单独查验；正式与 APK 未启用。

### 2026-12-13 · S6-B / D 原西廊真岩壳及一款已批灯托真实验收
- 分支 feature/s6b-underground-world，前一远端断点 6454abffc63f1cddce0d4f2b5ea7a70dd1cd925e。未合并。
- 续造原西廊 4 段合 97.6m，母壳上部几何 +3110 面、旧 V2 两段网格不变；原 9570 合法位（6019 湿）0 m 差、4773 负例、4520 接触与 3955 原水场探针通过。不改物理底面、原湿体积、交通或存档。真实贯通 5036 步含 1759 游泳，原幕石表面拦截且可双向潜过，真实重载原槽保护。使用 M9 已独立批准的铁灯托一件，只带实名三原哈希 32791 B，无碰撞、灯或交互，按真壁 12mm 留缝及 3.278m 低位净空测过。新照片、脚本和诊断见 docs/S6B_D_WEST.md；未发布正式世界、无 APK。下一个为用户专门批准的悬瀑望台轻量 S4 视觉替换，保持实际水动力。

### 2026-12-13 · S6-B / F 悬瀑望台同管线水帘与合立候选
- 分支 feature/s6b-underground-world，前一远端断点 d81cee2b43c374ccdfc0bdc7b329256db05342fe。未合并。
- 悬瀑望台原 3.8×6 m 蓝片替换为同 S4 渲染管线的 1.70 m 视觉附崖水帘（低中高 56/482/482 三角和 0/12/24 雾点；洞外 0；无新水体、流力或碰撞）。同位真图及干路 4,959 步和两个旧湿回路验收，F 数据 b984c12a…。五批合立数据 b4e220f7…通过 33,914 步五层全路和旧西夜镜湖双向潜水。D 灯托保留实际 UV/纹理，独立动态祖先排除合批；41m 显-隐-显实测。下一断点：少量正式 M13 干 L-1 陈设、共享工坊入口文档、最终独立归档复核；未触动正式地图、旧档、APK 或合并。

### 2026-12-13 · S6-B / 导航 MVP · 正式 B14 隔离分支
- 继承正式独立线 B14 `84d54b3` 原地图。原五层图增加固定地点步行导航，旧观景传送拆成明确入口；复用场景坐标、原实体斜坡与矿梯。把干路主线、回环、观景返程、步行出口和可选潜水分别标清。原地图、可达空间、签名/包名、存档格式、水面和灯未改。
- 可关闭岔口路牌，远处不绘制；默认助手不是自动寻路/移动。实现、边界与复验入口见 `docs/S6B_WAYFINDING.md`。本分支独立、不合并、不发布游戏包。

## 潮汐接缝 · B14 视觉增量

- 独立 `feature/s6b-tide-hall-rock-continuity`，基线 `84d54b33bf254e543d3410ee3f645fe0f0e5928e`：完成用户 L−2 −26m 原视角直前旧蓝岩壁、壁脚与顶面接缝的限定材质收尾。未写 B14、未调整地图引导、无 APK。
- 真实 B14 Web 资产对拍，旧地面／环／柱／水／运输未变；33620 顶点及原 Rapier 网格五个数组同摘要，180/180 合法旧落点和 108/108 负样原判定、8 湿/岸点保持。低档 320→320 draws，双向无剪步行 127 帧，原两条潜水圈 4679、14714 物理帧均通过。
- 恢复：`docs/S6B_TIDE_HALL_FINISH.md`，`checks/s6b/tide-continuity/`，当前精确 SHA 查此分支 `git log -1` 后核 GitHub。下一步另做干区已批准陈设；正式上线及真机验收尚未执行。

### 旱矿边龛：接缝后的两件已审资产

- 同一隔离补景分支，在折光矿厅旧岩龛加棕陶瓶，在巡矿环线原高矿架加静置备用齿轮。未增加灯或碰撞，未触碰水路、导向、存档架构或现行 APK。M12/M13 精确对象缩小到 8 个引用文件，新增 45,407 B；未拉新模型。
- 原陶瓶试摆处判为旧合法足位，拒绝；仅将瓶移到同龛约 49.4 cm 外，通过同一实际旧物理的支承和全 footprint。两件联合启动实际加载，旱线往返 1,017 物理步通过、重启稳定脚点误差 0.047 mm，普通槽保持不变。
- 恢复点：`docs/S6B_TIDE_DRY_NOOKS.md` 与 `checks/s6b/tide-dry-nooks`。本提交是已验启动和物理/旧档断点；补充两处完整对拍证据另记。未合并、未发包、无 Android 真机验证。

### 2026-12-14 · 星图工坊连续生产 / B16 原矿区首批

- 以 B16 冻结线和实际验收的 G03/G04 为输入，独立 `feature/studio-continuous-world`。同一工坊入口把原沉星阶道人工剖面及悬瀑望台天然岩面组成两段，仅在既有旱壳内确定性过渡；没有改路网、水、交通、存档或素材闭包。保留所有原图与正式分支、APK 不动。
- 3,723 物理步和 6 个旧脚点，隔离试走重载 0.9 mm。553 B 组合，原同输入不重写，局部更新只变相应宿主；不报告不可观测的 Token。恢复点见 `docs/S6B_CONTINUOUS_FORGE.md` 及 `checks/studio-continuous/`。此批只验证生产方法，不代表整个地下区域美术已收尾。

## B18 联合候选
保留 B17 导航、G05/P1；合立 C06 剑体、四段、蓄力、下落及动作审查。

## 2026-12-14 · V01-F 01 / 溪风村湿版真实接缝
A R4 + C 参数化 S4 + D 地图独立试走：617a9f5 接入，2b74f9e 修复地图瓦片河心暗缝。2,973 步干岸往返、1,251 步独立水路、两档各 554 点地图与水场对位、旧图 11/11 画布一致。杉木里长线、汇口精确停留、岸线与远山美术 HOLD；W11、桥屋、全村和 Android NOT RUN。见 [分支、回执与重放命令](docs/V01_F_JOINT.md)。未改正式地图或出包。

## 2026-12-14 · V01-F 02 / 湿版旱路联合验收
在 F01 湿版 f0fc793 上复用 E 的本地 earth-v1 修复，保留原 21 步离地负例。按键+Rapier 5,613 步过界、主径、环径、双支、返回；双图各 24 路点、两档各 554 水点；同构建单独冷启误差 0.206 mm。旧画布 11/11，保留首帧 Y 时序差和触控重置失败记录。下一步独立实桥满岸承托和水道净空；房屋、全村、W11、Android 未验，发布关闭。[源码入口与复验](docs/V01_F_TRAILS.md)。

### V01-F03a · bank-truss-v1 · DEV · HOLD

Parent 265e1969. See tests/v01-f-bridge.mjs, tests/v01-f-bridge-host.mjs and
checks/v01-f/bridge. Regenerate F02 roads using docs/V01_F_TRAILS.md. With its
same V01_B24 and CHROMIUM, export V01_OUTPUT=.studio-build/f/bridge and run
node tests/v01-f-bridge.mjs, then node tests/v01-f-bridge-host.mjs.
Only new way cw-brook-span; remove it to recover the F02 district hash.
First geometry blocked: a two-node trace doubled back and toe lip >50 mm.
Revised static checks include 72 indexed load-path probes + 18 adverse cases.
B24 protection, tsc and test:forge passed. Initial attempt to compare raw
Rapier vertex allocations misclassified its vertex welding. Rechecked all
18,072 ordered triangle coordinates exactly against the rendered mesh, plus
1,014 terrain and 612 upward rays. All ten longitudinal crossings supported;
DO NOT ADMIT. Four side-pressure traversals triggered 16 auto-climb ticks,
345 air ticks. World map first probe occluded, swim stop missed in current.
Keep the failures; next correct the physical guard, its contact classification,
view test and steering; retest before any change of status. W11/Android NOT RUN.

### V01-F03b · bridge recovery · isolated only

Follow [V01_F_BRIDGE](docs/V01_F_BRIDGE.md) to reproduce the crossing and rejections.
F03a real side-pressure failure preserved at 0cd6ac7. DEV visible guard changes:
14 longitudinal and lateral traversals, 7,051 land / 638 independent swim ticks,
cold restore 0.0382 mm; 5,881-tick B24 meadow → trail → far abutment →
loop → meadow without warp. No change to B24, admissions or save contract.
Separate plot screen only, no houses in this trial. Old Jade approach,
spring/shoreline art and village release remain HOLD. Android/W11 NOT RUN.

### V01-F 04a — live footprint contract and river failure (DEV only)
F03 e829e2b with the same [District] 47f1c86b…, no new buildings yet.
After the F03 setup run node tests/v01-f-ground-trace.mjs (Three and
Rapier geometry probe, not game acceptance), node tests/v01-f-riparian.mjs
--before (pre-mask Chromium game, 510 keyboard steps to bridge). Receipts:
checks/v01-f/lots/. Both maps use a common DEV-only static plinth + step
projection guarded by render attachment, stable instance ID and 8-corner
Rapier agreement (2mm, 17 rejection/teardown cases). Real buildings NOT RUN.
One observed window of 9 loaded grass tiles: 14974 grass blade or stem
bases inside S4; 7872 in submitted ranges, not a count of visible pixels or
plants. HOLD; next reuse G6a to mask only terrestrial scatter in wet zones,
then combine the reviewed B/G candidates. B24 untouched, no save or APK.

### V01-F 04b — S4 dry-root mask, DEV terrain only
Keep G6a 0970598d1b6d4cdcba4b444e6cf780b1e1cff52b hooks byte-identical.
Same F03 [District], same 510 keyboard frames to the centre of the working
bridge. Browser rerun: node tests/v01-f-riparian.mjs; checks/v01-f/lots/
river-{before,after}.json. At this camera, wet blade/stem base samples
14974→0, in-range samples 7872→0, 25916 blades and 514 stems remain.
A second grid probe of static S4 inside the ring covers 5180 wet stations;
no legacy cuts over 1169 controls, no extra field calls on the repeated grid.
This is read-only vegetation exclusion, not shoreline art, hydraulic proof
or an Android benchmark. Old-map B24 geometry and storage untouched.

### V01-F04c：B06/G6b 原宿主联合装配
- 仅限 DEV。F03 桥版同一地形，B06 两户、G6b 单块 14 件试验小田同场启动，真实旧区未载入地形导致的农田埋深误判已复现并修正。38 份私有输入不入库。
- 重复装配、改地形拒绝，撤装回收 118 个碰撞体。详见 docs/V01_F_SETTLEMENT.md。下一项为旧图→两户→小田→桥→旧图整程、双地图像素和冷启验收；准入仍 HOLD，不发包。

### V01-F04d：两户、试验菜地、桥与旧图区连走
- 回退 F04c da49033。只取 B07 檐口修整，沿用 G6b 私有小田。Chromium + 宿主 Rapier 一次 15,072 tick / 545.77 m，旧区过界进两屋、触控开关和占位拒绝、菜地闭门阻挡及穿行、跨桥折返至旧区。另做两室冷启退出。三视图对实物，未画空地块。
- 实测和 15 项回执负例见 docs/V01_F_SETTLEMENT.md、checks/v01-f/lots/settlement.json。保留快划后立即点按、任意门阶存档、岸线美术、整村与 Android 等门禁。无正式地图或签发变更。

### V01-F04e：地表地图划动后短触
- 旧版 12 次漏 3 次，实际按下/松开而无 click。DEV 有效松开响应并去重，两轮 24/24 画面投影正确，另测 7 类输入及 10 步边界序列。撤掉 F04d 路线测试的等待。默认产物 20/20 SHA 不变，安卓真机 NOT RUN。回退 988a919。

### V01-F04f：联合场景的菜地纹理解码
- G9 同画面每批农田解码 21→5，27 个材质采样槽和 12 帧固定视图一致；两户另计 11 张，卸载所有权仍复核。暖缓存坏图、错误集合及实损响应被拒。未测真机帧时或内存。
- 15,072 tick + 两户冷启复测，保留 F04d 原始证据；新回执见 checks/v01-f/lots/{decode,replay}.json 及 docs/V01_F_SETTLEMENT.md。旧图 11 份画布像素、正式 20 个 Web 文件不变。G10 高差不足，继续留干槽。户门相机、正式准入 HOLD。回退 7da095b。

### V01-F04g：本地独立试走复现
- 只增开发验收入口（docs/V01_F_LOCAL.md），运行源码冻结 adf3c86。38 件私有输入校验，六类会话冲突均保留；真实触点摇杆过界折返 475 tick，终点约 0.060 m。保留等时往返误差 0.753 m 失败回执及 12 类篡改检查。正式准入 HOLD，Android NOT RUN。

### V01-F04h：B10 门槛与脚下实体接触复验（独立 DEV）
- 同一湿地两户+G9 主路径仍 15,072 tick。另跑 14,952 tick，192 帧四次门内外切换位移 ≤0.1641 m，正向直走峰值 0.4945 m；四次冷启偏差均不超 0.298 mm。两批都无柜，带柜掉位仍 HOLD。正常编译输出 20/20 文件不变。私有输入 38 件及 14 类反例核验，不改资产准入。见 docs/V01_F_THRESHOLD.md；回退 92c1a83。

### V01-F05a：私有生产构建入口（无签发）
- B10 路径 + B11 所有权 + G9 干槽继承，闭包 38 件，整体仍 HOLD。生产开关关闭时，F04h 默认输出 20/20，旧地区 Forge 输出 32/32 字节一致；显式开启后只做私有生产测试，复建两次 71/71 一致。无查询原生入口真实触摸从 x=240 越界折返，双室新上下文冷启与真实开门退出，B/G 缺件均阻断并不写档。见 docs/V01_F_PRIVATE.md，回退 f0e951f。Android/签发 NOT RUN，地图及田桥生产复核另计。

### U01：双线大世界增量联合候选（私有生产 Web）
- 基线 7a10d4b，运行时 e6de981。直接保留既有村庄、水道、大小地图、动作、地下精修及双线五站；只增崖壁岩土混合、47 处 82 簇低草及独立候选存储。精确来源、保留项和未合入原因见 checks/u01/composition.json。77 文件、20,850,933 B，68 个非打包资源原 SHA，增量 9,774 B；按模型 / 实例 / 文件分列见 scope.json。41 个私有文件尚未正式准入。
- 回放：在本分支使用通过原门禁的 FIELD（6965ad9 生产根，含原 web、summary.json、districts.json）及原双线 CONTROL（7a10d4b Web 根）。新目录 OUT；CHROMIUM_BIN 指向已安装的 Chromium。公共场景 GLB 沿用 FIELD/web/scenery.glb。先 node_modules/.bin/tsc --noEmit；再 WS_U01_JOINT=1 WS_M02_THROUGH=1 WS_M02_DUAL=1 node tools/m02-world-preview.mjs "$FIELD" "$OUT/web"。本次 Node 24.24.0、Vite 6.4.6、Chromium SwiftShader。
- node tests/u01-world-scope.mjs "$CONTROL" "$OUT/web" "$FIELD/districts.json" > "$OUT/scope.json"；通过各 SHA 后 node tests/u01-world-production.mjs "$CONTROL" "$OUT/web" "$FIELD/districts.json" "$OUT/player"。然后 node tools/u01-world-receipt.mjs "$OUT/scope.json" "$OUT/proof.json" "$OUT/player"。可按顺序追加原始轮次目录；保留失败不覆盖。原 v1 观察器 SHA c02b181b81bc9360ce3f0b6ac5a79d315d46f558f16158a37ee971bc50fc4024：Web 无安装版本原生端点、截图耗时造成按键前读数过时、旧矿层误用全局坐标（安全返回草原），均为 HOLD。v2 明确断言空原生版本、采样真实 pointerdown 和着地前逐帧高度、按隧道点 0 编码同一旧脚位，未改运行时或阈值。
- 铁路单独按 creekwind 和 jade 设置 WS_M02_DUAL_TEST 并沿用上述三个环境变量，运行 node tests/m02-world-ride.mjs "$OUT/web" "$FIELD/districts.json" "$OUT/$WS_M02_DUAL_TEST"。只认可回执中的实际范围，不推定跨线、发行或真机通过。禁止签发/覆盖原版。回退直接重开 7a10d4b 独立候选；不搬迁或清理任何玩家存档。
- A/B 的生产 Web 联合点测：见 checks/u01/joint-player.json（v1 失败同存）、jade-r2.json、creekwind.json。同机位岩土和草簇，栈道切画质及重载；按住蓄力松手、飞行点按到接地；村桥下实游 4.683 m；L−1 步行 1.201 m 及重载。两线分别步行上车、自动起步、地图/暂停/停车及旧槽保护。玉谷南第一次步行到点超时，原包重跑通过，最后静止截图仍超时。各自用构造的旧版 v2 区位冷启，不称全程连续，不代表安卓触觉、存档迁移或发行通过。

### U01 C/D：组合批次（仅私有 Web）
- 依次采用 3bd388c、91ec179。原 FIELD、CONTROL、三个构建开关和 chromium 路径同上。C 构建追加第三参 studio/examples/creekwind-dry-verges.json，输出 "$OUT/web-c"；D 另加 WS_U01_REGIONAL=1，仍带同一第三参，输出 "$OUT/web-d"。原 5f8dda3f 地形、水系、住宅、农田输入不换，C、D 无新增模型库条目、没有 33 个新模型。精确绑定见 checks/u01/scope-d.json，溪风村东岸装饰与既有 28 项按模型列出。
- C 复现：WS_U01_JOINT=1 node tests/u01-surface-flora-web.mjs "$OUT/web" "$OUT/web-c" "$OUT/verge-c" "$FIELD/districts.json"。checks/u01/batches.json 保存有无 33 株的 U01 低画质实机位、图像指纹、完整接地轨迹、编译输入。不是手机帧率结论。
- D 先 node tests/u01-rail-gates.mjs，再带全开关运行 node tests/u01-world-scope.mjs "$CONTROL" "$OUT/web-d" "$FIELD/districts.json"。实跑沿用原版 tests/m02-world-ride.mjs，选 WS_U01_REGIONAL_TEST=tide-ledge、mirror-lake、silver-ridge、creekwind、jade-south 之一，每次使用一个新的回执目录。检查非当班车辆、分层地图、原有现场位置、触屏摇杆、取消及保存；不把跨服务接通、终点往返或安卓验收算进抽测。

### U01 D 五线生产触屏抽测
- 同一实际离线候选 5a100c8f…，五个相互独立的旧 v2 格式存档，按原普通入口就近走到站台，触屏上车→巡航→打开本层地图→关闭后取消至静止。每次仅一车取得路权，其他四车未变；地表 9 站 / 17 边 / 4 车，地下 L−2 为 2 / 1 / 1。溪风走经停编辑器。旧槽原样。不是五线互通、全程往返或安卓验收。
- 用 node tools/u01-regional-receipt.mjs checks/u01/scope-d.json NEW.json "$OUT"/d1-{tide-ledge,mirror-lake,silver-ridge,creekwind,jade-south} 复核并汇总。见 checks/u01/service-touch.json 与 batches.json。
- 实图复审保留 HOLD：玉谷南西站启车时，第三人称前景树干与树冠遮住车上的角色。取首个运行采样后异步截图，画面速度 1.82 m/s，并非采样帧本身。只通过单一驾驶权与运行点测，未断言全程无遮挡。B25、正式准入、签发均未改动。
- 同一五车候选追加三个独立开局，原生触屏：溪风桥下水域游动 4.874m；L−1 巡矿环线步行 1.201m，旧点重载偏差 0.82mm；碧峡低→中→低画质位置漂移最大 5.34mm，重载偏差 1.19mm，蓄力释放与飞行下落 11.81m 有中间下降帧并接地。每次五车均保持原位，旧槽未变，无 JS 错误。不是连贯全图或 Android 性能结论。
- 复现：node tests/u01-world-production.mjs "$CONTROL" "$OUT/web-d" "$FIELD/districts.json" "$OUT/game-d" river,mine,ravine；node tools/u01-world-receipt.mjs checks/u01/scope-d.json NEW.json "$OUT/game-d"。回执 checks/u01/player-d.json。

### U01 E 北环望湖—镜月北岸—浮岛湾同车联运（Web 范围）
- 输入 abeb248492a4d8013bef988317e094468398e9c2，实装 87bb3b5bc4425f4b435703300600a5dfadb5c728。沿用 D 构建开关及三参数，另加 WS_U01_NORTH=1。相同镜月岸线绝不挂两次；旧五车仍五车，北环先接到旧镜月登记起端，物理顺序按北环→镜月。增量 41.680532m，合计 251.573937m、12 站、22 边，十个开放性未获授权的端点仍关闭。不是全图贯通，不是完整环线。
- 地表 10 站 / 21 边 / 4 车，L−2 为 2 / 1 / 1。只跑本变化所及的单车三站联验；其他四车静止。19 条组合门禁负例，两种跨缝路权与通行逻辑用 node tests/m02-through-service.mjs OUT.json（北环额外 --north-ring）单独验证。恢复 D 应使用 60b317953f62ccfe05c1bb086c79efc83e99848a；关闭新开关可停用西延，但不冒充字节一致的回滚。
- 同一生产 Web 首次因单车观察器匹配了 5 个自动驾驶控件而 HOLD；未改游戏，仅测试限定唯一可见控件后重放。真实触屏由旧路走上北环望湖站，发车，查看无第二条高亮线路的原大地图，不停靠通过镜月北岸，浮岛湾落客后离开站台至东侧旱岸。站心间 77.493m，不等于全线 84.693m。原存档槽和原候选旧槽未变；本次不含反向直达、Android、签发、玉谷遮挡修复。
- 构建清单 checks/u01/scope-e.json，联测及首次 HOLD 见 checks/u01/north-touch.json。E 的入口在 D 的脚本上新增 WS_U01_REGIONAL_TEST=north-ring。用 node tools/u01-north-receipt.mjs "$OUT" NEW.json "$OUT"/{e1,e2}-north 复核真实回执和原图 SHA。

### U01 F | 玉谷乘车遮挡与静止旧档回归（只限独立 Web）
- 入口为 E 加 WS_U01_SIGHT=1，运行源码 234b9dc59b88befce09c1df23ac5657ecd13f4ed。关闭此项回退 E。新增 1,668 字节，保持原 68 项非分包资源、地形、5 辆车、12 站、251.57394 米、溪风村附加 33 株/0 新模型、41 份私有文件未正式准入。不是全网互通。
- 保存 D 行进遮挡原始负例。E 和 F 的相同静止座位 s=3.600m 对比：F 命中 4 个真实树叶面，视距由 6.25m 缩至 3.541m；过树后 s=11.460m 实际恢复 6.25m。未动树、未改碰撞、未让树永久透明。原走路相机未介入；当班车辆巡航、开关地图并取消至停止，其他四车未动。非全线、非全气候验证。
- F 同一生产 Web（81 份 21,004,307B）三组独立 v2 旧档：桥下触屏潜游 4.151m；L−1 走 1.156m 后重载；碧峡换档位最大偏移 5.49mm、重载误差 1.43mm，实测蓄力松手及飞行攻击下落 13.113m。非乘坐观察未触发树遮挡修正。原槽不改。Web 原生版本接口返回 404，正确显示不可用，不能据此宣称 Android 兼容。
- 见 checks/u01/{scope-f,rider-sight,player-f}.json。沿用 D/E 的 m02-world-ride，WS_U01_REGIONAL_TEST=jade-south 加 WS_U01_SIGHT_TEST=base（E）或 fixed（F）。node tools/u01-sight-receipt.mjs "$OUT" NEW.json "$OUT"/f1-control "$OUT"/f2-fixed。原双线、D 观察结果哈希逐份重放一致，D 原始数据冒充 F 已被拒绝。手机/持久存档迁移/签发未执行。

### U01 F Android 原生版本与私有未签输入
- 固定 Web 1b49c75c，原生桥 45959a05（B25 Game.java 逐字节回接，编译 DEX 与已签 B25 完全一致），测试入口 cacaa540。见 checks/u01/android-f-probe.json、continuous-f.json、android-f-local.json。B25 的 e14fedac… 是原未签输入，e391b257… 才是已签参考。仅只读验签，不调用签发，不访问密钥。
- 真实生产 Web 单次连续触摸：草原→溪风村→两房→农田→同一木桥双向→原草原，31 段/6 次交互/2586 个雷达位置，512.323m，最大采样间位移 0.462m，首末存档三维点差 0.056m。41 份私有资产逐件匹配。两份正式槽哨兵不变。纯触屏，合成 v2，版本接口使用与 aapt2 身份匹配的替身；不是 Android 实测。
- 仅本机未签检查件，art.windstars.realm.release 0.4.0 B26 (min 26 / target 35)。AAPT2 清单只变 versionCode，原无联网权限；14479172 字节，SHA-256 42094b6a7768b0695432d5052282929f95cf4730d9731c6f4e93116970ccd9ea，解包 81/81 与 F 全部等字节，16KiB 对齐、验签拒绝。未签名，不可安装、不可分发。未交付到设备。安装、存储迁移与进程重启、帧时、内存、发热、实体振动均 NOT RUN。sessionStorage 隔离不是正式持久化，三外壳与原 38 件仍须按用途正式准入，发行 HOLD。
- 复现：沿用 F 编译环境。将通过身份校验的 B25 工程 b5f3f4df 指为 RC，旧已签 APK 指为 WS_B25_SIGNED，准备 SDK 35.0.0 的 BUILD_TOOLS_DIR、ANDROID_JAR 和 ECJ_JAR，DEST 为仓库外空私有目录 (0700)。先 node tests/u01-f-unsigned-qa.mjs probe "$DEST" "$OUT" "$RC"；CHROMIUM 指向既有浏览器，node tests/u01-village-touch.mjs "$OUT" "$FIELD/districts.json" u1；仅完整通过后 node tests/u01-f-unsigned-qa.mjs unsigned "$DEST" "$OUT" "$RC" u1。缺失原始轨迹或行程 HOLD 时未签流程拒绝。回滚只需停用隔离候选，签名 B25 未改动。

### M02 岭西观景站（私有 Web；基线 06437899，运行源码 796d69a5）
- 复用银月北岭线原车、两站和端口，Forge 同轨延长 60.472m（合计 90.472m，新增 1 站，外端封闭）。地形无开挖；7,011 次路基横断核查，原地形、水域和道路 2,418 个采点在宿主加载时验签，未另行步行复验原路。
- 首趟 s74.611m 前视段触及末坡真实钢轨，原始 HOLD 及轨迹在 checks/m02/ridge-west-first.*。末端变坡缓和长度由 2 改 3.5m，未改碰撞阈值。见 ridge-west-trough.rapier.json、ridge-west-native.json 和 ridge-west-forge.json。
- 新构建自动松岭南站→岭西观景站，下车落地并重新上车，手动倒回松岭南站后再下车。实驶 166.521m（s3.600 → 86.872 → 3.624），47,948 次轨头检查最大偏差 0.765mm；8 个合成旧档不变，其他 4 车未动。回执 ridge-west.production.json、ridge-west.trace.json.gz、ridge-west-build.json 和原始截图。不是新闭环、跨线贯通或安卓实测；末站外 3.6m 缓冲段不计实驾。Android、天气、完整步道和旧档迁移 NOT RUN，B25 不变。
- 复现：用原 FIELD、空 WEB 与 OUT、CHROMIUM 浏览器环境。node tools/m02-ridge-west.mjs "$FIELD/districts.json"；node tests/m02-ridge-west-native.mjs；WS_M02_DUAL=1 WS_M02_THROUGH=1 WS_U01_JOINT=1 WS_U01_REGIONAL=1 WS_U01_NORTH=1 WS_U01_SIGHT=1 WS_U01_V2_COPY=1 WS_U01_G=1 WS_M02_MIRROR_TRUNK_POCKET=1 WS_M02_MIRROR_TRUNK_SHORE=1 WS_M02_SILVER_WEST_POCKET=1 WS_M02_DUAL_END_POCKETS=1 WS_M02_RIDGE_WEST=1 node tools/m02-world-preview.mjs "$FIELD" "$WEB" studio/examples/creekwind-dry-verges.json；node tests/u01-g-dual-touch.mjs "$WEB" "$OUT" ridge-west。关闭 WS_M02_RIDGE_WEST 即回原双端私有方案；卸载地区恢复原轨道指纹。

### M02 岭西站向南鞍林场站延长（地形与工程；9e9b166 → 93cc2263 起，独立私有 Web）
- 原银月北岭 29.999997m + 岭西 60.472294m 保留；新增 136.142645m 和 1 座南鞍林场站（候选名），同服务合计 226.614936m、4 站。末端 m02.ridge-link.run.end 两钢轨实测接触，实体路挡拒绝越界；与银月南麓未接通，不增加环数。未动旧线、道路和树群。Forge 同参数复现旧岭西和新段，轨距 1.06m、最小半径 6.357m、最大纵坡 15.414%，17404 点横断保护检测，离原路最小 46.408m；9.204m 登站坡道已核纵断，非完整步行验收。
- 两处分层路基实测总高 3.87 / 3.32m，每级仍不超 3m。Rapier 内部修正会重排顶点，按本体 XZ 匹配实际墙脚；918 射线只认对应承托面，去支承拒绝。初版 (93cc2263) 未覆盖高差变化处两侧三角收边，8 处已补齐（新增 1 批、1 个 8 面碰撞体，不增行走面）；纵向 808 点实测入地 18.4–126.1mm。相同局部原墙、实测地表与相机下碰撞 0/48 → 48/48；checks/m02/ridge-link-return-ab.* 为 WebGL 正交剖面，不冒充实际游戏。修后独立 Rapier 双向 4540 次车体、13620 次动态前探通过。
- 旧版取景等待将 62m 当一次 55s 操作，首趟 s154.559m 仍以 3.1m/s 前进时中断；checks/m02/ridge-link-timing-hold 留存，非通过证据。取景改成每 10m 维持原 55s 看门，未改任何速度、动力与阈值。收边最终构建 86482dfb…，真实游戏结果另记；Android、雨天、正式安装及发布 NOT RUN，B25 冻结。
- 复现：沿用原 FIELD 与 CHROMIUM。node tools/m02-ridge-link.mjs "$FIELD/districts.json"；node tests/m02-ridge-link-native.mjs；node tests/m02-ridge-link-corners.mjs "$FIELD/districts.json" "$DIAG"；沿用上条岭西构建命令并加 WS_M02_RIDGE_LINK=1，空 WEB 和 OUT，node tests/u01-g-dual-touch.mjs "$WEB" "$OUT" ridge-link。取消该位即回岭西，未修改其存档空间。

- 收边前对照 B：checks/m02/ridge-link-before-return/ 为 93cc2263 的 9b992653… 旧构建与分段取景脚本，不是收边版。触屏实测自动 219.41494m 至南鞍林场、手动 136.11897m 倒回岭西，均零速、下车有地；旧 10 键不变。轨迹与 6 幅原截图按回执 SHA 归档。因 8 处未封边，仍不得准入，里程不重复计，站外步行及树冠视觉另验。

### M02 收边版 C 通车（e23ded23 的 86482dfb…，Web 实驾不等于发行）
- checks/m02/ridge-link.production.json、6 张原图和 ridge-link.trace.json.gz，SHA 逐件复核。真实生产 WebGL 触屏同一列车由松岭南 s3.6 自动跨两缝至南鞍林场站 s223.01494（219.41494m），零速下车、再上车后按住后退，手动倒回岭西观景站 s86.89597（136.11897m），再次零速有支承下车。新增工程 136.142645m；实驾其中每向 132.54265m，终端约 3.60m 路挡余量未驶入。未倒回松岭南，未接银月南麓，不计闭环。该隔离配置五服务共 520.381258m / 16 站，不并入默认 G 或另一个组合。
- 8318 份观测，另 4 辆车不动，至回站下车 187786 次查询、6138 次接缝观测最大差 0.1615mm、89612 轨头读数最大误差 0.7632mm，10 个合成旧键不变。无线性时间跳步。Android、风雨及签发 NOT RUN。站外接驳仍 HOLD，另见独立 feature/m02-ridge-link-apron@efa8418；本版只确认站台。
- 视觉 HOLD：ridge-link-stone-curve.png 可见镜头靠近。node tests/m02-ridge-link-canopy-hold.mjs "$FIELD/districts.json" "$WEB" "$OUT/crown.json" 对照实际树材、原场景矩阵与保守载车包络，结果 checks/m02/ridge-link-canopy-hold.json。静态近景树木 90、15、51 的部分叶片分别触及约 s90.87–102.87、95.57–101.37、110.17–117.87m；远景树 33、51 也有影响。中央近似区内 90、51 有命中，树干无命中；214 仅风幅保守边界预警。不是逐帧角色穿模结论，不将车行通过替代美术验收。


### 2026-12-17 M02 | 玉谷西岸—镜月湖 · 候选高架实轨

- 改由镜月湖北岸服务 shore.2 / s14.00 接首环 deep-hollow / s10.00，保留浮岛湾原停车保护，旧 210 m 方案不复用。独立新增 258.493 m，36 对桥墩，最大 40.0 m 跨；轨距 1.06 m；两端轨头/中心线、旧路、水体、地形及缺件反例见 checks/m02/jade-mirror-intertie.native.json。施工图用同目录 coordinates.json（单位 m，X/Y/Z）。
- 复验：node tests/m02-jade-mirror-intertie.mjs <districts.json> <return-closed.json>，输入见 studio/examples/m02/jade-mirror-intertie.candidate.json 的 SHA-256。既有 RailCart/Rapier 固定预选支路同车北岸→旧深谷停检点 275.270 m、反向 275.248 m。非正式通车；双端联锁、栖月西岸进站、生产 Web 及 Android 未验，不计新增贯通站/闭环。B25、默认 G 和旧首环不变。

### 2026-12-17 M02 | 玉谷西岸—镜月湖 · 同一双端转辙机

- 动态施工在相同轨枕、桥墩和原钢轨基础上，将两端各 3.736 m 的新线轨身、轨底、轨头改为共轴转动尖轨；实测插销、辙尖及轨头反馈独立于请求。既有镜月北岸和栖月西岸的站心间距 369.037 m，含 110.544 m 旧轨，非新增里程。
- node tests/m02-jade-mirror-points.mjs <districts.json> <return-closed.json>，独立实物 L1 往返切换 5 次、占用、锁止、单边撤轨和切换过程失去制动负例结果见 checks/m02/jade-mirror-points.native.json。未授予运营，不改旧地图、正式 APK 或主存档；单车进对侧实际站及返程另验。

### 2026-12-17 M02 | 玉谷西岸—镜月湖 · 独立生产宿主

- tools/m02-jade-mirror-preview.mjs 使用可复核的矿区现场、首环和镜月服务输入，独立 Web 入口实装 258.493 m 实轨、双端转辙机与玉谷西岸至镜月湖的同车运行权。原车持有车辆状态，旧镜月车辆留在南麓；北岸共线段独占，转辙及原口实际锁止后才可交权。候选只读合成档，独立标识，原入口可回滚，不签发。
- 类型检查通过，生产站口启动、触屏上车和联动开通已观测；tests/m02-jade-mirror-world-touch.mjs 实车全程、恢复原路、浮岛湾和 Android 均待回执。此前累计贯通站和闭环暂不变。

### 2026-12-17 M02 | 玉谷西岸—镜月湖 · 原线保护补验

- 双端转辙机实物闭锁于原线路时，原镜月北岸至浮岛湾停车点（s3.60 至 s39.412）及原 deep-hollow（s1.80 至 s19.275）双向 5,764 次车体检查未卡车，11,528 个原钢轨专属采样最大误差 0.768 mm，原两处四方向占用时均拒绝换线。node tests/m02-jade-mirror-points.mjs <districts.json> <return-closed.json> --stock；checks/m02/jade-mirror-stock-window.native.json。属于局部 L1，不能折算为新通车里程、站点或完整实驾。

### 2026-12-17 M02 | 共站地图展示独立补丁

- 本次只复用原站 ID、三维锚点、层与标记：镜月北岸共用站台只标一次，栖月西岸沿用原标记；共站不等于换乘许可或新站。node tests/m02-jade-mirror-shared-berths.mjs <return-closed.json>，checks/m02/jade-mirror-berths.native.json：两服务共 5 个唯一站标，移动和全图双投影 L1 正常，8 个归属/漂移负例均拒绝，tsc --noEmit 通过。此改动不追认实机触屏或行车验收，实驾构建钉在 e40ff447。

### 2026-12-17 M02 | 生产 G 首次实车阻塞 · HOLD

- 独立构建 e40ff447（Web 85 文件 25,671,679B，清单 9a6ff872…），原栖月西岸触屏上车，同车向北手动过西口和深谷岔心，s372.63728 → s14.81067（357.82661m）真实制动。左轮 s14.011637、手侧 -0.53，命中法线 Y=0.06294452，拒绝以端面作工作面，未进北岸、返程 NOT RUN，贯通不增。
- 证据 checks/m02/jade-mirror-hold.production.json 及同名前缀原图。此实物包早于地图共站补丁。修正后从原站独立重跑，绝不拼接。

### 2026-12-17 M02 | 北端工作面校准 · 仍须独立重跑

- 原角度、轨高、钢轨、占用、轨权和 0.92/24mm 门槛不动。原点沿坡面旋转，旧射线从平面基点发出误中端面；改为既有轮轴中心减真实轮半径求踏面，在原世界垂向测工作面，并由同一轮轴进行原生轮体扫掠，必须二者均由对应有效支轨承托。只在两端活动尖轨和轮缘覆盖范围使用。精确断面沿用原焊段 70μm 保护区，面取同源向内 2mm，轮体不平移。
- node tests/m02-jade-mirror-points.mjs <districts.json> <return-closed.json> --tread：重现原 0.0629445165，原位校准后 0.998136 / 0.998138；15,620 对采样最大误差 0.364mm，四根活动轨单件失效、40mm 高差、未对齐反例均拒绝。见 checks/m02/jade-mirror-tread.native.json。类型检查通过。全新 Web 8375fbb9…（85 文件，25,674,358B）待同车全程及独立 --floating-bay、--berths 验证。

### 2026-12-17 M02 | 首趟跨线到达原镜月北岸站 · 单向实车

- 8375fbb9… 包，80a9dfb 独立启动。栖月西岸 s372.63728 同一车同一座位 rev1 手动倒行至镜月北岸 s3.60000，实走 369.03728m，其中新线只计 258.493m。原西口、深谷岔、北岸岔各过一次。3,264 轮体扫掠、155,512 轨头、173,586 车体检查，零速停到原坐标。真实中间回执和原图见 checks/m02/jade-mirror-drive.production.json 及同名前缀图。
- 自动返程已从北岸开始，原始状态仍 HOLD。不拼接旧实验，不作双向、换乘、完整首环或 Android 通过声明。未接入正式档。

### 2026-12-17 M02 | 生产 G 双向原站验收 · PASS（独立、干燥、单车）

- 同一 8375fbb9… 构建、同一浏览器运行和座位 rev1。保留 d3da10a 首趟轨迹及所有原图；手动接通双岔后栖月西岸倒行至镜月北岸 s3.60000，点选目标自动返回 s372.63728，原位零速 [141.03,8.62,203.62]。两端岔心、西口各双向实过；首次到站与终点合计实走 738.07456m，新增去重 258.493038m，新增站 0，新增环线 0。311,182 个轨头读回、6,514 轮体扫掠、347,253 车体查询；复位原线、安全下车、原合成档和 G/v2 隔离核验通过。
- 证据 checks/m02/jade-mirror-drive.production.json 及原图。只证明操作员接通后的单车交通，不证明全图统一自动扳岔、多人换乘、正式发行、Android 或多天气。原版宣传图、候选增量和失败回执均未替换。

### 2026-12-17 M02 | 原北线保护与共站触屏复核 · 独立 G
- 使用同一 8375fbb9… Web，分两份独立合成存档运行 tests/m02-jade-mirror-world-touch.mjs 的 --floating-bay 与 --berths。银月南麓至浮岛湾原车自动通过北岸原位闭锁岔心 s96.76388，s3.60000 → 122.17635，65,526 次车体查询，原站零速停车、安全下车。旧线 118.57635m 不计新增，不与西岸车拼接。
- 全域地图与目录实触 L0 7 个唯一站点、3 辆车，镜月北岸两服务同一原站只标一次，栖月保留原 ID。证据 checks/m02/jade-mirror-{bay,map}.production.json 及对应原图。原合成档隔离通过；不声明自动换线、轨网全量共运或 Android。

## C03 · 触控与剑技 P0 Web
- 从 5d4c766 独立开发，恢复入口 [操作、复测、阻塞与对照](docs/C03_TOUCH.md)。原有主循环、存档、碰撞体和铁路逻辑不变。
- 构建 d87a04087cad6fae。测试通过 C03、C06 36 项、存档 21 项、内容协议 20 项、穿行 5 项及触控、键鼠、模拟手柄和公开区域站台交接。松手滑行 0.293 → 0.108 m。
- 下一步单独验证主角模型。Android 真机、实体手柄、私有区域及正式包未验。未签发 APK。

## C03 · 主角精修 P1 Web
- 基于 f6f8d96，构建 f9387967ece381bc。恢复入口 [游戏内模型与动作对照](checks/c03-model/README.md)，生成器 tools/rig.mjs，采集 tests/c03-review.mjs。
- 单层 77,644 → 56,788 面，保留 26 关节、28 动画和一份 GLB 材质。构建、模型审计、C03、C06 和新旧各 16 张游戏画面采集通过。
- 继续复测 S2-X 与连续动作片段，待 Android 硬件性能、极端姿势和屏幕亮度验收。保持正式版不变。

## C03 · P1 动作实录与对照
- 使用 a17a367 实际模型录制 272 帧，三镜位四连段、蓄力和跳跃下落完整状态序列通过。飞行下落攻击触控测试通过。静态背景缓存、无声、15 帧/秒。[逐帧结果与复现](checks/c03-model/take/README.md)。
- [对照页](checks/c03-review.html) 可本地打开，含改前改后截图。预览服务另提供 MP4 与试玩入口，390 px 模拟手机页面验证 54 次图片加载、章节跳转和播放。
- 下一步验证多输入源同时操作。S2-X 运输及内容包完整回归仍在运行。未验安卓真机。

## C03 · 跨输入源蓄力与交接复测
- 版本 0.4.0 Web c295007d0264fabc，沿用 P1 模型。恢复入口 [控制修订](docs/C03_TOUCH.md)，src/main.ts 的 attackEdge 与 tests/c03-handoff.mjs。
- 通过键盘蓄力加右键转镜、手柄松开、触屏蓄力加 Z 键、鼠标微动和拖动取消、铁路交接、36 项剑技复测。另验证地下河双键中性与松手定深。录像来自同模型的 a17a367。原工作区修改保留。
- 尚未实测 Android、物理手柄与私有区域。内容包复测继续。无正式应用或签名变动。

## C03 · S2-X 全组回归
- FAST=1 WS_NAV_TIMEOUT=240000 npm run test:s2x 正常退出，11 个 PASS，[完整日志](checks/c03-touch/logs/s2x.txt)。地下河、五层往返、召回与船梯跳跃、缆车中途读档、地图切层及站点、两包共存、桥面重载、导入导出和卸载回退通过。FAST 跳过可选截图。测试开始于 P1，跨输入修订与此组并行，未包含后续尾部改动。
- 后续从 ae240af 的主角继续修复尾部穿模与步态联动。未改 B25 与铁路模块。

## C03 · 五段尾部碰撞与步态跟随
- Web 0.4.0 构建 8d5590757e20127d。[实测、复现和限制](checks/c03-tail/README.md)。恢复位置为 src/animation/tail.ts、src/physics.ts 的 tailSweep、tools/rig.mjs 和 tests/c03-tail.mjs。
- 新增四关节，保留已有骨架插槽和动作片段。五段球扫掠只调整尾部，乘坐仍由原系统控制。测试墙前最小余量背墙 4.5 cm、侧墙 1.7 cm。120 帧对照移动记录一致。构建、模型审计、C03、C06、输入和铁路交接复测通过。运动测试场与临时区域未写入游戏地图。
- S2-X 完整回归在上批通过。本批未测安卓真机、实体手柄、私有区域或所有极窄墙角。装饰物没有碰撞体时仍可能穿插。未发布 APK、未合并其他分支。

## C03 · 灵角璃月第一版对照
- e9622d8 后的测试构建 f466c2bce03a2d21，恢复入口 tools/rig.mjs、tools/liyue、[第一版对照及日志](checks/c03-liyue/README.md)。主体造型、剑、短尾及手掌握放已在 Web 运行。C03、C06、存档和内容协议通过，未验 Android。
- 美术验收未完成。根据补充的正侧背及局部图继续做模型本身，暂停动作细调。未签发 APK。

## C03 · 灵角璃月第二版模型与手部

- 接续 4f11028，Web 0.4.0 构建 b43d246dc8136a8d。以最后一张白底三视图定位膝、靴、腰、眼，重做脸部轮廓、后编发、服饰边线、膝盖暗部、手套和尾鳞，保持游戏原骨架挂点。恢复入口 tools/rig.mjs、tools/liyue、src/character.ts、src/animation/actions.ts 和 [实测、截图及复现](checks/c03-liyue-r2/README.md)。
- 双手各五条指链，握剑时前臂分担轴向旋转，腕部联合限幅，肩部补偿。保留现有四段连击和物理落地判定，未新增技能。Web 构建、回读、审计、模型查看页、握剑、尾部、C03 和 C06 检查通过。游戏角色含翼剑 152,736 三角面，另有描边，需在 Android 真机评估耗时。
- 待复核细发、金边、动态阴影和极端角度穿插。Android、实体手柄、全图及全部存档未在本批重测。未改 B25、M02/M03、应用 ID 或存档格式，未签发 APK。

## C03 · 灵角璃月 R3 面部和侧面头型

- 基线 95ad7f2，Web 0.4.0 构建 9b6c0171243542ae。仅精修主角头部及查看、测试工具。恢复入口 tools/rig.mjs 的 frontZ、forelock、fit，tools/liyue/eyes.svg、src/character.ts、tests/c03-face.mjs。见[同倍率侧脸对比、游戏镜头与复现步骤](checks/c03-liyue-face/README.md)。
- 保持正面脸宽与眼距，修改后脑、眼窝与外眼角、耳廓和遮挡侧脸的发束。相对本轮中间稿，眼高附近发片的前后跨度从 313.2 降至 276.8 毫米。构建、网格审计、轮廓检查与查看页窄屏测试通过。
- 三角面含翼剑 162,072，未测安卓真机。仍需核对极端仰角、细碎发丝及眨眼接近闭合时的亮线。没有改游戏输入、技能、地图、存档、B25 或 APK。
- 最终 Web 场景确认正脸、双侧、斜侧以及正常待机的眨眼与睁眼，记录在同目录 game 和 logs/game.txt。

## C03 · 璃月 R4 发型、刘海和眨眼
- 接续 53a2857，Web 构建 efff552bda75a70d。恢复入口 tools/rig.mjs、src/animation/blink.ts、src/character.ts 和 tools/liyue/viewer，见[对照视频、近景和测试日志](checks/c03-liyue-r4/README.md)。
- 眨眼改用上下睑遮挡，眼睛关节保持原比例。23 帧对照、20 至 120 Hz 闭合和复位、网格审计、窄屏查看与构建通过。未在 Android 真机评估密集发束开销，未重跑全图或签发 APK。

## C03 · 璃月 R5 表情与眼神
- 接续 2026e40，Web dfdfc086f44f5d4e。恢复入口 src/animation/expression.ts、blink.ts、tools/liyue/eyes.svg 和查看页。待机、转向、腾空、蓄力接入既有角色时钟。六种表情和触控视线见[模型与游戏记录](checks/c03-liyue-r5/README.md)。
- 26 项 Node 用例、眼睛与模型审计、23 帧闭合、390 像素查看页和游戏近景通过。未在 Android 真机检查，不改 B25、存档、地图或 APK。

## C03 · 璃月 R6 腰腿细化
- 接续 c66b539，保留同一骨骼。重做金边腰带和镶座、叠片、裙摆内衬、垂带、膝侧明暗、靴口和脚踝扣。查看页增加腰腿三视角。[腰部改前](checks/c03-liyue-r6/waist-before.jpg) · [改后](checks/c03-liyue-r6/waist-b.jpg) · [腿部改前](checks/c03-liyue-r6/legs-before.jpg) · [改后](checks/c03-liyue-r6/legs-b.jpg)。
- tools/rig.mjs 生成 166,310 三角面，62 关节，28 片段。模型审计、tests/c03-tailoring.mjs、脸部轮廓和查看页 WebGL 截图已通过，见 checks/c03-liyue-r6。裙下投影边缘有细线，下一轮随头身比和颈部一起修正并检查运动中的实际游戏。未签发 APK。

## C03 · 璃月 R7 头身轮廓与颈部
- 接续 2746a2e，Web e444f231ec05db2d。tools/rig.mjs 将下颌和领口接成同一网格，发顶至下巴占全身约 1/7.19。修复裙下阴影顶点越过相邻环。查看页增加三个头颈机位。
- [头颈对照、拓扑验证、关节转动测试和实机位截图](checks/c03-liyue-r7/README.md)。Web 模拟通过，第一次定时采样过早，改等接地后验证通过。侧跑时膝踝弯折仍需修复，入口为 tools/rig.mjs 和 src/animation/ground.ts。未签发 APK。

## C03 · 璃月 R8 膝踝与侧跑修复
- 接续 5a74cfd，Web 0.4.0 离线构建 7fa3ee1e60ffc482。在 tools/rig.mjs 对齐髋膝踝、重分配膝窝和靴面蒙皮，前裙片随抬腿。src/animation/pose.ts 和 ground.ts 按绑定尺寸计算脚底定位。查看页 ?view=strideLeft 可旋转同一跑姿。
- [关节测量、同帧对照与实测日志](checks/c03-liyue-r8/README.md)。每腿 44 条纵向线、6 个弯曲角度，取样反序由 163 次降为 0。运动回归 29 项和 Node 26 项、构建、模型审计、几何、竖屏触控查看、实景侧跑高抬腿及接地复测通过。
- 深屈膝时膝窝仍收缩，下一步量化厚度并修正。尚未验证 Android 真机、全部极限姿势和全地图，未签发 APK。

## C03 · 璃月 R9 膝窝体积
- 接续 47c84a4，Web ae5986ce93b08eb9。tools/rig.mjs 保留原关节和三角面数，追加两处屈膝蒙皮辅助关节。src/animation/knee.mjs 供导出、游戏和查看页共用。?view=flexion 可查看深屈膝。
- [实景、测量与测试记录](checks/c03-liyue-r9/README.md)。屈膝 1.976 弧度，膝轴后方 90 毫米处轮廓间隙从 59.6 降至 22.1 毫米。29 项运动、26 项 Node、握剑和 GLB 导出测试通过，未测 Android 真机，未签发 APK。
- 下一步集中在地面走跑、起跳与落地的身体协调和尾部跟随，保留技能。

## C03 · 璃月 R10 走跑跳与尾部联动
- 接续 4b92fb1，Web 0.4.0 预览构建 1ae0739c5ac53b45。src/animation/ground.ts 调整髋部前送、肩胯反向转动、足尖蹬伸、空中收腿与着地缓冲。motion.ts 记录起跳侧，tail.ts 联动尾摆。没有修改技能或物理控制。
- [对照截图、实景、测试数据与复现](checks/c03-liyue-r10/README.md)。跑步骨盆和胸椎合计平均前倾由 6.1° 增至 28.6°，84 帧物理轨迹一致。32 项运动检查、27 项 Node 用例、尾部避碰、坡道实景通过。
- 尚未验证 Android 真机、全部坡度与动作组合。未签发 APK。技能另行安排。

## C03 · 璃月 R11 起跳和落地屈膝、尾部侧摆
- 接续 1f7f268，Web 0.4.0 预览构建 af146439e1d02269。src/animation/ground.ts 加深起跳屈膝与落地缓冲，先平滑骨盆高度再定位双脚。src/animation/tail.ts 让尾节逐段左右跟随步相和跳跃速度。
- [实景、同帧对照、日志和复现](checks/c03-liyue-r11/README.md)。252 步物理轨迹一致，普通落地骨盆行程从 14.9 增至 26.0 厘米。步行尾尖左右跨过身体中线。32 项运动、27 项 Node、地图跑跳及尾部避碰通过。
- 仍按键即起跳，压身发生在离地初段。平地落地最低靴尖标记约低于地面 1.8 毫米。未测 Android 真机与全地图，未签发 APK，未改技能。

## C03 璃月 R12 · 普攻弓步、换脚和转身
- 接续 29e5a6f，Web 0.4.0 独立体验构建 dbca2aa51b506d2b。src/animation/actions.ts、swordSteps.ts、ground.ts 让横斩、反挑、下劈、转身扫斩分别有不同的负重、换脚和提踵。保持原角色和四段攻击的输入与命中窗口，不增加攻击根位移。
- [同帧与触屏画面、数据和恢复命令](checks/c03-liyue-r12/README.md)。命中时踝关节前后间距由 28–31 厘米增至 61–81 厘米。触屏模拟四次轻点对应四次顺序判定。39 项剑术与地形测试、27 项 Node 用例通过，复核 156 步攻击和 252 步走跑跳数据。
- 录制后针对坡道补算了脚踝限位时的提踵，实测坡面靴尖标记最低低于地面约 0.9 毫米。未测 Android 真机及所有地形组合，未签发 APK。

## C03 璃月 R13 · 四段普攻衔接
- 接续 388114b，Web 0.4.0 独立体验构建 45b832f30d9323ac。src/animation/actions.ts、swordSteps.ts 和 sword.ts 延续换脚与转身时的骨盆、双脚和持剑动作，调整拔剑轨迹和收势。保留 R12 的大弓步、输入和判定时间。
- [同帧对照、地图触屏、测试和复现](checks/c03-liyue-r13/README.md)。156 步状态、判定计时和物理位置一致，三次换段时双脚的相邻步位移变化量均方根下降约 30%–53%。Web 模拟四次轻点对应四次顺序判定。46 项剑术与地形检查、27 项 Node 用例通过。
- 斜坡最低靴尖标记低于地面约 0.92 毫米。地图录像缓存各机位背景。未测 Android 真机和全地图，未签发 APK。

## C03 璃月 · 云上演武场
- 接续 2cc91c0，Web 0.4.0 独立体验构建 7b5b6cf95ad4dda3。用 VITE_C03_COURT=1 npm run build 启用。沿用原角色、控制器、物理与主循环。新增圆台、三只可反复命中的练习靶、台阶、坡道、窄桥和归位功能。
- [运行画面、日志与恢复位置](checks/c03-court/README.md)。Web 触屏模拟四次命中、跳跃落击、摇杆、飞行、回场与存档隔离通过，键盘蓄力及两侧登台通过。普通游戏 46 项剑术和地形测试通过。未测 Android 真机及实体手柄，未签发 APK。

## C03 璃月 R14 · 自由视角出剑与上挑追斩
- 接续 c8ffa75，演武场 Web 0.4.0 体验构建 b59af99a5b4bfb9d。松开方向键或摇杆时，绕角色旋转镜头不会改变出剑朝向。演武场 E 上挑带起靶子，空中按 Q 追斩。普通探索保留风场和冰桥。
- [同帧正侧面对照、技能连帧、日志与恢复命令](checks/c03-liyue-r14/README.md)。原来正面和侧面均转身挥空，修复后两次均维持原朝向命中。两组角度下的触屏模拟连招均命中两次。63 项剑术和场地回归通过。未测 Android 真机和实体手柄，未签发 APK。

## C03 璃月 R15 · 前冲追斩与全身下劈
- 接续 4933368，Web 0.4.0 演武场体验构建 67d76183eb3e61d2。上挑后三段追击，依次斜切、反挑、回旋，自动下劈或提前点剑结束。取消两键的固定冷却，沿用原物理、落地和碰撞。普通探索保留风场与冰桥。
- [实景、同帧对照、测试与复现](checks/c03-liyue-r15/README.md)。固定输入平地单靶由两击 1.59 米变为五击 7.54 米。76 项剑术回归、Web 触屏模拟和演武场存档隔离通过。未测 Android 真机及全部地图交通，未签发 APK。恢复时从 src/animation/beats.ts 和 src/game.ts 的 courtCut、dropCut 接续。

## C03 璃月 R16 · 旋身坠剑
- 接续 8100839，演武场 Web 0.4.0 体验构建 54d13b3037884816。低空沿用下劈，净空至少 12 米且估计剩余时间至少 0.6 秒时，收翼翻转、举剑倒置旋坠，临地转正并接原落地缓冲。角色和镜头朝向独立。沿用原控制器、剑柄、接地判定及存档。
- [实景、同帧对照、测试和恢复入口](checks/c03-liyue-r16/README.md)。84 项剑术与碰撞检查通过，Web 触屏演武场与普通探索飞行回归通过。未测 Android 真机、手柄和完整地图交通，未签发 APK。从 src/animation/spiral.ts、src/game.ts 的 startSpiral 和 src/character.ts 接续。

## C03 璃月 R17 · 剑先触地与剑光
- 接续 b4ad283，Web 0.4.0 演武场体验构建 f08bdbfb7216659c。高空先用实体支撑面与胶囊位移验证剑尖接触，单次判定后人物绕握柄翻身，落脚、屈膝压剑、拔剑。新增渐细剑光和贴地冲击波。低空及无可用插剑面的台边保留原有落击。
- [实景对比、测量、代码入口和复验命令](checks/c03-liyue-r17/README.md)。平地剑尖早于双脚 14 个物理步，86 项回归与 Web 触屏演武场、普通探索飞行回归通过。未测 Android 真机、手柄和完整交通地图，未签发 APK。恢复入口为 src/animation/spiral.ts、src/game.ts 的 plantSite 与 src/animation/swordLight.ts。

## C03 璃月 R18 · 双手蓄力与出入鞘
- 接续 46ca933，演武场 Web 0.4.0 构建 5181df61fcce4885。剑尖离鞘后再转腕，普攻第三、四段由左手接握。地面长按 0.42、1.00、1.65 秒进段，满蓄松开释放星潮回天。
- [同帧对照、握剑近景、测试记录与恢复命令](checks/c03-liyue-r18/README.md)。100 项剑术检查通过。Web 触屏模拟验证三段提示、一次命中和归鞘。待测 Android 手感与墙边极端姿势，未签发 APK。

## C03 璃月 R19 · 安卓演武场开屏修复
- 接续 36a6f14，独立测试包 art.windstars.court.r19，资源 5576a8acd3b26dd0。修复练习场加载正式矿道导致的开屏中断，保留正式数据校验。
- [旧包复现、修复包实景和测试记录](checks/c03-liyue-r19/README.md)。APK 文件离线地址模拟通过进场、攻击命中、归位。未验证 Android 真机，未动正式包和存档。

## C03 璃月 R20 · 突进直刺与前向锁定
- 接续 615c3e7。演武场地面 Q 踏风突进，再按接贯星直刺，空中 Q 保留追斩。7 米内按角色朝向选靶，推摇杆指定方向，镜头独立。移动经原胶囊与 Rapier 检查。
- [16 项突进检查和 100 项剑术回归](checks/c03-liyue-r20/logs/combat.txt)通过。触屏模拟验证连续四击、三段蓄力与收剑。首轮五连测试落地波同时波及右靶，计数为六。右靶已移出落点范围，保留原验收条件，复测为五次。
- 代码 144b57e，资源 89dc4cf3d030afa1。[独立体验包与视频](https://github.com/rrfdth2-sys/WindStars/releases/tag/c03-court-r20)已回下载核验。[截图、安装包测试记录和恢复入口](checks/c03-liyue-r20/README.md)。Web 触屏模拟通过，未测安卓真机。

## C03 璃月 R21 · 空中追踪与连击节奏
- 接续 6514f04。锁定只延续到实际上挑命中的靶，按键时重验遮挡。保持摇杆并旋转镜头不改变已连招的瞄准，主动转向可脱离。近身追斩逐渐减小前冲，低空来不及转完时改用原下劈。沿用重力、胶囊和实际接地判定。
- [R20 同脚本基线](checks/c03-liyue-r21/logs/old-chain.txt)与 [R21 检查](checks/c03-liyue-r21/logs/chain.txt)。每次按键相隔 16–29 个物理步的 14 组均七击，30–32 步的三组转六击低空收尾。左右 25° 内 11 组、0.35 至 7 米 9 组、持杆转镜头 176°、主动脱离与失锁均符合断言。原 116 项通过。下一步在触屏演武场检查提示与双指输入。未接入正式版。

### R21 · 演武场输入与接地
- 突进后 0.94 秒内可接直刺，金环表示剩余窗口，勾号表示已收到输入。以实际命中的招数显示连击，同一招扫中多个靶不叠加。落地收势末段可预输入下一次突进。独立演武场手柄用 LB 上挑、RT 突进或追斩、LT 飞行。
- 演武场训练盘保留原胶囊。仅在上一步已经落地、唯一接触仍为平盘、整个胶囊水平扫掠无阻时消除平面求解的竖向误差，不改墙面、台阶和坡道。[旧盘](checks/c03-liyue-r21/logs/deck-before.txt) 最差下沉 20.8 厘米，[新盘](checks/c03-liyue-r21/logs/link-final.txt) 144 组 9360 步，离盘、跳跃、墙、台阶及斜坡通过。完整 [S2-X](checks/c03-liyue-r21/logs/s2x.txt) 回归通过。下一步复查双指与模拟手柄、加入攀爬实测。未验 Android 真机。

### R21 验收与恢复
- [按键、触屏、演示与测试记录](checks/c03-liyue-r21/README.md)。f10840a 的双指持杆转镜头、键盘、模拟手柄均完成七击，独立测试包离线首帧、攻击、归位与突进通过。未在 Android 真机安装。R22 接续攀爬。

## C03 璃月 R22 · 凌云壁和角色攀爬
- 接续 ec19992。独立演武场点「攀爬」或按 C，推向墙上攀、斜推侧移、按住速攀、松手脱离、点跳跃蹬墙。只在角色真实接触固定墙面时上攀，台沿用既有 Rapier 场景复核。原版 5 米墙中途反复切回腾空，[106 个接触步只播 12 步攀爬](checks/c03-liyue-r22/logs/before.txt)。现在连续上攀，按实际高度交替伸手、蹬腿、撑台、送脚、接回地面。保留原骨骼、动作混合、控制器、交通和存档。
- [120 组高度、方向、速度测试](checks/c03-liyue-r22/logs/matrix2.txt)全部抵达台面，另验顶棚、门禁、侧边脱手、疲劳、归鞘、重置及原台阶、矮墙、训练盘。[844×390 Chromium 触屏模拟](checks/c03-liyue-r22/logs/touch2.txt)持杆转镜头、上墙、登顶、拒绝挥剑、松手下落、键盘蹬墙及归位通过。下一步复查接触前几帧的手脚穿墙和不同帧率。Android 真机与正式版未验。

### R22 抓墙、翻越与斜向通行
- 接续 6da56e7。跑近墙时先缩步伸手，跳近墙时交叉提膝，蹬开时保留短暂的松手过渡。翻越先抬腕、提靴再过边沿。抓握和踩台沿的轻响复用原脚步音轨，按真实爬升触发。复测入口为 npm run test:c03-climb。
- [上排 R21、下排 R22](checks/c03-liyue-r22/comparison.jpg)。同一五米测试墙，以胶囊高度配准。按主权重分组逐顶点检查，普通跑近时手部和靴部最深穿入量由 [30.0 和 21.6 厘米](checks/c03-liyue-r22/logs/baseline.txt) 降至 [未检出](checks/c03-liyue-r22/logs/straight.txt)。仅代表该组合，不外推到所有障碍。
- 首跑地下河在风车斜坡擦碰圆柱时卡住。沿接触切线修正速度方向，仍由同一个胶囊求解。原往返路线已通过。另验 [120 组攀爬、5 组斜擦、顶棚静音和试炼入口](checks/c03-liyue-r22/logs/matrix-final.txt)。恢复位置为 src/animation/climb.ts、src/game.ts、src/physics.ts。多帧率复核、完整回归、录像和独立包另记，未验安卓真机。

### R22 独立测试包与测量结果
- 源码 acdf36e，资源 8f7b9a47ab4b1d26，独立包 art.windstars.court.r22。APK 与 Web 包已推 [b9aa066](https://github.com/rrfdth2-sys/WindStars/tree/b9aa066daa2e44bd40c11fcb909cf54bea9c58d5)，回下载与构建结果一致。正式版、签名与存档均未替换。
- [动作、控制、碰撞与复测入口](checks/c03-liyue-r22/README.md)。16 组蒙皮采样、既有跨阶、战斗、训练盘、飞行游泳与存档测试通过。APK 的离线首帧、点按命中、归位、突进已通过 Chromium 模拟。待补包内登顶、手柄、录像与 Android 真机。S2-X 原路线、交通已通，最后的内容包桥上重载超过并发软件绘制下的 60 秒导航时限，须单独重跑。

### R22 离线进场与演示
- [下载与操作](checks/c03-liyue-r22/README.md)。原速 5.2 秒 156 帧双指 WebGL 攀爬已上传 [d3c1e9d](https://github.com/rrfdth2-sys/WindStars/tree/d3c1e9d2947907e25a140c8ce27c049bfcbe213f)。实际 APK 资源在 Chromium 模拟 WebView 离线域名通过首帧、攻击、归位、突进、触屏攀爬、翻越登顶与返回。未连接 Android 真机。恢复位置为 tests/c03-apk-boot.mjs 与 tests/c03-court-climb.mjs。

### R22 多指操作与回归记录更正
- 接续 009c1cf。新增实际 Chromium 触摸事件的速攀、横移和蹬墙，以及模拟标准手柄转镜头、登顶与断开。全部通过，详见[输入日志](checks/c03-liyue-r22/logs/touch-final.txt)。未连接手机或实体手柄。
- 更正 295c990 的回归记录。独立 Node 打包漏了两个公开版场景开关和环境常量，导致骨骼用例启动失败，原组合命令还跳过了跨阶测试。修复 tests/c03-math.mjs 的编译上下文后，原断言保持不变。已逐命令复跑运动数学、水域、骨骼、跨阶、剑技、锁定、训练盘、飞行、内容包和旧存档，[完整输出](checks/c03-liyue-r22/logs/regression.txt)。高墙体力耗尽和额外接触点复核另记。

### R22.1 高墙接触和体力耗尽
- 接续 b962b52。普通攀爬在 20 米墙上用尽体力，持续推杆会在下落 26 步后再次吸墙。见[修复前](checks/c03-liyue-r22/logs/endurance-before.txt)。现有 Adventure 内增加脱手标记，保留侧向控制和重力，接地并松开向墙输入后允许再次抓墙。切至水面、飞行、移动载具或重置时清掉标记。
- 速攀到距墙顶约 0.62 米处，胶囊接触点曾降到 0.32 米起攀门槛之下，提前丢失抓点。现在只有攀爬中的同一碰撞体可通过额外短射线复核。最后 3% 体力只供已达实测台沿 0.30 米内的收尾动作使用。起攀、台阶和所有胶囊碰撞条件保持原值。
- [修复后](checks/c03-liyue-r22/logs/matrix-patch.txt)普通与快速攀爬均通过 120 组既有测试。满体力从 3.35 米处接近 20 米墙，普通攀爬脱手 100 步后落地，速攀翻上台面。24 米墙两档分别 99 步与 119 步落地，耗尽均只提醒一次，无重复抓墙，落地松手后可再次起攀。[TypeScript 和离线构建](checks/c03-liyue-r22/logs/build-patch.txt)通过，资源 0eb8bc95c33816fc。恢复从 tests/c03-climb-contact.mjs 和 src/physics.ts 开始。安装包复测与真机状态另记。

### R22.1 包与对比视频
- 基于 9136ff6，独立测试包名 art.windstars.court.r22p1。保留旧 R22 文件，在 [5ea5be9](https://github.com/rrfdth2-sys/WindStars/tree/5ea5be90e1340d98d54fc739f1a460028854abc6) 追加补丁、Web ZIP 和 14.53 秒原速、侧面对比与慢放录像。[操作、校验值与重建说明](checks/c03-liyue-r22/README.md)。全部 6 个已发布文件和清单已回下载逐字节比对。未变更正式安装包或签名。
- 说明中的演示使用 R22 录制，R22.1 的长墙疲劳案例取自 Rapier。APK 文件完整性、v2/v3 签名、23 份离线资源通过。包内运行复查、蒙皮及 S2-X 另记。尚未验证 Android 真机。

### R22.1 离线登顶与 168 组碰撞复验
- 接续 5880bb6，在 tests/c03-climb-contact.mjs 将高墙增加至 48 组。普通与快速各四种高度、六种墙面朝向，24 次翻越和 24 次耗尽落地后重新起攀，全部通过。连同原 120 组共 168 组。[日志](checks/c03-liyue-r22/logs/matrix-long.txt)
- 9136ff6 运行时代码的 16 组动作采样复测通过，[六帧侧视](checks/c03-liyue-r22/steps.jpg)。从 R22.1 的 APK 读取真实资源，Chromium 模拟离线 WebView 的开屏、攻击、突进、归位、攀爬、翻越与返回通过。[包内操作画面](checks/c03-liyue-r22/offline.jpg)。触屏战斗、旧有移动及平台测试亦通过。完整 S2-X 和补丁多指复验另记，未验证真机。

### R22.1 输入与兼容性回归
- 固定 3604840 复测，运行时代码与 9136ff6 相同。[多指、键盘及模拟手柄](checks/c03-liyue-r22/logs/touch-patch.txt)通过。包括压住前进绕视、速攀、侧移、蹬离、松手、手柄断开与存档隔离。
- [角色、战斗、飞行、水域、交通平台与存档](checks/c03-liyue-r22/logs/reg-patch.txt)逐条执行并通过。使用 tests/c03-court-climb.mjs 和 checks/c03-liyue-r22/README.md 复现。安卓真机与实体手柄未验。

### R22.1 起跳抓墙与蹬离录像
- 接续 98f8d26。使用 Chromium 模拟触屏事件操作演武场，助跑起跳、空中抓墙、右斜移和转镜头、蹬墙、下落、重落地和重新站立通过。WALL_JUMP=1 可复测，加 FILM=1 可录制。连续 144 帧保留游戏内的触屏操作界面。[下载与动作记录](checks/c03-liyue-r22/README.md)
- 恢复入口为当前开发分支、tests/c03-court-climb.mjs、checks/c03-liyue-r22/README.md。没有合并其他开发分支，没有替换正式安装包。尚未使用实体手柄或 Android 真机进行性能和手感测试。

### R22.1 五层连续探索与交付位置
- 接续 9f869b3。固定补丁运行时代码重新执行 WS_NAV_TIMEOUT=240000 npm run test:s2x，完整通过 [11 条记录](checks/c03-liyue-r22/logs/s2x-patch.txt)。涵盖地下河、矿井、五层步行和交通往返、缆车中断、旧内容包与桥上存档恢复、文件导入导出和卸载回退。仅为软件绘制提高自动测试导航时限，保留原用例和断言。
- 恢复时先读 [R22.1 操作和复现说明](checks/c03-liyue-r22/README.md)。游戏代码 9136ff6，独立 APK 与 Web 包 5ea5be9，含最新视频的制品提交 1aad0d4。测试分支 feature/c03-touch-skill-polish，无合并，无正式签名改动。下一步为 Android 真机和实体手柄验证。

### C03 R23 · 璃月风之翼造型与蒙皮
- 从 R22.1 的 4ea328e 接续，GitHub 同步、工作区干净。用户优先要求改善飞行与风之翼，先在 feature/c03-touch-skill-polish 实现此项。保留 C02 输入与碰撞，不涉及其他开发分支。
- 原创翼型参考用户提供的璃月设定中羽冠、腰饰和尾鳍。双面青金翼梁、宝石、覆羽与冰白主羽并入原 GLB 和一套材质。每侧原翼根后追加翼肘、腕、尖，翼面跨关节连续赋权。[相同悬停帧，左原版右换翼](checks/c03-liyue-r23/wing-shape.jpg)。
- 运行 npm run audit:models、node tests/c03-wing-skin.mjs <R22.1的liora.glb> 和 node tools/liyue/export.mjs。原 65 关节顺序与非翼顶点属性摘要相同，28 片段，三角面 169202 → 173138，材质 1 → 1，5122 个翼顶点有混合权重。修复单手展示导出时把新加的左手握姿一并烘焙的问题。[结果](checks/c03-liyue-r23/logs/wing-skin.txt)
- 新测试入口 tests/c03-flight.mjs 与 tests/c03-court-flight.mjs。[原版演武场触控](checks/c03-liyue-r23/logs/court-before.txt)与[独立飞行路线](checks/c03-liyue-r23/logs/lane-before.txt)已记录。换翼后与 4ea328e 的同输入位置、速度、朝向、动作名称逐 tick 一致。[造型阶段采样](checks/c03-liyue-r23/logs/bind-views.txt)
- 本批使用原翼根运动检查造型。后续接入关节驱动与全身姿态，再做演武场录像、离线测试和独立体验包。环境为 Linux Chromium SwiftShader，未测安卓真机。

### C03 R23 · 全身飞行姿态与收翼
- 接续 5f8c2ed。沿用 Character.update、WingRig、现有状态和接地检测。FlightPose 读取已碰撞解算的运动参数，驱动起飞、悬停、振翼、前飞、左右压翼、俯冲、拉起、空中减速、滑翔、收翼与着陆。腿、腰、视线、双臂、发梢、剑鞘和尾巴跟随气流与惯性。地面判定与位移仍由原游戏控制。
- 每侧四段连续形变。靠墙收近侧翼，低顶压翼，兼顾墙角两种约束，离开后逐渐放开。落地时对踝角与靴底接触作补偿。仍有约 4 毫米的滑翔重落地靴面下沉。测试覆盖平地与垂直墙、水平顶面，复杂动态环境的遮挡未穷举。
- 演武场点翼键起飞，再点进入滑翔，滑翔时点「收翼」结束。键盘为 R、R、空格。界面随状态更新。[同输入 Web 触屏对比](checks/c03-liyue-r23/flight-comparison.jpg)和[触屏记录](checks/c03-liyue-r23/logs/court-flight.txt)。
- [飞行轨迹](checks/c03-liyue-r23/logs/flight-route.txt)在 60、30、15、10 Hz 动画采样下均与 4ea328e 同输入的 826 次固定物理步逐项相等，包含位置、速度、偏航和游戏动作。第 261/383 步附近巡航与俯冲翼展分别约 4.60/2.29 米。[21 组空间测试](checks/c03-liyue-r23/logs/clearance.txt)测量真实蒙皮顶点。测试入口 npm run test:c03-flight，分频复测用 EVERY 和 ROUTE。未改 C02 物理、存档或地图。
- Linux Chromium SwiftShader，触屏事件模拟。下一批为演武场连续录像、打包与回归。未用安卓真机测试。
- [同姿态对照](checks/c03-liyue-r23/flight-detail.jpg)从上到下为悬停、巡航、俯冲、滑翔。测试镜头使用游戏内角色、渲染器与真实运动序列。另通过 [29 项单元测试、5 项宿主检查和类型检查](checks/c03-liyue-r23/logs/unit-and-host.txt)。

### C03 R23 · 五层世界自由试验
- 接续 bb94ad2。独立构建 `npm run build:c03-world` 调用现有编译流程复现 B24 两个区块，校验 928ce575…1b080 及批准的 12 个依赖。按用户要求开放当前分支可复现的全图，沿用 WorldCore、交通、地图、野外敌人和任务。未合入其他分支，未动 B25、M02/M03、永久地图或正式包。
- 初始落点为风语草原，地图和交通照常使用。右上「试验」或 T 可选 16 处地表、矿厅、暗河、山间与空岛地点，遇到不安全落点拒绝移动，乘坐时须先下车。可切换剑技和原风霜技能。无限翼力默认关。沿用 v2 存档，使用独立的本地存档和内容库。
- 共用剑技按钮、方向辅助、连段提示和目标标记。野外灵体近身攻击先蓄势并检查遮挡，只有上挑命中后才会受空中追斩带动。保留原血量、重生与伤害。常规游戏默认关闭该模式。
- [五层连续通行](checks/c03-liyue-r23/logs/field-circuit.txt)通过，正常翼力，34332 步，无飞行、试验点、读档或场景重启。返程原直线路线被风车实体挡住，改走西侧两个步行路点。旧 [S2-X 回归](checks/c03-liyue-r23/logs/s2x.txt)11 项通过，含旧包、桥梁、交通中断和存档恢复。
- [触屏分项](checks/c03-liyue-r23/logs/field-focus.txt)以 FAST=1 FOCUS=1 关闭绘制，仅检查操作和状态。16 个落点、灵体实战、两处攀爬翻越、入湖与潜过暗河石幕、L+2 存档隔离均通过。[类型、离线入口与骨骼](checks/c03-liyue-r23/logs/field-types.txt)和[演武场键盘、模拟手柄及触屏](checks/c03-liyue-r23/logs/court-devices.txt)通过。
- 恢复入口为 tools/c03-world.mjs、src/practice/field.ts、tests/c03-field-network.mjs 和 tests/c03-field.mjs。下一批检查连续实录、完整绘制、野外反击与离线包冷启动。环境 Linux Chromium SwiftShader，Android 真机和实体手柄未验。

### C03 R23 · 野外飞行与五层通行画面
- 85108b1 的 [全图飞行](checks/c03-liyue-r23/world-flight.jpg)从出生点起飞，实测爬升、巡航、转向、俯冲、拉起、滑翔、收翼入湖与上浮，另测草地着陆。截帧时保留触屏控件，关键帧之间按原时步模拟。[五层通行截帧](checks/c03-liyue-r23/world-circuit.jpg)来自 34332 步完整往返，保留交通与河道碰撞。用 checks/c03-liyue-r23/gallery.mjs 拼接，未裁掉场景或 HUD。
- 重复生成时 Forge 拒绝覆盖已有报告。改为每次创建独立编译目录，仅在校验区块完全相同时使用既有测试输入。复跑 [编译、依赖及离线包校验](checks/c03-liyue-r23/logs/world-build.txt)通过，离线版本 a2883a1a416764ae。保留构建工具的原始大文件提醒。
- 新增试验中，从观星岛西飞后过早开始坠剑会落到山脊，实测坡度约 53°，超过原剑尖可固定的坡度，使用普通落击。后续同时检验陡坡保护及飞越山脊后落到地表的动作。Android 入口正在对实际包复测。未测真机。

### C03 R23 · 独立全图包与野外触控实测
- 接续 ea463c6。[下载及操作说明](checks/c03-liyue-r23/README.md)。制品分支 artifacts/c03-explore-r23，提交 bd2973e。APK 14516006 字节，Web ZIP 14492214 字节。[回下载与 SHA-256](checks/c03-liyue-r23/logs/downloads.txt)通过。测试包 art.windstars.explore.r23，版本 0.4.0-R23，versionCode 24。只使用临时测试签名，不覆盖旧应用和正式包。
- [触屏实测](checks/c03-liyue-r23/logs/field-touch.txt)在 Linux Chromium SwiftShader 844 × 390 完成。未设置 FAST 或 FOCUS，绘制 43 个关键帧。16 个落点均可用。守卫受两次空中攻击后落地反击成功。另测陡坡岩石、草坡翻越、干地与入水着陆、湖泳、地下潜行、地图和旧槽隔离。[十帧野外画面](checks/c03-liyue-r23/world-trials.jpg)
- [安装包检查](checks/c03-liyue-r23/logs/package.txt)核对签名、版本与全部 35 个内置文件。使用 Chromium 和真实包内资产模拟 Android 离线入口，已通过首次开屏进入风语草原，设置页显示 0.4.0-R23 · B24。后续在同一测试中复查飞行、换区及重新载入，另录制连续飞行。没有连接 Android 真机。
- 从 tests/c03-apk-boot.mjs、tests/c03-explore-offline.mjs 与 checks/c03-liyue-r23/package.sh 恢复。未改正式包、地图数据及协议。

### C03 R23.1 · 低顶转向与翼降接地
- 接续 728108b。R23 [包内离线启动](checks/c03-liyue-r23/logs/offline-r23.txt)在 Chromium 读取 APK 内资源，通过五层切换、展翼滑翔、地图和空岛重载，保留原存档槽。[交接测试](checks/c03-liyue-r23/logs/panel-before.txt)验证乘车时禁止换点，恢复后留在缆车上到站，走下车可继续移动。844 × 390 菜单原需滚动 9 像素，本次压缩边距。[基础回归](checks/c03-liyue-r23/logs/hostchecks.txt)为加转向样本前的数据。
- 低顶连续转向曾出现角尖和外翼穿过岩面的情况。沿用现有扫掠检测，随顶面余量压肩、收膝、低头并限制侧倾。接地时在行进坐标中消除残留俯仰和横滚。仅影响姿态，没有放宽胶囊碰撞。
- [构建及 27 组间隙数据](checks/c03-liyue-r23/logs/r23p1-build.txt)覆盖 60、15、10 Hz 动画采样和 60 Hz 物理。最小头顶、翼顶、侧墙间距分别为 7.48、11.82、6.25 厘米。平地滑翔重落地时靴面最低点从约 −3.9 毫米改善至 +0.6 毫米，回到冲刺后极值为 −0.1 毫米。
- B24 资源目录指纹 71a0308ba143fca4。独立体验包 art.windstars.explore.r23p1 使用临时测试签名。[APK 与 35 个包内文件校验](checks/c03-liyue-r23/logs/r23p1-package.txt)通过。未覆盖原应用或签发正式包，未做 Android 真机测试。
- 从 src/animation/flight.ts、src/animation/ground.ts 和 tests/c03-field.mjs 恢复。下一步在观星岛、矿厅复核网格高度，复查小屏和 R23.1 离线读档，上传制品与录像。

### C03 R23.1 · 观星岛落剑与折光矿厅
- 接续 a1255a6。[连续动作关键帧](checks/c03-liyue-r23/world-altitude.jpg)和[网格读数](checks/c03-liyue-r23/logs/field-altitude.txt)来自 844 × 390 的 Chromium 触屏模拟。两处试验各用一次起点选择。离开观星岛后，直至落地恢复未换点、改坐标或补翼力。
- L+2 西飞越过山脊后滑翔，落差 124.16 米。重复点击未重置下落，剑尖在 12.597 米处先接地，此时最低靴面高 15.227 米，14 个物理步后落地。L−1 矿厅顶面距角色根节点 1.732 米时，角尖与翼面仍有 0.125 和 0.178 米间隙，可俯冲回厅内地板。
- 从 tests/c03-field-altitude.mjs 恢复。飞入镜月湖时观察到镜头与角色分处水面两侧，交界处短暂遮挡。继续复查出水画面与独立包启动。

### C03 R23.1 · 制品交付与全图连续录像
- 接续 6f0b530。[安装和试验说明](checks/c03-liyue-r23/README.md)。制品分支 artifacts/c03-explore-r23，5454661 包含 R23.1 APK 与 Web 离线包。93c3782 加入 [风语草原至镜月湖连续游戏录像](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/93c37829aefd86fd3b842870deba24ff245c72c1/WindStars-Meadow-Lake-R23.mp4)。已从 GitHub 下载比对[两个版本的包](checks/c03-liyue-r23/logs/downloads-r23p1.txt)和[录像](checks/c03-liyue-r23/logs/downloads-film.txt)。
- [连续飞行](checks/c03-liyue-r23/logs/field-film.txt)使用 R23 原游戏 844 × 390 触屏模拟，开启无限翼力。323 帧均不同，H.264 解码核对 323 帧，按 30 Hz 模拟时间播放 10.77 秒。画面未裁掉摇杆和按钮，保留入水、上浮时的短暂遮挡。
- [交接复验](checks/c03-liyue-r23/logs/panel-ridge.txt)通过。844 × 390 滚动余量从 9 像素降为 0，568 × 320 可滚到最后的观星岛。移动缆车保持支撑到终点。高空提前坠剑时在陡坡降落，不强制插剑。
- 从 checks/c03-liyue-r23/encode.sh、tests/c03-field.mjs 和 tests/c03-apk-boot.mjs 恢复。R23.1 包内草原、版本及菜单已通过，继续复测离线五层存档及水面镜头。未验 Android 真机。

### C03 R23.1 · 二次离线启动与各层首帧检查
- 接续 df4dbad。R23.1 通过[APK 内置资源的两次启动](checks/c03-liyue-r23/logs/offline-r23p1.txt)和[画面检查](checks/c03-liyue-r23/packaged-world.jpg)。在 Chromium 模拟的离线 WebView 来源下从草原起飞、滑翔，切到谷地、矿厅、暗河、山腰、花园，查看地图。重载恢复 windstars.base.network.iris（L+2），原存档槽未变化，无包外资源请求或页面异常。未实测 Android 设备。
- 逐图检查发现选栖灯谷后镜头太近，花园、天台、观星岛初始位置与发光地标重叠。R23.1 体验包可转动镜头或往前走开。下一步移开试验落点并复核视线，不改地图、锚点和存档协议。入口 src/practice/field.ts，截图脚本 checks/c03-liyue-r23/gallery.mjs。

### C03 R23.2 · 全图换点视线、飞入湖泊和再次起飞
- 接续 0a077bf。[四处视线对照](checks/c03-liyue-r23/arrivals.jpg)覆盖栖灯谷、流芳花园、观澜天台和浮光观星岛。移开试验落点，保留原地图、锚点、碰撞和发光地标。只在成功主动切换试验点后刷新起飞键。正常飞行、合上菜单和换点失败都保留原冷却。
- [16 个地点和高空路线](checks/c03-liyue-r23/logs/arrivals.txt)均已通过。模拟键鼠、标准手柄分别起飞至收翼落地，落地后取样仍有 0.65 秒冷却。[观星岛到谷地](checks/c03-liyue-r23/altitude-r23p2.jpg)按正常翼力下降约 124.18 米，剑尖先触地，14 步后脚落地。提前落在陡坡不强行插剑。折光矿厅两次贴顶，角尖和翼面实测间距至少 10.8 和 16.4 厘米。
- [收翼入湖对照](checks/c03-liyue-r23/shoreline.jpg)复查入水、上浮和划水。原路线在 273、274、298、299 帧出现眼睛在水下而镜头仍在水面上的遮挡。探索镜头按水线与眼睛高度跟随，沿用原防穿墙探测。水面游姿略抬高，剑鞘随腰部转到身后。[235 个采样点](checks/c03-liyue-r23/logs/waterline.txt)未再出现此类遮挡，划水时眼睛最低高出水面 13.2 厘米，剑鞘末端最高在水下 23.1 厘米。
- [构建、存档及内容包检查](checks/c03-liyue-r23/logs/build-r23p2.txt)与[独立包校验](checks/c03-liyue-r23/logs/package-r23p2.txt)通过。离线壳 a8bdecd7666f6d20，原 B24 区块和 12 个核准依赖保持不变。由 src/practice/field.ts、tests/c03-field.mjs 和 tests/c03-apk-boot.mjs 恢复。继续核对离线重载、默认翼力录像、全图通行与独立制品。未在真机或实体手柄测试。

### C03 R23.2 · 独立全图制品
- 游戏源码 c5d41a0 已推送到 feature/c03-touch-skill-polish。制品分支 artifacts/c03-explore-r23 新增 82d2f8e，保留此前所有版本。[Android 8+ 体验包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/82d2f8ecc41e0341bb4f84115890a5419738a052/WindStars-Explore-R23.2.apk)和 [Web 资源](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/82d2f8ecc41e0341bb4f84115890a5419738a052/WindStars-Explore-R23.2.zip)从 GitHub [下载逐字节比对，SHA-256 通过](checks/c03-liyue-r23/logs/downloads-r23p2.txt)。包名 art.windstars.explore.r23p2，临时测试签名。与旧版共存，进度各自独立。
- [试验指南](checks/c03-liyue-r23/README.md)列出 16 个起点和操作。离线模拟已进入风语草原，版本页确认为 0.4.0-R23.2 · B24。继续在 tests/c03-apk-boot.mjs 复测其余入口，并对照连续录像和五层实走。未验安卓真机。

### C03 R23.3 · 动力俯冲与潜泳交接
- 接续 c95b829。原有入湖录像先滑翔收翼，未覆盖直接按住俯冲。补用原 Adventure、Rapier 胶囊与镜月湖水体测量。R23.2 在水下 7.99 米时依然处于 flight，普通和无限翼力各出现 345 个深水飞行步，保留了[失败读数](checks/c03-liyue-r23/logs/powered-entry-before.txt)。
- 修改 src/game.ts 的原水域交接。向下进入既有游泳阈值时结束动力飞行，直接将当前速度交给原游泳求解，不触发中间滑翔。保留起跳与从水面向上振翼的冲量、4 秒冷却、深水起飞限制和原 Rapier 移动。未修改 C02 速度、浮力、俯冲或碰撞参数。
- [修复后复查](checks/c03-liyue-r23/logs/powered-entry-after.txt)中两种翼力均在第 76 步进入游泳，深水飞行步为 0。继续潜至 3.39 米，松手保持深度，冷却结束后仍禁止深水起飞。浮至水面可重新起飞。仅一次入水涟漪，逐步核对每次至多一次运动求解、恰好一次角色碰撞移动。复现命令 node tests/c03-wing-water.mjs。
- 另在完整 R23.2 世界测试了[默认翼力连续绕飞](checks/c03-liyue-r23/logs/normal-tour-r23p2.txt)。6,434 步，水平路径约 1,659.24 米，最高 132.72 米。耗尽、滑翔、重新起飞共 4 次后回到草原，未换点。该次 FAST 关闭 GPU 绘制，仅验证轨迹。后续用 tests/c03-field.mjs 复查新包实景、同一输入入湖和高空视野。未验安卓真机。

### C03 R23.3 · 全图俯冲入湖与再次飞出
- 接续 053e54b。使用原场景、原人物和触屏事件，从草原起飞后朝湖面持续俯冲，途中不转滑翔、不换地点。[新旧实景对比](checks/c03-liyue-r23/entry-r23p3.jpg)和[完整动作关键帧](checks/c03-liyue-r23/powered-r23p3.jpg)来自相同输入。
- [旧版](checks/c03-liyue-r23/logs/direct-r23p2.txt)与[新版](checks/c03-liyue-r23/logs/direct-r23p3.txt)在入水前相同位置的俯冲竖直速度均为 −16.706 米/秒。旧版下到 −8.988 米还在振翼。新版在 −2.552 米已为潜泳，至 −4.622 米松手悬停，浮至 −0.612 米后重新振翼到 8.189 米。只触发一次入水，沿用原水阻、上浮和翼键冷却。
- [构建与兼容验证](checks/c03-liyue-r23/logs/build-r23p3.txt)通过。统一启动页、游戏菜单和独立测试宿主的版本来源 src/practice/field-release.json。离线壳 e4b2d237ea46b258，包名 art.windstars.explore.r23p3，[内置文件逐个比对](checks/c03-liyue-r23/logs/package-r23p3.txt)通过。增加高空地平线下的薄云渐隐，继续复测相同机位与完整路线。
- R23.2 已通过[离线加载及重载](checks/c03-liyue-r23/logs/offline-r23p2.txt)、[五层画面](checks/c03-liyue-r23/offline-r23p2.jpg)、[四档横屏与缆车交接](checks/c03-liyue-r23/logs/host-checks-r23p2.txt)。后者末尾另启的全程步行测试在软件渲染并发时等到 120 秒仍未就绪，未进入路线。需单独复测。R23.3 从 tests/c03-field.mjs 的 POWER_ENTRY、TOUR、ALTITUDE 和 tests/c03-field-network.mjs 继续。未验证 Android 真机或实体手柄。

### C03 R23.3 · 全图体验包交付
- 游戏源码 d4f9ffe，独立制品 e283ce2 已推送。[Android 体验包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/e283ce27c308ec02da9e44044606cf596ffc9625/WindStars-Explore-R23.3.apk)与 [Web 资源](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/e283ce27c308ec02da9e44044606cf596ffc9625/WindStars-Explore-R23.3.zip)均已[回下载并比对](checks/c03-liyue-r23/logs/downloads-r23p3.txt)。原制品及正式应用保留。独立测试包使用临时证书，不共享旧应用存档。[试飞说明与对照](checks/c03-liyue-r23/README.md)。
- 安装包资源经离线模拟已进入风语草原，版本页显示 0.4.0-R23.3 · B24。继续复查地图与重启、绕飞和实录。恢复入口 tests/c03-explore-offline.mjs、tests/c03-field-tour.mjs 和 checks/c03-liyue-r23/encode.sh。安卓硬件帧率、发热仍未实测。

### C03 R23.3 · 从空岛到矿厅
- [同机位对照](checks/c03-liyue-r23/high-r23p3.jpg)确认高空山脊上方的亮带消失。[16 个起点与操控记录](checks/c03-liyue-r23/logs/arrivals-r23p3.txt)及[飞行、坠剑和低顶画面](checks/c03-liyue-r23/altitude-r23p3.jpg)来自全图 Web 版。键盘与模拟标准手柄均能爬升、平飞、俯冲、滑翔、收翼和落地。实测空岛坠剑落差 124.18 米，剑尖比双脚早 14 个物理步触地。触屏为 Chromium 模拟，未测手机或实体手柄。
- 继续用 tests/c03-field.mjs 的 TOUR 和 POWER_ENTRY 参数记录默认翼力的绕飞和俯冲入水。另以 tests/c03-field-network.mjs 复跑五层路线。

### C03 · 默认翼力连续实录
- [R23.2 触屏飞行](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/4fce4e0b218054060fed85d52d7153455c50c710/WindStars-Explore-R23.2-flight.mp4)已推送制品分支 4fce4e0。手动收翼落入镜月湖，上浮后转入划水。323 张连续帧，检查逐帧解码、时长与回下载摘要，详见 checks/c03-liyue-r23/logs/flight-r23p2.txt、video-r23p2.txt 和 download-flight-r23p2.txt。模拟时钟每秒 30 帧，未测安卓帧率。
- 同一路径的 encode.sh 现支持 direct 标题，用于 R23.3 自动收翼入水、再次起飞的独立实录。恢复入口 tests/c03-field.mjs 的 POWER_ENTRY、FILM 参数。

### C03 R23.3 · 默认翼力四方向连续绕飞
- [实景](checks/c03-liyue-r23/tour-r23p3.jpg)及[轨迹、高度与翼力](checks/c03-liyue-r23/tour.png)来自一次 Web 触屏模拟。草原起降，经森林、山峰、栖灯谷，水平飞行 1,659.24 米，最高 Y 132.72 米。翼力耗尽 4 次，每次滑翔恢复后手动再振翼。落地水平误差 0.66 米，全程未换点。6,434 步的统计和 441 行采样在 checks/c03-liyue-r23/logs/tour-r23p3.txt 及同名 CSV。
- 复现入口 tests/c03-field.mjs 的 TOUR=1 和 checks/c03-liyue-r23/plot.mjs。下一步逐点起降及同场五层往返。录像用模拟时钟，未测手机 GPU。

### C03 R23.3 · APK 离线资源与重新加载
- [包内画面](checks/c03-liyue-r23/offline-r23p3.jpg)与[原始日志](checks/c03-liyue-r23/logs/offline-r23p3.txt)基于制品 e283ce2 的 APK。Linux Chromium 使用 appassets 本地来源模拟，进入风语草原，确认 R23.3 · B24，飞行、滑翔、收翼、五层切换、地图正常。重载恢复到 L+2 流芳花园，原版 v2 测试值未改。无包外请求和脚本错误。此项未测安装流程、安卓 WebView 驱动或硬件帧率。
- 复测入口 tests/c03-apk-boot.mjs。选择「琉璃暗河」会站在悬瀑望台岸边，向前入水。继续进行完整触屏回归和五层连通实测。

### C03 R23.3 · 全图触屏复查
- [正常翼力飞行](checks/c03-liyue-r23/flight-r23p3.jpg)、[野外剑技、攀爬与暗河](checks/c03-liyue-r23/field-r23p3.jpg)和[实测日志](checks/c03-liyue-r23/logs/field-r23p3.txt)。16 个起点在常规顺序下可进入。突进、直刺、守卫浮空追斩与反击，2.58 米和 3.11 米翻越，暗河穿行与 L+2 地图通过。
- 另测从草原短时滑翔落地立刻选择「草原灵体」时，木桶正好滚到主落点，R23.3 安全拒绝了选点。下一处从 src/practice/field.ts 检查同一目标旁边的备用起点。未在手机或实体手柄上确认。

### C03 R23.4 · 有动态木桶时的选点
- 草原飞行 3 秒后，默认落点被滚动木桶占据。仅给「草原灵体」加东侧 1.25 米的备用位置，每个候选独立走相同的地面、胶囊、层级和存档恢复校验。若都受阻，保留原位置。未修改物件、飞行、战斗、碰撞或地图。
- [修复前读数](checks/c03-liyue-r23/logs/arrival-cause-r23p3.txt)与[修复后视图](checks/c03-liyue-r23/barrel-r23p4.jpg)。桶坐标相同。站稳后能锁定、突进和接直刺。重新跑完[全部 16 个起点的 2,880 步](checks/c03-liyue-r23/logs/liftoff-r23p4.txt)，均能起飞、滑翔、收翼、落地且冷却仍生效。内容包与迁移检查通过。本地端口受限的存档测试已单独复跑，结果在 storage-r23p4.txt。
- 恢复入口 tests/c03-field.mjs 的 BARREL 和 LIFTOFF 参数、tests/c03-apk-boot.mjs。继续核对离线包和实际逐点画面，未做安卓硬件验收。

### C03 R23.4 · 全图包与回下载
- 游戏提交 2b2c972，制品 92b2222。[Android 体验包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/92b222269e3aa4ddb09df500d13557afaa8c229b/WindStars-Explore-R23.4.apk)和 [Web 包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/92b222269e3aa4ddb09df500d13557afaa8c229b/WindStars-Explore-R23.4.zip)已[从 GitHub 回下载验证](checks/c03-liyue-r23/logs/downloads-r23p4.txt)。新测试标识 art.windstars.explore.r23p4，临时签名，与原版和此前试验版并存。地图与存档格式保持原状，进度单独保存。
- 已在 Chromium 模拟的本地资源来源进入风语草原。继续以 tests/c03-apk-boot.mjs 复查断网重载，LIFTOFF=1 检查逐点实景，tests/c03-field-network.mjs 检查同场跨层。Android 真机和实体手柄仍未验证。

### C03 R23.4 · 实景逐点复核与断网恢复
- [地表实景](checks/c03-liyue-r23/surface-r23p4.jpg)、[矿厅至高空](checks/c03-liyue-r23/vertical-r23p4.jpg)。16 处可起降，4 处有视线遮挡，后续用相同输入对照。完整构建、剑技与通行回归通过。APK 内置资源经 Chromium 离线验证，重载恢复流芳花园。未接 Android 真机。
- [R23.3 默认翼力入湖与再起飞实录](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/32be36d2a0c5f64fe8b8aa37c848857869193b4e/WindStars-Explore-R23.3-flight.mp4)已回下载核对。323 个画面连续且各不相同。恢复入口 tests/c03-field-liftoff.mjs，继续逐帧核对树冠、矿厅晶体和索道横梁。

### C03 R23.5 · 试验起点与镜头复查
- [相同操作的四处前后对照](checks/c03-liyue-r23/framing-r23p5.jpg)。用镜头到 3 个身体关节的视线检查真实网格，4 处各 4 个取样时刻，受阻 7 次降至 0 次。三处移动起点，一处只转向。入口 tests/c03-field.mjs 的 FRAMING 与 LIFTOFF。
- [新落点的坠剑与贴顶画面](checks/c03-liyue-r23/altitude-approach.jpg)。16 处站立、键盘、模拟手柄、触屏坠剑及屋顶余量通过，持续上升时人物被镜头隐藏，待修。继续在 tests/c03-field-altitude.mjs 复测，暂不交付此中间包。Android 真机未测。

### C03 R23.5 · 五层 16 个起点
- 复跑 30cb389 全部落点的默认翼力触屏起降。2,880 步，最大单步移动 0.213 米。每处检查站立、离地、上升、滑翔中的 3 条视线，合计 192 条均通过。画面见[地表](checks/c03-liyue-r23/surface-r23p5.jpg)和[矿道至空岛](checks/c03-liyue-r23/vertical-r23p5.jpg)。
- 继续复测持续升到洞顶时的镜头与触屏长距离绕飞。入口 tests/c03-field-altitude.mjs 与 tests/c03-field-tour.mjs。未测真机。

### C03 R23.5 · 洞顶镜头与离线包
- 在原 follow 路径内为全图室内飞行加入向上探测与跟随点下移，斜顶处沿原方向平滑降低视角并再次测距。没有改控制器、地图、翼力、碰撞、交通或存档。[相同操作对照](checks/c03-liyue-r23/mine-r23p5.jpg)。
- [230 步复查](checks/c03-liyue-r23/logs/roof-comparison-r23p5.txt)中隐藏从 73 步降为 0 步。中间版本出现过 34.44° 单步跳变，平滑处理后为 3.94°。[实景复核](checks/c03-liyue-r23/logs/arrivals-r23p5.txt)也没有人物消失或眼睛出画。124.16 米坠剑时剑尖先触地，14 步后靴底落地。
- R23.5 构建、协议和存档回归通过，独立 APK 与 Web 的 35 个内置文件一致。缓存 705f652150d8a8e9。恢复入口 tests/c03-field-altitude.mjs、tests/c03-apk-boot.mjs。继续断网复查、全图绕飞和原版回归，未测 Android 真机。

### C03 R23.5 · 体验包与回下载
- 源码 7a4137b，制品 e9a1fc1。[Android 独立体验包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/e9a1fc167ecb3621f00f4dfc9150029174dca748/WindStars-Explore-R23.5.apk)与 [Web 包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/e9a1fc167ecb3621f00f4dfc9150029174dca748/WindStars-Explore-R23.5.zip)已分别回下载，与原件逐字节相同。见[结果](checks/c03-liyue-r23/logs/downloads-r23p5.txt)。
- 包名 art.windstars.explore.r23p5，版本 0.4.0-R23.5（24）。使用临时测试签名，不覆盖旧版本，不读取正式存档。Android 8 以上且系统 WebView 支持 WebGL 2。未接真机。继续检查断网重载、全图绕飞和交通回归，入口见 checks/c03-liyue-r23/README.md。

### C03 R23.5 · 交通与水线回归
- [四种触屏横屏尺寸、缆车、陡坡、镜月湖](checks/c03-liyue-r23/logs/ui-cable-water-r23p5.txt)与[手动收翼入水的画面](checks/c03-liyue-r23/lake-r23p5.jpg)。缆车途中择点被拒绝，恢复后正常抵达山腰并步行离开。陡坡没有错误固定剑尖。镜月湖记录 235 个样本，视线未被水面隔开。
- 恢复入口 tests/c03-field.mjs 的 PANEL、ALTITUDE、RIDGE 和 WATERLINE。继续复查离线包、长途飞行和全图交通，Android 真机未测。

### C03 R23.5 · 内置资源、普通构建与触屏回归
- [断网加载 APK 资源](checks/c03-liyue-r23/offline-r23p5.jpg)和[隔离读档记录](checks/c03-liyue-r23/logs/offline-r23p5.txt)。只使用包内资源，五层均能进入，重载恢复流芳花园，不覆盖原存档。普通构建通过。模拟环境为 Linux Chromium，未连接 Android 真机。
- [触屏回归](checks/c03-liyue-r23/logs/field-r23p5.txt)核对了实战、攀爬、暗河、备用落点、全部起降和直接入水。60 Hz 直接俯冲入水在第 321 步眼睛和镜头位于水线两侧，继续检查连续画面。入口 tests/c03-field-entry.mjs，长途绕飞与原交通回归继续执行。

### C03 R23.5 · 连续绕飞实录
- [1.66 公里全图实录](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/1149a1e1dab44237331a7f7c00329ecf25f9b476/WindStars-Explore-R23.5-tour.mp4)与[沿途画面](checks/c03-liyue-r23/tour-r23p5.jpg)。6434 个物理步，默认翼力四次耗尽后重新振翼，最终回到草原。录像每秒采集 4 帧，6 倍速播放。制品分支 1149a1e 已回下载验证。
- [发布源码复跑对照](checks/c03-liyue-r23/logs/tour-comparison-r23p5.txt)的 441 个采样点全部一致。入口 tests/c03-field-tour.mjs、tests/c03-tour-record.mjs 和 checks/c03-liyue-r23/encode-tour.mjs。未测 Android 真机。

### C03 R23.5 · 收尾
- [直接俯冲入湖十帧](checks/c03-liyue-r23/direct-r23p5.jpg)和[逐步读数](checks/c03-liyue-r23/logs/direct-r23p5.txt)。进入游泳后镜头晚一个 60 Hz 物理步过水线，过水线瞬间可见深色横带，角色仍在画面中。全程一次入水，可重新起飞。复查入口 tests/c03-field-entry.mjs 的 ENTRY_FRAMES。
- 本轮以 7a4137b 的游戏和独立体验包收尾，后续提交只补充测试与实录。R23.5 已检查五层起点、缆车、暗河、连续绕飞及离线重载。完整无飞行五层往返与原 S2-X 全套回归沿用先前记录，未在本次收尾重新执行。未测 Android 真机和实体手柄。保留 B24、现有协议和独立存档。未合并分支。
