# WindStars V0.4.0 · 集成与收尾交接

核验：2026-12-13，北京时间约 20:50。仓库：https://github.com/rrfdth2-sys/WindStars 。本文件是集成前冻结点，不是 V0.4.0 通过验收的声明。证据分为 **独立复验**（不是开发者自报）、**分支记录**（核对了提交及原始日志，未独立执行）、**NOT RUN**（无通过结论）。

## 1. 授权和唯一写入者

- 总集成代理仅在新建 `feature/v040-integration` 写入。允许在此分支合并、择取、适配。禁止直接修改或合并 main / develop，禁止删除、强推、覆盖原专项分支。其他人员只读审查、在各自副本测试，或提供缺陷和补丁建议。不要启用自动发布。
- 确认本机干净后，**从 Build 10 精确提交** `68db6691db6324bb4cae04149b0cb4a4a49157a2` 起步；其 Git 树 `6753fc3b2d2da0fbb36371ed99cfb9c653e48392`。不要从 `develop@f5043d1a79cc72edb401c28019b2d764f6d089e4` 重建游戏；它仍停在文档阶段。
- 原工坊两支基于 Build 9 的 `4bae5c6`。C03 基于较早缆车修复 `e01f5f6`，少了 Build 10 后续两笔。不要直接采用两者的 Android 清单、版本号、构建脚本或旧站房坐标。
- `handoff/ai-resources@ed8876648fc6816d94af533eec9a878810f2e426` 已读但部分内容仍停在 Build 8。最新实际 Git 引用、树和原始测试日志优先。本文件之后若分支变化，保留固定 SHA 并显式列差异，不能静默改基线。
- 不新增大型系统、关卡、NPC、战斗或引擎。保留一个 WorldCore、Rapier 步进、控制器、渲染循环、音频总线和存档链路。每个阶段单独提交、测试并推送。失败时停在本阶段，不把后续接上掩盖问题。

## 2. 各线冻结点与验收证据

| 方向 | 固定远端 | 已通过的范围 | 未完成或不可直接使用 |
|---|---|---|---|
| S2-X / 缆车 Build 10 | [68db669](https://github.com/rrfdth2-sys/WindStars/commit/68db6691db6324bb4cae04149b0cb4a4a49157a2)；本地 `db5ef5a` 清洁 | 五层连通、地下双出口、干路/潜水、四线九站；老屋未改，新站净空、实体舱门遇阻重开、关门后才起步、停稳再开、可见传动。独立复验双向各 1,423 个碰撞步、驻站上下车、防夹与双向加减速；分支记录完整五层 33,827 步。APK v2/v3、包名、ZIP 与资源一致性已核对。 | Android 真机、帧率、旧包覆盖 NOT RUN。B9 一次性签名未保留；B10 的 `art.windstars.realm.s2x.cablefix` 不能覆盖 B9 或原版。原包名 `art.windstars.realm` 不动。 |
| S3-E · 批量/生产 | [30f23cc](https://github.com/rrfdth2-sys/WindStars/commit/30f23cc66d90e6f9b46559742c86eb45c2b14e0d) | 分支日志：批量移动/删除/锁定/再生成/撤销重做、断路与出入口检查、水数据草稿校验、导出门禁；改版 83 实例、91 个要素、262,539 近景三角面，记录 9,150 步。未将此前仅开发预览当作正式发布验收。 | 这条线不是已交付网页包的来源；批量和水域接口与另一支需要同时验收。 |
| S3-E · verified 发布 | [47fb6c2](https://github.com/rrfdth2-sys/WindStars/commit/47fb6c212a198903a6267b9082f39dba74634e3d)；本地 `ee412ab` + 冻结补丁 | 独立复验 14 种局部笔刷、撤销重做、六类路径规则、可复现编译、面板检索/放置/锁定/组合、无效 JSON 拒绝；栖灯谷独立试走 9,153 实际物理步复现房屋、桥、洞、召回、乘梯及读档；精确网页包通过正常开局、隐藏调试、断网重载、可选包安装/传送/持久化/卸载和正式存档隔离。Python 本地启动器核验所有 21 文件及拒绝篡改、未列明路径。 | 已按用户指示停止泛工坊新功能和附加收尾，不做新 APK。较早 `wG5hyB` 是错误开发模式构建，禁发。最终可用包来自 `tBjFrz`。第四节保留未推送的本地草稿，未验收。 |
| E09 | [63cf17e](https://github.com/rrfdth2-sys/WindStars/commit/63cf17e03bc7e593bbd5b61fd004cf57e3f2f80c)；本地 `d585ddd` 清洁 | 独立校验 Nature 68 / Village 176 模型，两 ZIP 来源、CRC、SHA、CC0；244 缩略图与中文检索，15 可放置，229 仅候选；未获审核不能进运行时。试走实测 77 近景实例、51 LOD、57 Rapier 实体（51 圆柱、6 盒）、20 无碰撞装饰，重复增量资源 0 B；6 模型+2 LOD、9 纹理、7 材质，独立子集 6,864,656 B。已核对 Studio 共用基线的 37 个集成文件与 E09 blob 一致。 | 15 个通过准入不是 244 个都可用。4 个 SFX 无可验证实物；BGM 已核对候选但不发布。KTX2 试验只压缩 2 个审核纹理，6,191,024 B（-9.81%）仍是候选，不替换正式资源。安卓耗时与显存 NOT RUN。 |
| C03 | [c5ae8c4](https://github.com/rrfdth2-sys/WindStars/commit/c5ae8c4387846a25777d0b416d03359a37524a73) | 分支记录：脚锁/IK、急停/攀顶、浮姿、潜泳相位、飞行动作、29 项宿主检查、五层 33,935 步、回归车门和内容包；首次某些导航超时后放宽等待原断言重跑。18 组实际画布前后帧已在仓库。 | 本次核验源码、原始测试日志和 SHA 记录，未独立运行 C03 分支。原 Codex 末轮额度中断，Dot 本地和 Library 未找到对应二进制，不能声称已取到或交付。局部长发/衣摆/尾相交、触屏自然度、设备 FPS NOT RUN。不要用原包名版码 9 覆盖 Build 10。 |
| S4-W | [aedd7b3](https://github.com/rrfdth2-sys/WindStars/commit/aedd7b35e544c9b9290aff6f557e0743502d573f)，本地 `b363b40`，树 `1ba2c0620a25ce9221e59e3874c6c4fdc244cf65` | 独立复验 8 个初始水体/4,980 点、瀑布落下/分流/泡沫/远近档与隔墙声音、顺逆流、浸没/上浮/木箱浮力/读档、四级光学、11 个生态区避障和停用。连续双环从新档 14,693 步/3,681 游泳步，无传送或飞行；七地标、峡谷顶部碰撞、镜月湖沉没遗迹出水、暗河双口及回地表均通过。 | 只冻结证据、录屏和隔离 Web 打包。W08 为未验证草稿，未入正式水体，且不是兼容内容包。没有与 C03 或整套工坊实机集成；Android 真机、FPS、设备内存 NOT RUN。 |

## 3. 已定位的分叉和接口债务

**工坊两支。** 最近共同点 `82b0d54f3215b4a93ae8c9c230a835901894abda`，两边各有 2 个后续提交。以该点做逐文件比较：`30f23cc` 提供 `studio/forge/edit.ts`、路网/水草稿和批量命令；`47fb6c2` 提供黑盒生产验收、静态本地启动器、SHA 逐文件校验和发行门禁。两支的 `tools/forge.mjs`、`studio/forge/{compile,validate,spec}.ts` 单文件三方文本检查未见冲突标记，**不代表 CLI 命令注册、证据门禁和版本兼容没有冲突**。发现 `DEVELOPMENT_PROGRESS.md` 一处文本冲突。保留双方历史进度；统一一个 CLI 入口、一个工程 schema、一个生成器和一个校验链路，分别执行 `test:forge`、编辑面板、批量/锁定、局部重生成、Launcher 与生产黑盒；锁定对象必须保留。

**C03 × S4-W。** 最近共同点 `e01f5f6309ef376314ed328f184b46309d3365dd`。同改 `src/{game,physics,main,audio,sky}.ts` 和 `src/sound/types.ts`。独立按固定 SHA 对这 6 个文件逐文件做 3-way 文本比较：`src/game.ts` 两处硬冲突（MotionSample 与新水源 imports；warp 中的运动采样及尾流重置）；另外五个文本能自动拼合，但以下语义必须人工验：
1. S4 的 `pool(p,time)` / `waters.sample` 是唯一水面、流速、深度来源，按世界层识别，断开旧 `strata.pool` 对运动链路的重复判定。S4 水体入/出迟滞与安全坡面保留。
2. 使用 C03 的原 `Traversal.step → Physics.move/Rapier → commit` 单步链路。将 `Water {surfaceY,current?:Vec3}` 输入给原 `stepSwim`；一份浮力、相对流速阻力、推进相位与短悬停。刚体可复用 S4 `propDelta`，不要把角色第二次冲量叠上去。恢复仓位时同时重置 MotionSample、Traversal 和 S4 尾流，不做两套 wake。
3. C03 的 AnimationParams / MotionSample 提供相位、动作、相对速度、深度和脚锁；动画只改 pose，不改胶囊。S4 的涟漪、水下雾、音频滤波/瀑布和视觉事件优先共用，C03 如需手部水花或划水声可通过事件桥单次触发，不出现重复雾、粒子、声音或 Mixer。沿用 60 Hz 宿主与缓存数据。
4. 保留 Build 10 缆车联锁、稳定站点 ID、兼容旧泊位存档。用一条含起步、制动、逆水、入水、贴底、潜泳停顿、上浮、爬岸、移动平台和读档的混合路线验证；独立分支测试不能代替集成结果。

**工坊 × 水体 × E09。** 工坊 verified 与水体同改 `src/{land,main,map,sky}.ts`、`src/world/{strata,world}.ts`；处理顺序：先地形/河床与碰撞来源，再图层识别与永久 ID、入口规则，再渲染和地图 UI。保留 V2 边域试走隔离，不把草稿应用于正式世界。工坊批量支线 `studio/forge/water-api1.ts` 有早期 `Body/WaterPlan/readWater` 的重复拷贝；水体冻结版 `src/cartography/water/schema.ts` 才有 habitats/relief/vaults/landmarks 与边界、预算、稳定 ID 的后续字段。迁移旧草稿时使用**同一个运行时数据验证器**加窄适配，不保留第二套解析器或二进制流水线。W08 未验不能默认交付；最小有界闭环可在原开发工具中读入、校验、预览或导出，不扩展内容协议 1 的权限。真实相机、流场 debug 和预览只放开发端。
E09 的 `assetById/queryAssets/selectAssets` 及审核 allowlist 只保留一份；正式用固定 `qtn:` ID、许可证/哈希，生成增量可按需配依赖，不重复导入已存在的核心 `scenery.glb` 或整个素材仓。禁止把 Studio、目录索引（开发版）、源码调试入口或签名材料打进 Android。模型较近的遮挡属于艺术/可用性审核，不因零物理冲突自动通过。

## 4. 本地未推送、成品与下载诊断

交接包中的 `hold/studio/` 是停止前对未提交文件的保全，不写回工作树：`tracked.patch` 包含 6 个已跟踪改动；`untracked.tar.gz` 是 `studio/examples/jade-{edits,query,trees}.json`、`studio/forge/changes.ts`、`tests/forge-clip.mjs`。原基线 local `ee412abdcaae9c23e10ff0c7cc14764e54dc70cf`、remote `47fb6c212a198903a6267b9082f39dba74634e3d`，同树 `04260c95b9f846ddb86cd9b9fd0d7404b734f85a`。恢复前先解包核对路径并 `git apply --check`；仅逐项选择当前需求缺失且可测试的内容，不照单应用。原副本未重置。另已核实独立本地桥视频 `WindStars-Jade-Bridge.mp4` 7,462,715 B（SHA `65506909aae90588e9fa206f630ffc9699e500fb6999a66e239ffc52dd08663e`），这是演示，不作为正式验收。

`hold/water/w08-untested.patch` 是冻结时的水域工具初稿，5,264 B，SHA `e237edad90c6a374532dbbf2975a3531e24bbe03317e1d0961fc18f226d9ad54`。W08 明确 NOT RUN。摄录、图和性能结果与游戏代码分开记录，不能将视频存在等同于通过 0.4.0。

| 成品或候选 | 可核查的来源 |
|---|---|
| S2-X 0.3.4 B9 | 体验 APK、Web、`朝露西庭` 内容包、原签名套件、33 张证据已私聊交付；[原签名与 SHA 日志](https://github.com/rrfdth2-sys/WindStars/tree/4bae5c6/checks/s2x)。B9 给历史回归，不是当前基线。 |
| 缆车 0.3.5 B10 | 体验 APK、Web、evidence ZIP、MP4 已交付；[交付及测试](https://github.com/rrfdth2-sys/WindStars/blob/68db6691db6324bb4cae04149b0cb4a4a49157a2/docs/S2X_CABLE_B10.md)。APK SHA `cf740978ec7a9e559e9df8782a3ceeff26ab03cd3eb4ce2862a09fb45520cfc7`；Web SHA `a72af62018061b3d25c1f9a0249aa1f39103e699af32bbc28eebeece2c0384c2`。 |
| 工坊栖灯谷 | `WindStars-S3E-JadeValley-Web.zip` SHA `e4d73b6097a8efe143a7d868f96e18af4e220f342269746b6af861379933ca83` 已交付；`windstars.lantern-terrace-0.3.4.wind.json` 已交付，仅望灯台。三张游戏截图已交付；已核对本地桥视频，但不强制继续发布它。 |
| E09 | [接口、素材送审与复现说明](https://github.com/rrfdth2-sys/WindStars/blob/63cf17e03bc7e593bbd5b61fd004cf57e3f2f80c/docs/E09_ASSETS.md)。源码、报表及筛选记录在 Git；本地子集和纹理压缩为可重现开发产物，不等于游戏运行包。 |
| C03 | [官方项目分支摘要和实景帧](https://github.com/rrfdth2-sys/WindStars/blob/c5ae8c4387846a25777d0b416d03359a37524a73/docs/C03.md)及 [四个二进制的 SHA 记录](https://github.com/rrfdth2-sys/WindStars/blob/c5ae8c4387846a25777d0b416d03359a37524a73/checks/c03/SHA256SUMS.txt)。未取得实际预览 APK、未签名 APK、Web ZIP 与 13.83 秒视频时标为未核对，不虚构下载；必要时从源分支复构。 |
| 水体专项（非 0.4.0） | 冻结 `WindStars-S4-W-Web-aedd7b3.zip` 13,352,735 B，SHA `9a2037c51b03fc881544ccd509e1daef09b8fe0f5aa36908ada80ec52bb6dd8e`。14 张最终图、6 对匹配机位、连续下潜录屏与性能报告分开归档。独立专项包不含 C03 或工坊，不生成新的 APK。 |

## 5. 集成顺序、回归门禁和交付

1. **G0 Build 10**：在集成分支只提交验收记录，先跑 `npm run build`、`npm run test:protocol`、`npm run test:storage`、`CHROMIUM=… FAST=1 node tests/grand-tour.mjs`、`tests/cable-clearance.mjs` 和 `tests/cable-interlock.mjs`。保存版本码、旧停靠点、样本旧包/旧存档和渲染对照。基线失败先复现，不改断言掩盖。
2. **G1 S3-E 合流 + G2 E09**：按共同点做两个增量，保留批量编辑和 verified 的离线发行；37 个 E09 文件按路径/哈希去重。测试 `npm run test:forge`、`tests/forge-editor.mjs`、`npm run forge -- trial`、`tests/forge-launcher.py`、`tests/forge-production.mjs`；另审 244 中文检索、阴影/LOD/碰撞、候选不落地、SHA/授权/未使用报告以及重复增量 0 B。分别在阶段通过后提交，工坊程序留在开发产物。
3. **G3 C03**：保留版本码/包名策略和 Build 10 机械；运行 `npm run test:c03`、`npm run test:traversal`、障碍、五层、站内穿模、移动平台动作、旧矿道/湖与回档，确认不仅动画能动。绝不回退 Build 10。
4. **G4 S4-W**：按上述单一 controller/effects/optics 归属整合。运行 `tests/s4-field.mjs`、`s4-falls.mjs`、`s4-motion.mjs`、`s4-optics.mjs`、`s4-ecology.mjs`、`s4-dive.mjs` 及 C03 混合回归；五层原路、镜月湖/暗河双环、交通/水中重载、同 XZ 不同层、非法位置回退全部重跑。必要水工具保留工程数据闭环；未完成即列 NOT RUN，不扩大上线范围。
5. **G5 全部集成验收**：同一正式候选提交复跑协议/旧签名样本/存档/旧内容增删/断网沙盒/卸载回永久地图等；用相同机位和固定画质展示瀑布及人物动作。统计桌面性能时注明软件渲染、分辨率、帧耗时、绘制次数、内存可测范围及粒子预算；安卓实机另列 NOT RUN，不能用测试物理步数推断 FPS。
6. **公开给用户验收前**：交付完整源码、独立签名 Android 测试 APK、离线 Web、工坊开发工具、资源索引与 AI 指南、游戏实录、测试/恢复文件。用不同包名保护原应用；导出旧存档再在体验版导入，不卸载原版，不寻索钥匙。签名/包名/版本码/21 资源等用 SDK 核验；非原签名不宣称覆盖安装。交付 SHA 清单、可复现命令、异常及下一步。**只有用户验收确认后，才考虑另行授权合并；本轮不合并。**

### 给接手代理的一句话

从 `68db6691` 在独立集成分支执行 G0–G5，固定各专项 SHA 和本地 WIP 来源；先单项过门禁，再串下一项；唯一写入者负责合流，测试组只在隔离副本验证。看到未经验证的旧包、重复水体/角色控制或不可达存档，停在当前阶段写明复现和恢复点，不另起大功能。

已附 GitHub 源与可恢复工作区补丁。视频、网页包和 APK 各有本身的验证范围；整个 V0.4.0 在集成前尚未构建或验收。

**额外 P0 发布阻断项：版本号与内容兼容 ABI 分离。** 现有协议 1 包含 `requiresCore >=0.3.1 <0.4.0`，基础包依赖可为 `^0.3.1`。不能仅把用于内容校验的版本常量改成 0.4.0，否则安装、加载或目录筛选可能直接拒绝旧包。设计建议：App/Android/网页标识叫 0.4.0，协议 1 的兼容能力版本显式保留已知 0.3.5 兼容线，安装、依赖和目录共用这一语义；不要放宽白名单或悄悄重写用户包。必须以真实旧包、危险类型负测、离线安装/重载/卸载、旧存档回退结果决定是否允许发布，此处是待验证修复策略，不是已经通过。
