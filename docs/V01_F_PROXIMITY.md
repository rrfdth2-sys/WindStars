# 溪风村 F06 · 区域按需加载，独立可撤销实验

仅 `feature/v01-f-proximity-trial`；从 F05c `4190857bbff8c97d56f05f3bc74bb2abba9ef8df` 分出。**不替代** `feature/v01-f-joint-dry-wet` 的 F05a 验收源、F05b/c 回执或 B24。无签名，无安装包，无线上部署，无新存档字段，正式准入 HOLD，Android 未测。

## F06a：宿主装卸合同及第一组证据

- 沿 [F05 还原步骤](V01_F_PRIVATE.md) 复用原 B24 离线资产和 E 路面工程，B11、G12 来源证明及 38 份限定输入。仍只有两户、14 件菜畦样板、干槽，未加入柜、灌溉、机械、水磨坊。F06 只延后这批模型和碰撞，**没有**把整个地形、水系或桥梁卸载，也没有缩减施工范围。
- `src/cartography/resident-window.ts` v1 以实际外扩多边形为准，角色或自由相机距边界 ≤160 m 开始预载；进入 80 m 雷达范围前未完成则**显式报错并阻止继续及写进度**，测试版不以空气墙、传送或假设施蒙混通过。160/208 m 是待测安全余量，非地形实测参数。距边界 >208 m 且没有模态页满 2 游戏秒（每帧最多计 0.1 s）才考虑释放。门户和田门需要同时回到初始状态，额外宿主钩子持有时也不会卸载。
- `src/main.ts` 按原当前位置 ID 原点还原世界坐标；近区与未知 ID 必须在原 `WorldCore.restore` 前完成验包和实体安装，远区不凭空造地基。全域地图主动请求同一批次；未完成时不画假物，地图标忙，完成后在同一视口重绘。挂接仅在离线 appassets 根入口、明确编译双开关下有效；无查询开关、测试钩子或新水体逻辑。
- `studio/forge/hold-terrain.ts` 借用原 Rapier 流式地形执行农田承托校验，原有角色区块不逐出，最多额外保留 9 块，释放时按实时玩家位置回收；旧代令牌不接管下一代。不替换角色位置，不开第二物理世界。
- [Web 指纹](../checks/v01-f/proximity/web.json) 记录 71 项、19,786,921 字节，清单 SHA-256 `35526e15b6988bc9909eecd9dd70000a8b772c10759f853ce8dcef86de6f3ee8`。这是离线 Web 测件，不是压缩包或 APK 哈希。未启用 near 的普通封闭构建逐文件与 F05a 71 项相同（清单 `1c01fa25581b085ee9084a058897e833a0dff2983677912c9c7759b506e044df`）；无私有开关的 Vite 默认构建 20 项与 F04 对照相同，使用 `build({base:'./',build:{write:false}})` 的 5 个产出及原 15 项 public 资源逐项比对 [SHA 清单](../checks/v01-f/lots/web-default.sha256)。
- [独立策略与真实物理借用](../checks/v01-f/proximity/lease.json)、[资源闭包反例](../checks/v01-f/proximity/closure.json) 单独列明，不冒充游戏结果。另跑 `node tests/v01-f-ground-trace.mjs` 通过 17 种图形/碰撞拒绝例；TypeScript `tsc --noEmit` 通过。
- 生产根入口 WebGL2、合成 v2 档、移动触屏浏览器：[两屋冷启、开门、走出](../checks/v01-f/proximity/rooms-cold.json)，cw-home / cw-loft 位置误差 0.0771 / 0.1216 mm；[缺 B / G 资源](../checks/v01-f/proximity/broken-missing.json) 均拒绝、原进度未改。设备/硬件表现不作推论。图片在私有回执，公开只保存散列。
- 未通过记录：[旧草地 x82,z68 合成点](../checks/v01-f/proximity/enter-r1.json) 未在预设位置复位，回到原草原安全点；待同基线比较，不能算跨带通过。[远距](../checks/v01-f/proximity/distance-r1.json) / [循环](../checks/v01-f/proximity/cycling-r1.json) 首次运行因测试夹具初始化顺序在宿主启动前失败，实测 NOT RUN；已修为可提升函数，留新编号重测。远距性能配对、反复开关地图、旧区移动、近区跨边、触图、农田与过桥需新的独立回执。没通过前保留 F05。

## 复现及回退

先按 F05 准备输入和相同工具链，使用未占用的本地 run ID，保留各次输出：

```sh
node tools/creekwind-build.mjs --unsigned-private-near-test n03
node tests/v01-f-residency.mjs n03
node tests/v01-f-production.mjs n03 rooms cold
node tests/v01-f-production.mjs n03 broken missing
# 各次回执及失败边界详见下文
WS_F05_CONTROL="$F05_ROOT" node tests/v01-f-production.mjs n03 distance r2
node tests/v01-f-production.mjs n03 cycling r2
node tests/v01-f-production.mjs n03 delayedFailure r2
```

`F05_ROOT` 需为另行只读保留的 F05a 带 inventory.json 与 web/ 的发布目录；不接受代理构建。回退只需使用原分支的冻结产物，或关闭独立 near 编译开关并验 71 件指纹。禁止用本实验覆盖发行目录。

## F06b · 远距、重复开图与缺件

生产树仍为 `be84a3348d9593e3689ea4763c390ce3d25b6a09`，本批只补测试和证据。测试时 Chromium 158、WebGL2 SwiftShader、844×390 触控视口，普通 appassets 游戏入口，无运行参数。下表仅限镜头和地点相匹配的[原草原远点 x0,z115 同次配对](../checks/v01-f/proximity/distance-r2.json)，保存点相差 0.350 mm。对照是 F05a，不是 B24。

| 实测 | F05a 常驻 | F06a 按需 |
| --- | ---: | ---: |
| 首屏不同资源数（其中 B/G） | 63 (38) | 24 (0) |
| 本地读取的不同内容字节 | 19,765,360 | 18,949,436 |
| 刚体 / 碰撞体 | 25 / 932 | 25 / 814 |
| 静态样本绘制 / 三角面 | 1,263 / 1,816,861 | 1,263 / 1,816,861 |
| JS 堆快照，字节 | 127,003,617 | 125,813,889 |
| 冷启等待 ms | 22,068 | 40,992 |
| 24 帧 RAF 中位 / p95 ms | 2,399.85 / 4,766.4 | 2,558.3 / 5,233.1 |

**仅证实**此点少读 815,924 B、少 118 个碰撞体，不是包体缩小（反而多 2,865 B）。同一台共享 CPU 上两次计时不同，实际此轮启动和帧耗时更长；不把软件渲染器、堆快照或一处站位推论为手机提速。F05c 的 +127 是另一站位 x240,z132 **B24 → F05a**，不得相减或声称全部消除。近区开销、全路径峰值及安卓真机仍需独立评估。

- [切图两轮](../checks/v01-f/proximity/cycling-r2.json)：实际点击地图，第一次暂扣批次响应直至点击全域；未装载时五点均不冒绘房屋，恢复后保留全域缩放，两个真实地基有房色、三块预留地无房色。两轮碰撞体均为 814→932→814，25 刚体不变，实测共 76 次 B/G 离线读取；**每次完整卸载后的开图都会重读**，非零成本缓存，也不是 RAM 无泄漏证明。
- [远距首次开图缺失阁楼文件](../checks/v01-f/proximity/delayedFailure-r2.json)：故障态可见，地图关闭，游戏未放行，完整 v2 存档前后相等。复现 `node tests/v01-f-production.mjs n03 delayedFailure r2`。
- [F06a x82,z68 点位隔离归因](../checks/v01-f/proximity/stone-control.json)：原 `src/world/plots.json` 的石块中心 (81.59412,68.71019)，径向距离 0.818 m，小于该石块与恢复胶囊合半径 1.011904 m。复用真 Rapier 及同一 Physics.canStand，裸地可站，仅合入该块即拒绝，z72 对照始终可站。仅为隔离归因，未修改旧石块或放宽验收。首测点位由 `be84a33` 的 enter 命令重放；新脚本 enter 改用 z72，stone 以首轮原始回执定位，同 B24、F05a 实包资源复核另记。

## F06c · 真实触屏移动与档点保护

同一 F06a 源码 `be84a3348d9593e3689ea4763c390ce3d25b6a09`、n03 产物（清单见上），只扩充验收。使用合成档经正式装载，测点间**分别冷启**，不把局部触控行走相加写成一路连续行程。

- [预加载带触摸进出](../checks/v01-f/proximity/enter-r2.json)：风语草原 z≈72，实测 x82.000 → 93.877 → 81.965 m。越过 x≈88 触发带时从 0 个私有文件到 38 次读取，25 刚体不变，碰撞体 806→924；折返仍在滞回区，不重读。这一小段仍是旧区，不是新区边界。
- [独立边界往返](../checks/v01-f/proximity/edge-r1.json)：z≈132 的真实 x248 新旧接缝，x239.999 → 251.173 → 245.231 m。用触摸摇杆跨界并原路返回，实际 v2 进度中的 ID 为 `windstars.base.site.meadow` → `windstars.base.network.creekwind` → 原 ID，未用传送。
- [失败档对照](../checks/v01-f/proximity/stone-r1.json)：以首测原始错误点 x82,z68 分别加载 B24 已签包内 Web 文件、F05a、F06a。三者均回到同一个旧草原安全点，不以此点作为成功通行；不修改已存在的岩石或旧档恢复规则。
- [触摸地图](../checks/v01-f/proximity/quick-r1.json)：原小图和大图均检出两栋真实房屋，三个空地不显示房屋。平移后 0.7 ms 及延后 1,485.3 ms 触发缩放，采用与 F05c 相同的脱离页面逐像素校验，两个结果一致（RGBA SHA-256 `c670bba8f083f2793e6508f0df368f67042bace11c9e005a4b84bc745f109edf`）。

复测时先保留原始 `checks/v01-f/proximity/enter-r1.json`，勿用新版 `enter` 覆盖老记录。B24_ASSETS 指原签名包内离线资源目录，另见 [F05 配对说明](V01_F_PRIVATE.md)。复制输出到全新 run ID，仅在原产物目录下生成回执，非安装。

```sh
node tests/v01-f-production.mjs n03 enter r2
node tests/v01-f-production.mjs n03 edge r1
WS_B24_ASSETS="$B24_ASSETS" WS_F05_CONTROL="$F05_ROOT" node tests/v01-f-production.mjs n03 stone r1
node tests/v01-f-production.mjs n03 quick r1
```

[农田和木桥](../checks/v01-f/proximity/field-r1.json)：冷启站在真实门把位置，点按开启后从 x307.387 行至 x312.342 m。另从近岸沿桥穿过中点到对岸并返回，实测 z85.042 → 72.598 → 60.089 → 85.990 m。地标取自游戏存档，不以此冒充每一步都有独立接触读数。复测：`node tests/v01-f-production.mjs n03 field r1`。仍是干槽，不新增水流或其他资产。

本提交一并保存分开的开门后远离测试入口 `heldOpen`，结果另记；不把传送当成连续路径，也不把关门循环推论成开门不丢状态。

## F06d · 已打开的活动构件不会因一次远离被回收

[打开一扇门的两次独立实测](../checks/v01-f/proximity/heldOpen-r1.json)：\`node tests/v01-f-production.mjs n03 heldOpen r1\` 读取同产物的关门对照 \`cycling-r2.json\`。一次在单层户内打开木门，一次在菜地打开田门，提示均变为关闭指令；均从游戏地图**使用原有传送**返回旧草原，绝不作为步行接驳证据。按游戏每帧最多 0.1 s 计，远端分别观察 49 帧 / 4.250 s 和 56 帧 / 4.283 s，均超过两轮 2 s 的释放时限。

关门对照会降回 814 个碰撞体，而单独留上述任一门打开时，远端实测仍为 25 刚体、932 碰撞体。重新开关全域地图后相同；各轮 B/G 自启动总读数始终是 38，无重取。此项验证的是**本会话保留这一批对象**，不是证明远端不可见门扇的精确角度，也未改变旧档协议。开门后不再靠近并关门会继续占用这批对象，不能同时计算远端卸载收益。

### 对下一轮联合验收的限制

冻结 QA 仍使用 F05a。F06a 是分支实验，不得用较少的首屏读取替代真机帧时、峰值内存、连续从远处走完全段并回程、任意门槛恢复、带版本界面打包或正式素材准入。安卓真机与 APK 更新均 NOT RUN；灌溉、水磨、柜体和其它占位建筑未加入。若继续试用，应独立对照 F05a，不能覆盖其 QA 目录。

## F07 · 一次自然触屏长路线验收，保留首次停止点

[测试原始回执](../checks/v01-f/proximity/continuous-r1.json) · [从原始轨迹复算的局部性能](../checks/v01-f/proximity/continuous-r1-motion.json)。运行源码仍为 `be84a33` 的 n03，F05 使用冻结 `49de70a` 的 f03；均走普通离线根入口，逐文件校验，不改生产产物。计划为旧草原 x82,z72 起步，越过约 x88 的预载带才到 x248 地图接缝，接着两户、菜地、桥、返旧区，同一会话不传送。在不改宿主输入、碰撞、存档或时钟的条件下，脚本读取原小地图实际绘制的平移参数，走真实 Chromium 触摸输入；没有人工位置写入、暂停帧驱动或假调试场景。

**连续验收 HOLD**：F05 的短对照停在 x106.114，F06 通过预载带并收到 38 项资源，但脚本松杆后停在 x106.838，相对计划停点 x106 偏 0.838 m，超出 0.255 m 组合测限。保留这次真实触控失败，不放宽瞄点。原始轨迹的最大单绘制位移 0.462 m，仍在旧草原，没有加载故障或异常传送证据；仅凭本次不能把停点偏差归因于 F06 加载、物理或正式地图。**x248 接缝之后各站、长路线返回及同一整档冷启 NOT RUN**。不把 F06c 的局部通过当作这次长路线通过。

| 同机软件渲染、旧草原同一移动带 | F05 常驻 | F06 按需 |
| --- | ---: | ---: |
| 首屏就绪（ms） | 17660 | 14133 |
| B/G 首屏 → 经过预载带后 | 38 → 38 | 0 → 38 |
| x83–105、z≈72 绘制间隔样本 | 54 | 51 |
| 绘制间隔 p50 / p95 / 最大（ms） | 386.15 / 864.6 / 1085.6 | 414.6 / 832.4 / 952.7 |

F06 38 项离线资源的读取应答在 167.5 ms 内返回；真实坐标 x88.239→88.701 的 537.7 ms 绘制间隔包住这段读取。它不是解码或物理挂接完成耗时，更不等于与 I/O 存在单一因果。本次首屏时序和局部帧间隔结果混合，不能认定 F06 整体更快或更省电。

**保留 F05 作为 B25 已冻结的 Web 联合验收起点，F06 不默认提升。** F05 启动加载更多，但避免移动中挂接和活动门的额外驻留状态。F06 有减少远端首读和碰撞体证据；开门离开时必须继续驻留，不能同时计算这部分收益。Android 真机、性能峰值、功耗、最终签名和覆盖安装 NOT RUN。未改 F05/B24，也没把任何岸线、灌溉或新素材借此进发行。

复跑时复用现有 n03 与冻结 f03、已核验 B24 真实包内离线资源。测试 ID 不能覆盖旧回执；本批未做第二次全路线。未来若要推进，应先记录原生触点确认与松杆到停稳的滞后，改善测试控制器而不放宽停点门禁，再做整段和真机门禁。

```sh
WS_F05_CONTROL="$F05_ROOT" WS_B24_ASSETS="$B24_ASSETS" node tests/v01-f-production.mjs n03 continuous r1
```

## F08 · 两户共用图像，独立分支，不替换 F05

仅 `feature/v01-f08-dwelling-pixels`，从 F07 `3fb4e2d` 分出。保持 B/G 文件、地形、碰撞、门和存档不动。先验两份 GLB 整体哈希；原 `Resources.gltf` 内按内嵌 PNG SHA-256、采样设置与图片语义在**同场景、仍挂接**的两户间复用 Three.Source。材质持有各自的 Texture；引用清零才关闭图像，拒绝全局 Three.Cache，缺少原生 ImageBitmap 时退回原加载器。仅在 near 实验开关内启用；回退到 F07 即取消此变化。

- [逐文件校验](../checks/v01-f/pixels/isolation.json)：未开 near 的私有生产复建命中冻结 F05a 的 71 件指纹；原 near 对照命中 F06a。F08 仍 71 件，19,788,199 B，**多 1,278 B**，38 份 B/G 共 767,702 B 完全相同。资源正式准入 HOLD。
- [独立加载器实测](../checks/v01-f/pixels/decoder.json)：两份原始民居 GLB 并行解码，11 个材质贴图引用不变。SwiftShader WebGL2 两个视角、先卸阁楼后剩余单层房两个视角，四组 RGBA 哈希逐组一致；渲染器登记纹理 11→7，单户仍 5，全部释放后 0。过期句柄、异场景隔离、原生解码中途撤销、单个解码失败、无 ImageBitmap 回退均验过。该夹具不是整局游戏或手机显存实测。
- [原有窗口与 Rapier 借用测试](../checks/v01-f/pixels/lease.json)通过，未改物理或 F07 的松杆判据。F07 长路线仍 HOLD。Android、签发和覆盖升级 NOT RUN。

复现用上文原有私有输入，各目次在独立输出目录运行。F06 对照使用其既有验收产物或 `3fb4e2d` 在独立工作树中相同命令的产物，清单必须等于 `35526e15…`。本次未将私有模型或构建缓存写进 Git。

```sh
node_modules/.bin/tsc --noEmit
node tests/v01-f-private-closure.mjs
node tools/creekwind-build.mjs --unsigned-private-near-test p08
node tests/v01-f-residency.mjs p08
node tests/v01-f-rustic-pixels.mjs
```

### F08b · 离线生产入口，经两轮冷装卸和一次热重开

[原 near 对照](../checks/v01-f/pixels/pixelControl-r1.json) / [F08](../checks/v01-f/pixels/pixelTrial-r1.json)，运行源码 `c023b4f`。普通 appassets 入口、合成 v2 旧草原进度及原生触屏；仅观察浏览器原始 createImageBitmap 的 Promise 和 close，逐个与 GLB 内 PNG 的 SHA-256 匹配，不改原时钟、物理或包内代码。远端冷启两者均不读村庄文件；点全域图才加载，盖住读取期间未提前画房屋，完成后两户存在、三处空位不出现。首轮立即关开没有重读或重解码，等回收到 814 个碰撞体后再开图恢复 932，再次关闭又回到 814；各阶段刚体数 25。两轮都回到旧草原，无永久图像缓存。

|同一对房屋|F06|F08|
|---|---:|---:|
|单次激活存活图像数 / 热重开|11 / 11|7 / 7|
|按所见像素折算 RGBA8|720,896 B|458,752 B|
|两轮共解码 / 实际关闭 / 遗留|22 / 22 / 0|14 / 14 / 0|
|两轮 B/G 实际总读数 / 字节|76 / 1,535,404|76 / 1,535,404|

每次驻留少 4 份解码图像，**256 KiB 仅为 RGBA8 等效差值**，不算整机内存、压缩包、帧时或设备功耗改善。浏览器观察器不参与帧时配对。复测：在同一测试源码下分别指向原 F06 目录（下例 `base08`）与 F08 产物，运行 `node tests/v01-f-production.mjs base08 pixelControl r1` 和 `node tests/v01-f-production.mjs p08 pixelTrial r1`，每次使用未占用的 run ID。
