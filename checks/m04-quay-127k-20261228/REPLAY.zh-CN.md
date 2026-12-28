# 证据复核和私测回退

## 只核验证据

在本目录运行 `python3 -B audit.py`。只需 Python 标准库。它重算两次逐步里程、轨迹连续性、地表接触、星光拾取、原生输入与箭头一致性、相机位置设置、入口结果、截图尺寸和所有证据文件摘要。它也会检查早期未通过记录仍然在场。静态复核不会重新启动游戏。

- `tea-xyz.csv.gz` 和 `k-xyz.csv.gz` 是 60 Hz 脚下位置，单位米，Y 向上，北为 −Z。记录从开场第一步开始，里程累加从第 24 步站稳后开始。用双精度计算相邻 XYZ 欧氏距离之和。
- `*-waypoints.csv` 保留决策时的实测坐标。`enter` 代表此步切入下一个提示，坐标为当时的脚点。`inspect` 是打开答题时的脚点。`enter 0` 为完成后退出，`finish` 含站稳观察。
- `*-stick.csv.gz` 前两分量是送给原摇杆的输入，后两分量为它自己的读数，保留死区响应。`controls.csv` 记录从 HUD 读到的文字、冲刺和幅度。`after` 指输入前已经解算的步数。
- `report.json` 保留星光中心与触发脚点、原生计数、首次触壁、失败样本对照及原生宿主的美术网格清单。`diagram.py` 仅根据脚点和原场景坐标重画 `route.svg`。图中标注位置有轻微取整。
- `web-before.json`、`web-after.json` 的位置是原本地恢复接口的区域相对量。`quay` 原点 XZ 为 (38, 86)，偏移 (4.6, 0, 3.55) 对应 (42.60, 地面, 89.55)。高画质、固定初始时间 10:21、朝北、960 × 600。使用隔离合成数据，未读取玩家档。
- `stage.json` 记录与联合 K 的源码对比。`build.json` 内 `baseManifest` 与 `unchangedByPath` 使用构建工具既有的 R8-63 参考，和联合 K 的对比请以 `web-before.json` 为准。

## 持有私有依赖时复现

以下目录仅在已获授权环境中可用。仓库不含全源、运行包、合成存档或任何玩家数据。所有输出使用新目录，不能指向正式树。

| 变量 | 内容 |
|---|---|
| `D`、`W` | 本证据目录绝对路径、全新的本地私有工作目录 |
| `JOINT`、`OLDWEB` | f95b5e8 联合 K 的候选目录及其生产构建目录，各自含 coach 或 runner |
| `A`、`PUBLIC`、`ENTRY` | R8-63A 参考候选、70 项静态资源和原版 runner |
| `BUILD`、`OBS`、`CSS` | P0-127 的 build.py 及相邻 run.py、原 83/85 observer 和 103 入口样式 |
| `HOST` | 048d112 的 M03 原生宿主目录，含 yard.mjs、host.ts 和 input.json，见 native.py 的三个摘要 |
| `IN`、`SEED`、`CHROME` | 原地区与植被输入目录、原合成测试种子、离线 Linux Chromium |

使用原锁定版本的 Node 24.24.0、Three.js r180、Rapier 0.17.3 和已备齐依赖的私有树。M03 的宿主复现见[上阶段](../m03-return-127k-20261228/REPLAY.zh-CN.md)，联合候选见[联合 K](../k-127-recall-return-20261228/README.zh-CN.md)。示例中的核 6 为本次云端空闲调度核。

```bash
set -eu
umask 077
python3 -B "$D/stage.py" "$JOINT" "$W/tea"
cmp "$D/stage.json" "$W/tea/stage.json"
(cd "$W/tea/coach" && node node_modules/typescript/bin/tsc --noEmit --pretty false)
python3 -B "$D/verify-entry.py" "$BUILD" "$A" "$W/tea" "$IN" "$PUBLIC" "$OBS" "$CSS" "$ENTRY" "$W/web" on
node "$W/web/runner/play.mjs" --verify
node "$D/menu.cjs" "$JOINT/coach" "$W/tea/coach" "$IN/field-habitat-v1/districts.json" "$IN/flora.json"
run_quay_host() {
  chrt --idle 0 nice -n 19 ionice -c 3 taskset -c 6 python3 -B "$D/native.py" "$HOST" "$1" "$A" "$IN" "$SEED" "$2" "${@:3}"
}
run_quay_host "$JOINT" "$W/survey"
run_quay_host "$W/tea" "$W/guided"
run_quay_host "$JOINT" "$W/control" "$D/hold-input.json"
(cd "$OLDWEB/runner" && nice -n 19 node "$D/web.mjs" "$CHROME" "$HOST/input.json" "$W/before" before)
(cd "$W/web/runner" && nice -n 19 node "$D/web.mjs" "$CHROME" "$HOST/input.json" "$W/actions" after actions)
(cd "$W/web/runner" && nice -n 19 node "$D/web.mjs" "$CHROME" "$HOST/input.json" "$W/scene" after full)
```

上述函数使用 Bash。浏览器的 actions 模式保留初始机位，跳过 H 键和题目截图，专测交互。full 模式另测 H 键并在答题前尝试截图。此次 full 在截图等待 215 秒后超时，终止在真实题目可见处，未完成后续交互。见 web-scene.json。`stage.py` 只操作新副本，做正向检查、反向恢复、再次应用和重复应用拒绝。原始生产验收器会拒绝全新导入产生的入口摘要。适配器先锁定原验收器和观察器，在临时只读观察器中检查新摘要，并要求仅撤去两个明确的接线差异时恰好还原原入口摘要。其余断言不变。观察器不给应用返回任何转换代码。

原生宿主按固定步长调用原游戏移动、姿态、地表、碰撞和星光逻辑。它从原 `main.ts` 提取访问和拾星判定，调用原按键和指针回调。初始化经已有的区域恢复路径，之后禁止再次定位。只有原视角跟随和矩阵投影，没有 Web 渲染。答题在最小 DOM 中触发真实回调。单独的 `menu.cjs` 只测界面契约，包括用实测坐标重放已收取与未收取分支，不计为实走。浏览器测试通过原 `play.mjs` 的 `openWorld` 运行本地生产入口，仅用按键、点击、页面读数和原样截图取证。

`hold-input.json` 仅含较早的键盘和摇杆事件。第三次命令在无茶棚改动的联合 K 上回放这些输入。若复现第 1090 步的完整求解回退，脚本会明确打印 `Reproduced earlier HOLD`。这是故障重现，不能当作成功完走。`export.py` 从保留的五个本地目录汇总证据，依次接受原版完走、候选完走、首次撞石、较早快走失败、原版同输入复现。请仅在证据目录副本中导出。

## 撤销

丢弃候选副本即可。若在同一私测源码副本原位撤回，先确认没有其他改动。

```sh
(cd "$W/tea/coach" && git apply --no-index --reverse --check "$D/quay.patch" && git apply --no-index --reverse "$D/quay.patch")
```

撤回后的源码应等于 `stage.json` 的 `parent`。同时改用未经修改的联合 K 构建及其原元数据，避免混用旧产物或候选摘要。无需修改存档。
