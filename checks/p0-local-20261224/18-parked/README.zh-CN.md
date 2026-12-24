# P0 第 18 阶段 · 停车时复用已核实的道岔空位

**局部核验 PASS，综合上线 HOLD，默认关闭。** 本次只处理固定步中占用判断的重复查询。保留第 15 阶段启动与第 17 阶段合成大位移守卫的 HOLD。阶段门槛 30 FPS、桌面目标 60 FPS（整帧 16.67 ms）及后续 120 FPS 均未达到。

## 同机同质短测

实际 Windows 私有统一入口，单个独立无界面 Edge 159.0.4402.78 串行 A 后 B。WebGL 报告 ANGLE AMD Radeon RX 7700S D3D11。无硬件利用率或 GPU 时钟测量。两侧使用全图、合成旧档相同种子、meadow 同一机位、760 × 420、DPR 1、Q0、缩放 0.86，实际 653 × 361，关闭自适应。A 为保留的第 17 阶段 solver-clean，B 为 memo-clean。每侧仅一次游戏内约 10 秒计时，均未注入审计探针。原始逐帧读数见 meter.json。与不同时间的第 17 阶段独测分开看。

|读数|A|B|
|---|---:|---:|
|帧数与 FPS|62 / 6.236|75 / 7.565|
|平均 RAF 间隔 ms|160.36|132.18|
|RAF 中位 / P95 ms|159.40 / 192.70|131.10 / 172.70|
|帧内记录 ms|157.74|128.98|
|模拟 ms/帧|118.23|89.88|
|模拟减 World.step ms/帧|58.09|32.28|
|World.step ms/帧|60.15|57.59|
|其中原生求解 ms/帧|56.23|53.78|
|步外查询树 ms/帧|14.84|15.03|
|渲染提交 ms/帧|16.99|16.58|
|平均全 pass 绘制 / 三角形|2645.19 / 2230080|2643.00 / 2229952|
|窗口固定步 / 求解调用|372 / 372|450 / 450|
|每帧固定步 / 步内重建 / 步外重建|6 / 0 / 1|6 / 0 / 1|
|进入 READY ms|17443|10143|

该短窗 FPS 提升约 21.3%，模拟减 World.step 降低约 25.80 ms/帧。该差值包含查询原生调用和包装开销。World.step 内含原生求解，步外查询树已在帧成本中，不能重复相加。顺序、启动缓存、其他应用负载与温度未独立控制，不能据此判定启动改善。窗口内推进的模拟步数不同，画质比对采用单独的同一步截图。既有 6 步上限及计时策略完全保留，不声称低帧率下已恢复实时速度。

## 定位与改动

测试版在真实 simulate 调用内以嵌套区间拆分互斥耗时。取固定步 10 至 31，排除执行完整求解器清点的第 22 步，共 21 步。receipt.json 留每步时间及 intersectionWithShape 计数。审计本身有开销，不能把下面的样本直接乘 6 当作实际整帧收益。

|范围|A ms/步|B ms/步|原世界形状查询每步 A → B|
|---|---:|---:|---:|
|车辆道岔占用|7.038|0.619|184 → 0|
|全刚体预热和扫掠|3.033|3.405|0 → 0|
|站场障碍检查|1.614|1.924|304 → 304|
|调度，不含已分离的道岔检查|1.086|1.214|4 → 4|
|站场显示|0.119|0.133|0 → 0|

车辆静止的这段时间内，两端道岔每次各检 46 个原采样盒，每步各两次。第 22 步独立计数为 492 → 308，命中数相同。保留原采样位置、尺寸、时序和命中处理。没有改动其他车辆、障碍、显示或授权循环，未合入云端宽相位。

- 仅在私有统一、封闭接收端、外部地形、非 Android、Rapier 0.17.3 且显式启用时使用。只处理 west / east 的车辆筛选。全部登记车体须静止且当前与下一原生姿态相等。每次重读完整物理标签，核对一一归属、有效性、启用、非传感器、单盒位置驱动运动体、身份、姿态、尺寸。未知车辆、移动、排队位移或结构异常时清空复用并走原调用。
- 只有原世界查询为空且逐车原生 intersectsShape 再次确认全部无交集时，才保存该点的空结果。原始命中照常返回且不缓存。逐点严格比较轨道盒姿态与尺寸，不使用近似阈值。保持原联锁、车速、角色控制、全体预热、远车扫掠、存档与地图。未改 main.ts、M03、正式地图、B25/B26、原 G、0–5.8 米禁区或签发流程。
- 核心线只需 changes.patch 中两个 src 文件。新增 `src/world/parked-occupancy.ts`，对 `src/cartography/m02-transfer-native-fixture.ts` 应用局部差异。后者前像 SHA-256 为 `aedce9b5516457eb5de246e8605e77fb35acb81b55ab5f7886a321f878ae7e1f`。若核心线已改变该模块的车辆筛选，先复核语义与冲突，不覆盖整文件。用 `git apply --check --include=src/world/parked-occupancy.ts --include=src/cartography/m02-transfer-native-fixture.ts changes.patch` 验证，去掉 --check 应用。其余八份 tests 文件用于复现。
- 沿用第 17 阶段设置，只增加 `VITE_WS_PRIVATE_P0_CLEAR_MEMO=1`。去掉此开关或设 0 后重建恢复原查询。独立接入其他开关组合的表现未知。第一稿关闭时构建有 9 字节差异，已恢复原关闭路径。最终默认与显式关闭版均和第 17 阶段默认版的 93 文件、27,946,980 字节及总 SHA-256 一致。原始快照独立于 Git，manifest.json 按原候选和前 17 阶段记录逐文件前后 SHA-256。本阶段补丁 SHA-256 为 `50365924ab3e3b34bb85ec52d80d5d94e3b090c6ed3a0dcc8a30334160132c91`。

## 安全与证据边界

- **PASS** 实际第 31 步两侧全 pass 同为 2,767 次绘制和 2,249,328 个三角，PNG 字节一致，461,358 字节，SHA-256 `b3228bda9cd17b14b3c3c5645845d455fe6eb79b251a5b25323cb370259ece9a`。原图仅存本机 sim-baseline-1-first.png 与 sim-candidate-1-first.png。81 探针的命中、句柄、距离和法线一致。全图 66,225 个碰撞体，步外启用 17,529 个，审计求解内启用 11,336 个，临时排除 6,193 个。计时 B 从加载至结束 612 次求解均恢复。八份合成旧档摘要、三所有者、封井、站场无授权、双挡架、全枚举恢复一致。
- **PASS** 仅 B 真实键盘 D/A 越过 x=0 再返回，x 从约 0 到 1.181 再到 −0.881。第 127 步松键，187 步复核接地，足下探针 2.020736 米。该样本不覆盖行车跨层。
- **PASS** native.json 使用真实 S43 站场与 3 个车辆盒，857 刚体、3,173 碰撞体，隔离合成控制，未运行完整运输。26 组观察完全一致，4 次占用扳动请求被拒，原世界形状调用 1,932 → 968。覆盖重复空位、移动、预定位移、占用、旋转、尺寸、禁用、外来同数量改标签、原生位置改变且索引尚未刷新及刷新后阻挡。未给过期索引产生的空结果背书。
- **HOLD** leap-hold.json 在内存恢复第 17 阶段原失败顺序与原脚本 SHA。36 米单步人造跨越后的实际原生求解从 19 增至 20，封闭链计数也为 20，两挡架有效。52,211 个封闭件全部激活后，局部索引仅在局部模式生效，计数停在 19。保留原始 19 !== 20 断言。仅该次转移确认没有少求解，后续极端接触未证实。
- **NOT RUN** Q1、高画质、原生桌面分辨率、Android、手机、整趟实际乘车与跨层制动、长期探索、不同联锁实现、坏档拒绝及 M02 集成。没有签发 APK。剩余主要成本有 53.78 ms/帧的原生求解、32.28 ms/帧的其余模拟和 15.03 ms/帧的步外查询树。本轮到此交付。

## 复现

在对齐本地输入和前序补丁的空白输出目录复现，保留第 17 阶段 solver-default、solver-clean 或用相同模式重新构建。原审计 A 采于运行文件改动前，复现时 sim 模式强制关闭新开关。各浏览器命令只在资源足够时单独顺序执行。最后两个脚本从本机原始记录核验并输出脱敏 JSON。

```text
node node_modules/typescript/bin/tsc --noEmit --pretty false --incremental false
node tests/p0-leap.mjs
node tests/p0-memo-native.mjs
node tests/p0-build.mjs sim-before sim audit
node tests/p0-build.mjs sim-after memo audit
node tests/p0-build.mjs sim-default default
node tests/p0-build.mjs sim-off off
node tests/p0-build.mjs memo-clean memo
node tests/p0-web.mjs sim-baseline audit sim-before/meadow/0
node tests/p0-web.mjs sim-candidate settle sim-after/meadow/0
node tests/p0-web.mjs sim-time timing solver-clean/meadow/0 memo-clean/meadow/0
node tests/p0-sim-compare.mjs
node tests/p0-timing.mjs sim-time
```
