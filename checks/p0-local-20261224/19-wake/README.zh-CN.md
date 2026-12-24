# P0 第 19 阶段 · 全唤醒计数与停车缓存独立接入

**PASS** 原失败顺序与原断言、原生求解和建树计数、封闭件完整性、两条实际入口的限定回归。**HOLD** 默认发布、启动表现和 30 / 60 / 120 FPS。**NOT RUN** 本阶段无探针的 FPS、新核心整合版、Q1 / 真实高画质、手机和 Android、长途载客全线及正式签发。

## 给 M02 的最小路径

在匹配的第 16 阶段上只取第 18 阶段提交 `69aede0cb1ed99b89fc8a996b7ba4f45b79ecb9a` 的两个运行文件。无需第 17 阶段的求解区模块，也不依赖本次统计修正。保留 16 的全部原选项，加 `VITE_WS_PRIVATE_P0_CLEAR_MEMO=1`，不设置或显式关闭 `VITE_WS_PRIVATE_P0_SOLVER_REGIONS`。保留私有统一入口、关闭的原升井接收端、外部地形及 Rapier 0.17.3。移除停车缓存开关或设 0 后重建即可回退。

在候选根目录使用第 18 阶段 changes.patch 的实际路径。校验通过后才应用。若核心已有不同的道岔或车辆筛选实现，须先复核，不覆盖模块。以下命令已在独立副本核验，未直接修改 M02。

```text
git apply --check --whitespace=error-all --include=src/cartography/m02-transfer-native-fixture.ts --include=src/world/parked-occupancy.ts checks/p0-local-20261224/18-parked/changes.patch
git apply --whitespace=error-all --include=src/cartography/m02-transfer-native-fixture.ts --include=src/world/parked-occupancy.ts checks/p0-local-20261224/18-parked/changes.patch
```

- 输入补丁 SHA-256 `50365924ab3e3b34bb85ec52d80d5d94e3b090c6ed3a0dcc8a30334160132c91`。道岔模块的前像 SHA-256 `aedce9b5516457eb5de246e8605e77fb35acb81b55ab5f7886a321f878ae7e1f`。停车辅助模块须不存在。逐一核对前 17 个清单，两个路径均未被先前阶段改动。对副本应用后严格只出现两个源文件，核对后像并实际逆向恢复初始字节。详见 apply.json。
- parked-only 的审计加载器读取第 16 阶段两份原物理源码并校验固定 SHA。任何求解区模块加载都会失败。用同一加载器在真实站场、原 Physics、封闭链、858 刚体和 55,392 碰撞体上比较开关两侧。26 组观察一致，4 次占用扳动都被拒，原世界形状调用 1,932 → 968。停车 6 步后两侧都实际进入局部索引，封闭件启用 2,339 / 52,211，原生调用和缓冲器保护保持。包含排队运动、占用、旋转、尺寸、改标签、禁用、过期索引和刷新后的阻挡。原生隔离样本仅为安全验证，详见 native.json。
- 完整入口确认原 16 版本第 31 步累计 intersectionWithShape 14,939 → 9,511。稳定停车的 21 个剖析步内，道岔原世界查询每步 184 → 0，障碍 304 和调度 4 均保留。沿用第 18 阶段已证明的高收益项。本阶段修复阻断和验证接入，无新增求解裁剪、格距、画质或固定步变化。第 18 阶段的 7.565 FPS 只适用于当时的第 17 加 18 组合，不能套用到本阶段组合。

## 全唤醒原断言

按 SHA-256 `c003403579c8fa6caf286a001c5d2e769402f54615d169bffed7ed08e4c904a7` 在内存恢复原来的 36 米单步跨越顺序。直接记录原生求解入口、返回与完成的建树。对每个关键事件独立清点 52,211 个封闭碰撞体，核对完整句柄、类型、传感器、组、位置、姿态、尺寸和启用摘要。两种求解区开关分别先行，均在旧断言 `19 !== 20` 处停止。历史结果原样保留在 prior-hold.json。

|事件|原生求解累计|原生建树累计|封闭件启用|
|---|---:|---:|---:|
|远程射线后|19|17|17,534|
|第 20 步预热完成|19|18|52,211|
|第 20 步求解返回|20|18|52,211|
|步后全树更新|20|19|52,211|

人为 36 米位移留下约 2,081 m/s 的运动学速度，下一步的全向速度扫掠唤醒最后一批格子。旧计数在进入全量路径时停止。旧封闭件记录为 20 步和 17 次建树，旧局部索引只计到 19 步。原生调用、预热的时间点和启用集合均无缺失。两侧的双挡架和完整摘要在第 20 步求解前、返回后和建树时全部通过。

- 修正仅在 `src/world/local-index.ts` 与 `src/world/sealed-cells.ts`。全唤醒后保留原生直通，继续观察世界步与显式全量请求。完成原生调用后区分显式更新和求解后更新，清空失效的局部记录。完全激活的世界不重复执行区域预热，原空间安全半径、预测、求解器、碰撞开关与游戏时序保持不变。没有按期望差额补数。
- 修正前后原生事件逐项一致。修正后第 20 步索引与世界计数均为 20，18 次延后加 2 次步内建树，初始 1 次加 16 次显式及 2 次步内共 19 次实际建树。原有全部断言及新增原生计数断言通过。继续到第 64 步，累计建树 63 次。25 组对照相同，含 42 步逐步落体轨迹、反向越界、双挡架、位置及形状查询、角色控制器和全枚举，详见 wake.json。无真实车辆 2,081 m/s 或任意大位移安全保证。
- 本阶段物理补丁前像属于第 17 / 18 阶段，勿直接套到原 16。仅取 16 加停车缓存时保留旧全唤醒统计局限。19 自身无新增开关，按 manifest 校验两文件，需回退时反向应用本次增量。默认构建 93 文件共 27,946,980 字节，与第 18 阶段默认清单 SHA-256 完全一致。

## 一次真实入口核验

单个隔离无界面 Edge 159.0.4402.78，Windows RX 7700S D3D11，meadow 相同种子、Q0、653 × 361、自适应关闭。依次执行两套审计，每套与同机既有第 31 步基线比较，未另跑历史场景或无审计计时。详见 receipt.json。

|组合|第 31 步全 pass 绘制 / 三角|跨界最东 / 返回 x 米|松键 / 接地复核步|足下探针米|
|---|---:|---:|---:|---:|
|原 16 加 18 停车缓存|2,767 / 2,249,328|1.181 / −0.881|127 / 187|2.020704|
|当前 17 加 18 及本次计数修正|2,767 / 2,249,328|1.007 / −0.881|115 / 175|2.020683|

两套及其各自基线 PNG 字节一致，461,358 字节，SHA-256 `b3228bda9cd17b14b3c3c5645845d455fe6eb79b251a5b25323cb370259ece9a`。全图 66,225 个碰撞体，步外启用 17,529 个。81 条探针、句柄、静态数据、接地、D/A 跨界返回、八份合成旧档摘要、三所有者、封井、拒绝授权、双挡架和完整恢复全部通过。图像与未脱敏原始日志留本机。未改 main.ts、渲染、角色车控、联锁、正式轨道、地图、冻结版本、原 G、0–5.8 米禁区、签发或 APK。

## 复现

按独立快照和前序补丁清单准备本机输入与新输出名。原 16 源文件见 checks/p0/work/patch-16-local/new/src/world，保留 16 的 local-after、local-candidate 与 18 的 sim-candidate 基线、原图和清单。先仅取新增 tests/p0-wake.mjs，在第 18 阶段运行 `node tests/p0-wake.mjs prior` 复现历史 HOLD，再应用本阶段剩余文件。不要在已修正版上要求再次复现旧失败。

```text
node node_modules/typescript/bin/tsc --noEmit --pretty false --incremental false
node tests/p0-wake.mjs
node tests/p0-build.mjs parked-only local audit parked16
node tests/p0-build.mjs wake-base memo audit
node tests/p0-build.mjs wake-default default
node tests/p0-memo-native.mjs base16
node tests/p0-parked-apply.mjs
node tests/p0-web.mjs wake-entry settle parked-only/meadow/0 wake-base/meadow/0
node tests/p0-wake-compare.mjs
```
