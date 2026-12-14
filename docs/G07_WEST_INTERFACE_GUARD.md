# G07 西矿轨接口｜B22 实景负测

**M01 新接口 HOLD。** 最小候选没有开挖或改变旧点；现有 Forge 岩层孤立生成器拒绝新的切割目标 ID，提示“只能雕绘既有隧道或旧坡道”。失败前后重编的候选外正式数据逐项相同，实际游戏只启动 B22 原煮制区（内容 SHA-256 `2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d`）。

用现有游戏的 Chromium、Rapier 和原始键盘控制，L-1 辉晶洞窟 → 锚点 → 旧廊对照 → 东侧矿轨试探 → 退回辉晶洞窟，共 **1041 个 60Hz 步**。无飞行、游泳、载具、传送；旧槽仅置隔离哨兵并验证未变化。

- 原点 `[-134,-9.7,-91,L-1]`。中心及东方距离中心 1.05/2.10m 的 12 条射线在四个高度均向北命中 3.000 m 处岩墙（z=-94）。西侧 8 条在 8m 内未命中，这是旧辉晶支廊空隙，不是 M01。21 个脚部测点中仅 15 个可站；西侧头空 10.7m，矿轨侧 5.8m。
- 从 x≈−132.769 矿轨内部持续向北，胶囊最远 z=−93.6879，未越过 z=−94 岩墙。按住时现有角色攀爬 38 帧，最高脚面 y=−5.6321，仍未穿墙，并成功退回站稳。因此“始终贴地”要求不成立，属于实测拒绝项。
- 对照在 x≈−134.007 启动，向墙边漂至 x≈−134.316，沿绕过岩墙的既有辉晶/沉钟廊道前进，z≈−101.469。不能把此路线算作新口。精确 x=−134 与东侧当作矿轨存档；x=−134.125 当作辉晶洞窟存档；实测三点都能原位恢复。不得挪点消除边界。
- 下一项：需要纯隔离的、能明确声明既有 ID 保留与新入口 ID 的接驳入口；实际扩大前，先以完整走廊宽度验证双向胶囊、避免串入西旧廊与存档 ID 分叉，再查前方 9m 蕨林斜井保护体；在当前约束下没有改生产切割入口或擅自批准施工。

[实测回执](../checks/g07-west/negative.json) 含三点存档证据、足点、真实射线与实景 PNG SHA。未验正式接通、另三条新接口、安卓或正式发行测试。

复现（准备 B22 原资源、依赖及真实 Chromium）：
```sh
mkdir -p .studio-build/prism .studio-build/interface
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/g07-west.json roof
node tools/forge.mjs generate .studio-build/prism/g07-west.json .studio-build/interface
CHROMIUM=/path/to/chromium node tests/g07-west-interface-guard.mjs .studio-build/prism/g07-west.json .studio-build/interface/districts.json .studio-build/interface/negative
```
