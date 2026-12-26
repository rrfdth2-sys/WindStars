# C03 换乘站横屏触摸

接续 [c8c6189](https://github.com/rrfdth2-sys/WindStars/commit/c8c61898c7af9cd48c63b5fa64318d73b519f88a)。横屏触摸 **PASS_WEB_TOUCH_ONLY**，整体仍为 **HOLD**，详见[复核摘要](comparison.json)。唯一的运行时改动在 [src/style.css 差分](touch-layout.patch)。此前的 [960×540 首次失败](../cloud-c03-control-20261226/web-layout-hold.json) 保留在原处。本次先在含蓄力转向修复的完整 R8 上复现，再在同一入口、相同合成档和相同触点上对照。

## 为什么按住攻击键却没蓄力

[修复前的生产入口](before.json) 中，换乘站用右上角的默认面板。七个圆形按钮逐行排布，面板从 `(814.40625, 8)` 延伸到 `(948, 430)`。攻击键的 61 × 61 CSS 像素方框起点是 `(846, 375)`。它的中心 `(876.5, 405.5)` 上方有面板，Q 的中心 `(859, 334)` 上方是“放下踏板”。

同一点有两种可复查的结果。浏览器的 `elementsFromPoint` 把面板列在攻击键之前。Chromium 处理触摸时，把实际的 `pointerdown` 送到了相邻的“收起踏板”按钮，该键当时禁用，右缘在 `x=868.40625`。观察器在第 24 个显示帧收到按下，第 35 帧仍是待机、蓄力为零，第 37 帧收到取消。没有生成点击或收板请求。这说明只查几何中心仍会漏掉触摸目标的变化。

## 布局范围

- 默认车站面板在较高横屏改为 3、2、2 三行。较矮的横屏排成两行，最窄一档把状态文字放在按键上方。七个车站按钮仍各为 46 × 46，原有顺序、标签、点击回调、禁用条件以及独立演示版的布局都保留。
- 沿用原页面的触摸条件（粗指针或屏宽 ≤ 940），再限定为横屏。仅在默认面板出现时给区域名和诊断键留位。极窄横屏上 F 原本会截住摄影键，故在宽 ≤ 600 且高 ≤ 400 时将 F 排在 R 上方。960 和 1280 横屏上的角色按钮和摇杆尺寸、位置未动。
- 未抬高技能层、扩大虚拟点击范围或透传车站按钮。未添加事件处理器，未修改角色逻辑、调度、车辆、碰撞、模型、动画、地图或存档。指针日志只由一次性浏览器配置里的被动监听器记录。

## 实测

| 生产入口 | [修复前 960×540](before.json) | [修复后 960×540](small.json) | [修复后 1280×840](large.json) |
|---|---|---|---|
| DPR | 0.5 | 0.5 | 0.36 |
| 面板 x, y, 宽, 高 | 814.40625, 8, 133.59375, 422 | 782, 58, 166, 211.59375 | 1102, 58, 166, 211.59375 |
| 20 个中心命中自身 | 14 | 20 | 20 |
| 攻击内区 | 126 / 2,724 | 2,724 / 2,724 | 2,724 / 2,724 |
| Q 内区 | 0 / 1,517 | 1,517 / 1,517 | 1,517 / 1,517 |
| E 内区 | 0 / 1,517 | 1,517 / 1,517 | 1,517 / 1,517 |
| 九个角色控件合计 | 19,315 / 25,596 | 25,596 / 25,596 | 25,596 / 25,596 |
| 攻击中心实际按下归属 | retract | attack | attack |
| 回中 Q 的右向点积 | 未触发 | 1 | 1 |
| 恢复后 24 帧水平漂移 | 未测 | 0 m | 0 m |

20 个目标包括九个角色控件、地图、时钟、摄影、设置和七个车站键。两个诊断键另查尺寸和中心，未启动录制或复制。内区按短边一半减 1 作半径，在圆内逐个整数 CSS 坐标检查目标或其子元素。分子是命中自身的点数，分母是采样点数。它衡量几何可达性，点击与指针归属另看 Chromium 触摸事件。修复前攻击键与面板的外接框相交 3,355 平方 CSS 像素，修复后为 0。摇杆保持 110 × 110。禁用车站键可命中自身，仍由原条件决定能否执行。

### 输入与状态

- 小横屏第 22 帧按住原攻击中心，第 27 帧观察到一档蓄力。第 29 帧摇杆右推 0.30，等 24 个显示帧后蓄力达 3 档。第 55 帧取消双指，第 59 帧回中点 Q，第 61 帧观察到 `lunge`。小、大横屏的 Q 位移 Δ(X,Z) 分别为 (0.684914, -0.000412)、(0.684681, 0.000168) 米。原观察器只报告位置。将水平位移归一化后与目标单位向量取点积，保留六位小数。
- 三指的浏览器指针编号与捕获目标分别为 `5 → attack`、`6 → stick`、`7 → world`。攻击指滑到 Q 中心，镜头指从 (480, 270) 分三次向右移动 120 CSS 像素。摇杆居中时水平漂移 0 米，随后向左推 0.30，Δ(X,Z) 为 (-0.193356, -0.132523) 米，与按 0.6 弧度镜头转角计算的左向点积为 1。三指各收到一次取消和一次捕获释放，无点击或额外技能。取消后 24 帧水平漂移 0 米。
- 小横屏另以正常松手轻触普攻、跳跃、E，分别进入 `slash1`、`jump`、`riser` 并恢复。设置能打开和关闭。原页面再依次调整到 850×470、740×360、667×375、640×360、568×320、520×320、480×320，最后回到 960×540。各次均检查了 20 个目标的中心和内区、两个诊断键中心和角色附近九个画布点。这些额外尺寸只测布局。高度为 320 CSS 像素时，面板占据较多上方视野，能看到角色躯干，头顶与面板下沿很近。
- [960×540 车站](seat.json) 的车站指令只有 `call@19`、`deploy@139`、`sit@201`、`stand@233`，数字为显示帧。另有两次摇杆松手生成的 `stick` 点击，均与原指针和目标一致。车在行驶时踏板关闭，放板、收板、落座和起身均禁用。到站放板后用摇杆走过 0.78 米踏板，进入车厢后落座。坐下时行走碰撞体关闭、退储和收板禁用，攻击加摇杆持续 12 帧仍无蓄力，三维漂移 0 米。起身后行走碰撞体恢复，24 帧水平漂移 0 米。第 318 帧观察到角色已走回站台，踏板仍开。六个稳定节点的 20 个目标位置和内区均保持。

四次记录的 `trace.events` 每行依次为观察帧、观察器启动后毫秒、事件、指针 ID、目标、x、y、`isTrusted`。`trace.actions` 记录每次动画、蓄力档或占用状态切换。各观察点均确认角色 65 骨和 28 动作、蓄力条与实际档位一致、六个合成旧键不变，接收端没有授权，NO-GO 实体挡架保持启用。

## 核验边界

- [来源检查](source-check.json) 比较了 273 个源码文件。将九份既有差分从干净 R8 重放后，与上阶段源码一致。本次差分正向应用和逆向撤回均已验证。此处沿用 R8 恢复材料，未使用 P0-49。[构建](build.json) 为 95 个文件，70 个静态文件与干净 R8 逐字节一致。与直接前版对比，23 个脚本中 9 个逐字节一致，其余 14 个及 HTML 只变更了 Vite 生成的文件名引用。核验脚本只替换清单中的实际文件名后再比较全部内容。Vite 仍有单包大于 500 kB 的提示。
- 原技能入口仅复跑一次。它直接加载角色逻辑与入口片段，不加载 CSS。最后一次窄屏调整只动 CSS，后续复核了同一份技能回执。当前 `run.mjs` 还支持 `turn`，测试驱动指纹与上阶段归档版不同。[54 项原记录](../cloud-c03-control-20261226/skills-final.json) 的用例、逐项结果和其他元数据均一致，两个驱动指纹及这次的原始回执摘要在来源检查中。没有复跑整套空连、转向和车站原生长链。
- [其余 HOLD](../cloud-c03-control-20261226/README.md) 仍包括四向空连 10/12、M02 第 1,272 步收板、旧记录中部分蓄力 38 步仅移动 0.420296 米。没有更改这些门槛。车站触摸检查止于重新走回站台，不验证收板。
- [1280×840 预检](large-preflight.json) 在发起触摸前退出。配置 0.36 的 DPR 在 Chromium 中回读为 `0.36000001430511475`。后续唯一的观察器变更是让视口断言按 `Math.fround(deviceScaleFactor)` 精确比对。960×540 的配置 0.5 在两种表示下相同。离线脚本复算早期和当前两份观察器指纹，也核对首次大屏与复测的配置、实际 DPR 和全部 20 个目标的布局数据。
- 有效 Web 样本使用 Chromium 158、SwiftShader 和 CDP 触摸，设备缩放系数按既有样本固定。计数只表示观察顺序，不据此推断硬件帧率。初期诊断有一次渲染进程崩溃和一次就绪前中止，首次精度修正后的大屏启动也遇到一次渲染进程崩溃。这些启动均未到达触摸测量。首轮车站流程在第 211 帧确认落座后，保存本地截图超时。完整车站回执关闭了可选截图，手势和断言保持原样。四份对照回执使用相同的启动参数、合成档和未改写的生产入口。设置页读取安装版本时，离线测试按约定为原生元数据返回 404。未伪造安装版本。Android 真机、签包和发布均为 **NOT RUN**。

## 复跑与撤回

核对已提交的回执时，在分支根目录执行以下命令。退出 0 表示这组记录一致，整体仍保留 HOLD。

```sh
node tests/c03-world-motion/compare-touch.mjs | cmp - checks/cloud-c03-touch-20261226/comparison.json
```

重建需要上一阶段同一套私有 R8、恢复目录 REC、本地锁定依赖和 Chromium。路径和版本见[前一阶段的复跑说明](../cloud-c03-control-20261226/README.md#核对和复跑)。只在新建的目录操作，浏览器使用一次性配置，由 Playwright 从本机构建目录返回资源。测试不会连接线上服务，不读取玩家配置。本次云端触摸进程用 `taskset -c 0-3` 限定 CPU，单实例依次运行。

```sh
set -eu
umask 077
: "${R8:?请指定干净 R8}" "${REC:?请指定恢复目录}" "${CHROMIUM_BIN:?请指定 Chromium}"
S="$PWD/tests/c03-world-motion"
A="$PWD/checks/cloud-c03-world-motion-20261224"
B="$PWD/checks/cloud-c03-control-20261226"
C="$PWD/checks/cloud-c03-touch-20261226"
T=$(mktemp -d)
W="$REC/c03-composite-r8-on"
cp -a "$R8" "$T/before"
for p in input-ownership short-walk pose-cost camera-elapsed foot-transfer charge-feedback blade-trace release-ownership
do
  git -C "$T/before" apply "$A/$p.patch"
done
git -C "$T/before" apply "$B/charge-turn.patch"
cp -a "$T/before" "$T/final"
git -C "$T/final" apply --check "$C/touch-layout.patch"
git -C "$T/final" apply "$C/touch-layout.patch"
node "$S/turn-prepare.mjs" seed "$T/before" "$REC" "$T/seed.json"
for v in before final
do
  node "$S/turn-prepare.mjs" build "$T/$v" "$REC" "$T/web-$v"
  node "$S/check-web.mjs" "$W" "$T/web-$v" > "$T/build-$v.json"
done
node "$S/run.mjs" "$T/final" "$W" entry > "$T/skills.json"
cp -a "$T/final" "$T/reversed"
git -C "$T/reversed" apply -R "$C/touch-layout.patch"
node "$S/touch-source.mjs" "$T/before" "$T/final" "$T/reversed" \
  "$T/web-before" "$T/web-final" "$T/skills.json" | cmp - "$C/source-check.json"
export CHROMIUM_BIN
rc=0
node "$S/touch-web.mjs" "$T/before" "$T/web-before" "$T/seed.json" small > "$T/before.json" || rc=$?
test "$rc" = 1
node -e 'const r=require(process.argv[1]); if (!r.failure?.startsWith("attack centre obscured by ") || r.faults.length) process.exit(1)' "$T/before.json"
for mode in small large seat
do
  node "$S/touch-web.mjs" "$T/final" "$T/web-final" "$T/seed.json" "$mode" > "$T/$mode.json"
done
```

初始运行的退出码 1 是预期遮挡。其后三次应退出 0。重新执行时使用修正后的观察器，早期两份 960×540 日志的观察器指纹会变化。显示帧编号、毫秒和可选截图散列可随负载变化，请对照捕获归属、转向、恢复和漂移断言。如需本地留图，提前设置 `C03_LOCAL_SHOTS` 为每次运行单独建立的私有目录。图像、模型、合成档、构建产物和依赖均不随分支提交。回退在保留九份前置差分的副本上执行 `git apply -R`，只撤回 `touch-layout.patch`。
