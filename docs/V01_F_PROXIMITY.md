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
# 以下仅是继续验证入口，不是通过声明
WS_F05_CONTROL="$F05_ROOT" node tests/v01-f-production.mjs n03 distance r2
node tests/v01-f-production.mjs n03 cycling r2
node tests/v01-f-production.mjs n03 enter r1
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
