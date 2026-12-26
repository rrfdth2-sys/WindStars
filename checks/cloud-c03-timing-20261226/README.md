# C03 · 预输入和蓄力起步

**定向修复通过，整体验收仍为 HOLD。** 接续 [3ad40a2](https://github.com/rrfdth2-sys/WindStars/commit/3ad40a218a1bf1841aa4b461dd1887a3fc82de2e)，[修复前快照](https://github.com/rrfdth2-sys/WindStars/commit/c95f4db57a33a660eac8f6a5e1847458aaa199aa)。本轮可接入的主候选只有 [timing.patch](timing.patch)。[来源与回退校验](anchor.json) 中的 `candidate.tree` 是 273 份源码的 SHA-256，值为 `a8fc8ec213681ccb7744b88583fb909a6eb221a46f2219691141043785835332`。从同一私有 R8 重建时可以用[单步导出脚本](../../tests/c03-timing/anchor.mjs)。[机器对照](comparison.json) 包含测试驱动和每份回执的摘要。

## 最早接收的四连

普通攻击以松手入队。第二击开始后的第 9 个固定步和第三击开始后的第 11 个固定步，控制器已经接收输入。实际衔接要等到下一个满足条件的整步。在这两处，原请求在该步开始时已过期。

|当前动作|最早接收的年龄，步|还需等待，步|原保留时间，毫秒|距可执行时点的余量，毫秒|
|---|---:|---:|---:|---:|
|第一击|7|13|225|+8.333|
|第二击|9|14|233|−0.333|
|第三击|11|15|245|−5.000|

`src/game.ts` 保留原接收条件。仅当已接收的松手等不到第一个合法步时，才把保留时间补到这一步，沿用秒级比较的 1e−8 秒浮点余量。未提前接受输入。动作时长、命中时点、闪避、攻击范围、伤害及四击退出条件都不变。

- [窗口前](windows-before.json) 42/53 → [窗口后](windows-final.json) 53/53。相同的三个最早松手时点，每次再按住并取消，实扣从 19 + 24 = 43 恢复到 19 + 24 + 29 + 34 = 106，实际命中在第 14、34、59、95 步。按下、取消、丢失捕获、重复轻点、落座、切换及恢复均经原输入回调。更早的轻点仍被拒绝。
- [第四击及蓄力前](tails-before.json)、[后](tails-final.json) 都是 15/15。三种已运行时长下，第四击在原窗口前一时步不续招，最早有效松手及其后一步均在原时点击中。后一次按住的取消不会删除早已松手的重击。失焦、技能切换和落座仍清队列。
- [e74cadf7 对照](https://github.com/rrfdth2-sys/WindStars/commit/e74cadf7c0eb07731e58dd8d2f71408d78fbcd33) 只重放前三击的 [buffer 数值](ar-buffer-only.patch)，与该阶段 `timing.json` 所列 `beats.ts` 指纹一致。原窗口最早**能接上**的年龄是 7、10、12 步，本修复让它等同于原先最早**已入队**的 7、9、11 步。美术分支三个窗口为 5、7、10 步。[只改缓冲](windows-ar.json) 和[联合版](windows-joint.json) 各 53/53，所有用例逐项相同。在第三击第 10 步松开一档蓄力再取消新按住，重击只在第 93 步扣 57 点。[联合版收尾](tails-joint.json) 15/15。这个对照不随主候选自动启用，不含美术动作或模型。未拉取 AR2。

## 蓄力起步与 38 步短移

第 8 个按住时步达到原有 `chargeProgress >= .28` 减速条件。上一版已防止此后新起步覆盖蓄力，之前开始的起步、急转或制动仍能继续占用姿态。第 7 步再推杆时，第一档已经亮起，角色可能仍在准备拔剑。

|60 Hz 入口操作|原蓄力姿态首步|修复后首步|原第 26 步拔剑进度|修复后|
|---|---:|---:|---:|---:|
|原地按住|8|8|1|1|
|起步同时按住|10|8|1|1|
|第 7 步起步|16|8|0.770308|1|
|第 7 步反向|19|8|0.560224|1|
|第 7 步制动|21|8|0.420168|1|
|已出手的普攻|28|28|1|1|

`src/game.ts` 只在地面蓄力盖住尚未结束的起步、急转或制动的显示姿态，底层计时器照常运行。`src/animation/motion.ts` 接收可省略的原步法名，使短步的步幅与相位继续按原动作计算。[入口前](onset-before.json) 8/24 → [后](onset-final.json) 24/24，[联合版](onset-joint.json) 24/24。10、30、60、120 Hz 是模拟呈现时钟。24 组逐步位置、速度、朝向、支撑面位移、指令状态以及步态相位、步幅、短步标志的两类摘要分别一致。已有剑招测试保留出招优先，第 26 步未点亮蓄力光效的记录也保留在负对照里。

### 未改动的距离

[原 25 项](release-before.json)、[修复版](release-final.json)、[联合版](release-joint.json) 都为 24/25。原版与修复版逐项相同。联合版六项预输入的剩余时长随第一击缓冲增加 34 毫秒，伤害和动作不变。

- [分段记录前](walk-before.json)、[后](walk-final.json) 各为 9/10。0.54 摇杆整形到 0.412407。目标速度是 1.154740 米/秒，减速时为其 22%。38 步中有 19 步减速，19 步正常。将每步目标速度乘时长后求和为 0.446114 米。按原加减速及制动积分，实际请求为 0.410503 米，支撑面相对前移为 0.420355 米。
- 第 26 步进入一档，取消后第 27 步已恢复普通目标速度。第 38 步松杆时实际前移 0.391800 米，再制动 32 步为 0.420296 米，后 60 步残移 0.001377 米，重新满推 1.499054 米。完整世界预热 36 步的对应结果为 0.420327 米。没有发现吞杆或延迟解除减速。保留原 0.5 米门槛与 HOLD。
- 请求位移和碰撞解算后的位移分别记录。在坡地一直按住的额外对照中，两者相差 0.014026 米。平地不蓄力时，位置与请求相差约 0.002874 米。初查时分别以 1 厘米和 1 毫米比较这两组数值，未通过的布尔值保留。速度预测按原输入与地面条件独立计算，10 组逐步最大误差均小于 1e−8 米/秒。未改变控制曲线、步速、制动、支撑或物理。

## 空连实击与地形

[基线原脚本](air-before.json) 的 2,700 步为 10/12，除了驱动指纹，与 [c8c6189 回执](../cloud-c03-control-20261226/air-final.json) 一致。另用 1,880 步的同世界短检查做[前](world-before.json)、[后](world-final.json)对照，各 6/10。八个练习目标场景和一个原生敌人场景的完整用例逐字段一致，短移仅姿态切换和包含姿态的摘要变化。未把两组统计混合，也未将 10/12 改判通过。

原世界挂载三项铁路服务、66,100 个碰撞体。每例仅开始时放置角色，稳定 36 步。练习对象沿视向前 2.3 米、上方 1 米生成，后续完全由游戏已有练习路径处理。按 E，经过 16 步按 Q，再每隔 17 步按两次 Q。每次实际结算前观察相对高度、朝向、射线和地面，结算后读取同一目标 HP 之差。

|位置与方向|第 13 步上挑|第 29 步追斩|第 45 步反挑|第 67 步回旋|落击步与伤害|合计|
|---|---:|---:|---:|---:|---:|---:|
|出生坡地 0°|34|54|54|54|98 / 0|196|
|出生坡地 90°|34|54|54|54|92 / 45|241|
|出生坡地 180°|34|54|54|54|88 / 45|241|
|出生坡地 −90°|0|54|0|0|91 / 45|99|
|世界原有星庭大圆台，四向各测|34|54|54|54|89 / 45|各 241|

0° 的练习对象水平推出 6.521450 米后，纵向落回其初始高度。此时下方射线到表面为 5.741419 米，与角色的高差为 4.779160 米，超出 2.2 米。−90° 首击射线长 1.436895 米，0.316148 米处碰到固定方形碰撞体，法线为 (1,0,0)。目标没有被挑起。反挑垂直差 −2.479993 米，回旋垂直差 −2.768834 米且点积为 −1。原场景、同一输入的独立短复现和修复后复验三次都保留这两向的 HOLD。未移动障碍、调整碰撞或扩大攻击范围。

### 真实敌人的输入选择

原生 95 血金属敌人保持 AI、位置、地面跟随和原血量。练习对象受上挑时会升空，该敌人仍跟随地面。稳定后距离 3.460003 米。两次重放的前九组用例、该敌人的起点以及头两次结算完全相同。

|同一敌人|第 13 步|第 29 步|第 33 步之后|结果|
|---|---|---|---|---|
|[继续 Q、Q](world-final.json)|−34|−54|第 45、67 步均在身后且超高，第 87 步被反击|敌人剩 7，角色剩 82，没有落击|
|[轻触普攻](world-early.json)|−34|−54|第 35 步进入下劈准备，第 51 步落击 45|敌人被击败，角色满血，第 89 步回待机|

[后者只改测试手势及对应断言](../../tests/c03-timing/early-finish.patch)。最后 7 血再扣 45，原实现将敌方血量记到 −38。合计伤害 133 包括溢出 38。该路线 7/10，另外三项 HOLD 仍在。没有用这条不同的输入路线覆盖原全追斩失败。

## 原测试与 Web

[主候选](entry-final.json)与[缓冲联合版](entry-joint.json)各通过原技能入口 54/54、转向入口 19/19、操控 42/42、接触和伤害 25/25、原项目数学与水面和骨骼 19 + 2 + 2。两组的 TypeScript 全项目 `--noEmit` 均退出 0。技能与转向用例同 [c8c6189 阶段](../cloud-c03-control-20261226/README.md)逐项相同。未动角色模型、动作、物理、主入口或按键样式。

[原步态前](gait-before.json)、[后](gait-final.json) 各 19/20。满推直线冲刺在第 65、151、152、153 步失去支撑，四步进入 `air`。与[既有冲刺记录](../cloud-c03-world-motion-20261224/README.md)相同，保留 HOLD。另有[鞋底](sole-final.json) 11/11、[起停交接](transfer-final.json) 32/32、[变向与走跑切换](transitions-final.json) 48/48。这四套共 111 项，修复前后逐项完全相同。

[Web 构建](build.json) 含 95 份文件，23 个依赖模块可达，70 份静态文件与原 R8 逐字节一致。Vite 仍有单包大于 500 kB 的提示。[生产页触摸记录](web.json) 使用离线 Chromium 158.0.8127.0、SwiftShader、960×540 CSS 像素、DPR 0.5、临时配置和合成旧键。系统 Chromium 启动脚本最初找不到可执行文件，未进入测量。改用已在本机的 Chromium 158 后完成一次定向触摸。没有重复运行其他尺寸或长时图形测试。

- 原页面进入换乘站并稳定后，通过 Chromium 的 CDP 发送触摸。读到 8 次按下、4 次正常抬起、4 次取消，8 对指针捕获和释放。20 个控件中心全部可达，9 个角色控件内区 25,596/25,596。9 次观察均为 65 骨、28 动作，六个合成旧键保持，接收端无授权，挡架状态正常。
- 按攻击松手后，分别在第一到第三击动作年龄 7、9、11 步时再次轻触。后两处各紧跟一次按住并取消。第 21、44、70 步进入第二、三、四击，恢复待机。再按住攻击，第 7 步右推杆，第 8 步进入蓄力，第 26 步到一档。两次观察间右移 0.076893 米。双指取消 24 步后待机，再观察 24 步水平漂移为 0。
- [触摸驱动](../../tests/c03-timing/web-gesture.mjs) 只在就绪后控制送给显示回调的时间戳，每次最多 5 个固定步。页面仍使用原生产构建、触控、角色、渲染和只读观察器。未调用游戏控制器。Web 记录验证的是动作、姿态、档位与触摸归属，实际伤害来自同源原生检查。这里的时钟不能代表设备帧率或真人反应。未操作真实玩家存档，未测试 Android 实机、打包、签发。

## 复跑与回退

在本分支根目录用 Node.js 核对现有记录，不需要任何私有源或模型。退出 0 表示记录和预期一致。保留的 HOLD 也需要精确重现。

```sh
node tests/c03-timing/compare.mjs | cmp - checks/cloud-c03-timing-20261226/comparison.json
```

以下为可选的重新实测，限有本地私有 R8 与恢复目录 REC 的环境，均使用绝对路径。依赖沿用 [C03 环境](../cloud-c03-control-20261226/README.md#核对和复跑)。本次使用 Node 24.24.0、Three.js 0.180.0、Rapier 0.17.3、esbuild 0.25.12、TypeScript 5.9.3、Vite 6.4.6 和 Playwright 1.66.0。只在新目录内重建。源目录需保留可用的本地依赖引用。

```sh
set -eu
umask 077
: "${R8:?请指定干净 R8}" "${REC:?请指定恢复目录}"
S="$PWD/tests/c03-world-motion"
U="$PWD/tests/c03-timing"
P="$PWD/checks/cloud-c03-timing-20261226"
W="$REC/c03-composite-r8-on"
T=$(mktemp -d)
node "$U/anchor.mjs" "$R8" --export "$T/rebuilt" | cmp - "$P/anchor.json"
cp -a "$R8" "$T/final"
cp -a "$T/rebuilt/src/." "$T/final/src/"
cp -a "$T/final" "$T/before"
git -C "$T/before" apply -R "$P/timing.patch"
cp -a "$T/before" "$T/ar"
cp -a "$T/final" "$T/joint"
for v in ar joint
do
  git -C "$T/$v" apply "$P/ar-buffer-only.patch"
done
node "$U/anchor.mjs" "$R8" --check "$T/before" "$T/final" "$T/ar" "$T/joint" | cmp - "$P/anchor.json"
node "$S/turn-prepare.mjs" seed "$T/before" "$REC" "$T/seed.json"
```

[原始检查](../../tests/c03-timing/replay.mjs) 使用前一版的宿主、固定步和控制器。以下辅助函数只接受指定的退出码，并核对每组通过数和总数。世界脚本取标准输出中 `C03_REPORT ` 后的 JSON。为区分测试脚本异常与已知失败，所有检查均需读到结构完整的报告。

```sh
check_c03_cases() {
  name=$1
  passed=$2
  total=$3
  shift 3
  rc=0
  node "$@" > "$T/$name.out" || rc=$?
  expected=0
  if test "$passed" != "$total"; then expected=1; fi
  test "$rc" = "$expected"
  node -e '
    const [path,pass,total]=process.argv.slice(1)
    const raw=require("node:fs").readFileSync(path,"utf8")
    const data=raw.split("C03_REPORT ").at(-1)
    const a=JSON.parse(data)
    if(a.total!==+total || a.pass!==+pass || a.cases.length!==+total ||
       a.cases.filter(c=>c.ok).length!==+pass)process.exit(1)
  ' "$T/$name.out" "$passed" "$total"
}
for v in before final joint
do
  edges=53
  poses=24
  if test "$v" = before; then edges=42; poses=8; fi
  check_c03_cases windows-$v "$edges" 53 "$U/replay.mjs" windows "$T/$v" "$REC"
  check_c03_cases onset-$v "$poses" 24 "$U/replay.mjs" onset "$T/$v" "$REC"
  check_c03_cases tails-$v 15 15 "$U/replay.mjs" tails "$T/$v" "$REC"
  check_c03_cases release-$v 24 25 "$S/release-input.mjs" "$T/$v" "$W/liora.glb"
done
check_c03_cases windows-ar 53 53 "$U/replay.mjs" windows "$T/ar" "$REC"
for v in before final
do
  check_c03_cases walk-$v 9 10 "$U/replay.mjs" walk "$T/$v" "$REC"
  check_c03_cases world-$v 6 10 "$U/replay.mjs" world "$T/$v" "$REC" "$T/seed.json"
  check_c03_cases gait-$v 19 20 "$S/run.mjs" "$T/$v" "$W" gait
  check_c03_cases sole-$v 11 11 "$S/run.mjs" "$T/$v" "$W" sole
  check_c03_cases transfer-$v 32 32 "$S/run.mjs" "$T/$v" "$W" transfer
  check_c03_cases transitions-$v 48 48 "$S/run.mjs" "$T/$v" "$W" transitions
done
for v in final joint
do
  check_c03_cases entry-$v 54 54 "$S/run.mjs" "$T/$v" "$W" entry
  check_c03_cases turn-$v 19 19 "$S/run.mjs" "$T/$v" "$W" turn
  check_c03_cases core-$v 42 42 "$S/run.mjs" "$T/$v" "$W" core
  check_c03_cases contact-$v 25 25 "$S/run.mjs" "$T/$v" "$W" contact
  (cd "$T/$v" && node node_modules/typescript/bin/tsc --noEmit && node tests/c03-math.mjs)
done
mkdir "$T/early" "$T/baseline"
cp -a tests "$T/early/"
cp -a tests "$T/baseline/"
git -C "$T/early" apply "$U/early-finish.patch"
git -C "$T/baseline" apply "$PWD/checks/cloud-c03-control-20261226/observe-air.patch"
check_c03_cases world-early 7 10 "$T/early/tests/c03-timing/replay.mjs" world "$T/final" "$REC" "$T/seed.json"
check_c03_cases air-before 10 12 "$T/baseline/tests/c03-world-motion/yard.mjs" "$T/before" "$W" "$REC/field-habitat-v1/districts.json" "$REC/flora.json" "$T/seed.json" field
```

生产 Web 单实例复验只使用主候选。指定本地 Chromium 可执行文件，若主机 CPU 编号不同，可更换下方核号。显示帧号、事件毫秒数和测试耗时会随负载变化。

```sh
: "${CHROMIUM_BIN:?请指定本地 Chromium}"
export CHROMIUM_BIN
node "$S/turn-prepare.mjs" build "$T/final" "$REC" "$T/web-final"
node "$S/check-web.mjs" "$W" "$T/web-final" | cmp - "$P/build.json"
mkdir "$T/browser"
cp "$S/touch-web.mjs" "$S/pending-touch.mjs" "$T/browser/"
cp "$U/web-gesture.mjs" "$T/browser/touch-actions.mjs"
taskset -c 0-3 node "$T/browser/touch-web.mjs" "$T/final" "$T/web-final" "$T/seed.json" small > "$T/web.json"
```

回退时对已包含本轮主差分的副本执行 `git apply --check -R` 和 `git apply -R`，参数均为 `$P/timing.patch`。上面的 `before` 就是这样得到的副本。源码指纹应回到 `de492fbaf43eca7a4250babfe8df46bf145c6330ae2ec5e0818610c5e90f5290`。原九份前置差分与触摸 CSS 均保留。美术缓冲只在两个专用对照里启用，两个差分的应用次序可交换，已验证全部逆向恢复至干净 R8。

本次限 C03，未改正式地图、铁路、挡架、禁接段、B25、G 或 P0/M02 工作树。收板首次被占用胶囊拦截属于安全拒绝，本轮没有重跑 M02 乘车链，也未调整其规则。提交仅含差分、测试源与脱敏回执，不含 R8 私有原源、模型、存档、依赖、构建产物或 APK。
