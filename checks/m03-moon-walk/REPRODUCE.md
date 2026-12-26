# M03 双景步行复核

本轮使用一份独立的原 R20 工作副本。原包、GLB、构建输出、浏览器状态和完整输入记录都留在私有目录。GitHub 只保留候选、复核工具、摘要和抽样坐标。不要用本分支的整个 `src/main.ts` 覆盖 R20，它还包含其他历史候选。

在本分支检出根目录可先执行 `sha256sum -c checks/m03-moon-walk/SHA256SUMS`。然后用 `node checks/m03-moon-walk/audit.mjs` 只读核对本目录回执的哈希关联、轨迹一致性、原始联锁及 HOLD 退出码。该命令无需私有资源，也不能代替重新运行游戏。清单列出本轮相对 `ed6d0d6` 的所有变化，清单自身除外。下列复核步骤在另一空目录运行。

## 输入与隔离

在空目录中执行。把本分支的 `checks/m03-moon-walk/` 放在同名路径，另取本分支原有的 `checks/m03-rail-vein/clearance.mjs` 和 `checks/m03-rail-vein/walk-gates.json`。这两个文件仅作读数参照，不运行旧的密殿步行脚本。把下列变量指向已有的授权资源。

- `R20_ZIP` 为原 `WindStars-Local-Workspace-20261223.zip`，SHA-256 见 [provenance.json](provenance.json)。
- `FEATURE` 为本分支检出的只读目录。沿用该分支已有 `tests/m03-creekwind-host.local.mjs` 和 `tests/m03-jade-link-host.local.mjs`，Git blob 分别为 `c459a9440d21438718a745e528baae1a43591d8b`、`5ae0c88e563687e60dd56fc4ad8e3ee6e1288aa1`。
- `R8_DATA` 为 [M02 已存轴线数据](https://github.com/rrfdth2-sys/WindStars/tree/3016d7acefe36c0010bb9dc8c5729e240f1d48e5/checks/m02/cloud-rail-cartography-20261224/data)。两个只读文件的 Git blob 会在运行时验证。
- 使用与原 `package-lock.json` 匹配的依赖目录 `R20_MODULES`，放在工作根，使 `reference/`、`source/` 和 `checks/` 使用相同依赖。本次用 Node 24.24.0、Three 0.180.0、Rapier 0.17.3、esbuild 0.25.12、Vite 6.4.6、TypeScript 5.9.3。另用 Python 3、Git、Playwright 1.66.0 和本机 Chromium 158.0.8127.0。
- `M03_BROWSER` 只指向本机可用的无头 Chromium。本次可执行文件 SHA-256 为 `78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121`。不读取真实浏览器配置、用户存档或 Windows 工位。

```bash
set -eu
umask 077
C=checks/m03-moon-walk
mkdir private
python3 "$C/provenance.py" "$R20_ZIP" private/inputs.json --prepare
cmp private/inputs.json "$C/provenance.json"
ln -s "$R20_MODULES" node_modules
export M03_INPUTS="$PWD/inputs" GOMAXPROCS=1 RAYON_NUM_THREADS=1
cp "$R8_DATA/surface.json" "$R8_DATA/below.json" private/
P="$PWD/$C/runtime.patch"
(cd source && git apply --check "$P" && git apply "$P")
python3 "$C/patch.py" private/replay.json
cmp private/replay.json "$C/replay.json"
node "$C/gates.mjs" "$FEATURE/src/main.ts" private/gates.json
cmp private/gates.json "$C/gates.json"
node "$C/build.mjs" private/web
cmp private/web/build.json "$C/build.json"
```

`--prepare` 校验归档后只提取 `source/`、`inputs/`，另写 `reference/` 供差分。现有目录会阻止提取。去掉该参数即可复核已存在的 `reference/` 和 `inputs/`。未采用归档中的预编译网页。测试目录必须是新的，每次网页、开关组合或原生输出均使用新文件名。

`patch.py` 比较 797 个原始文件，在临时目录重放、拒绝重复安装并反向还原。实际回退时先清除 `VITE_WS_PRIVATE_M03_MOON_WALK` 并重新构建。需要撤回源码时，在无重叠编辑的独立副本中先做 `git apply -R --check "$P"`，再执行 `git apply -R "$P"`。保留其他分支已有的月弦观景架模块及并行改动。

`gates.mjs` 读取 R20 和本分支两个入口的原表达式，共 24 种组合。实际 TypeScript 检查和四次生产构建对应 R20。构建沿用 `tools/m02-unified-web.mjs` 的原三车、封存 Forge、车场及封闭接收端、C03 和独立副本设置。生产候选只多开 `VITE_WS_PRIVATE_M03_MOON_WALK=1`。未设置或设为 `0` 时比较全部输出文件。

## 原生复核

```bash
mkdir private/native
mkdir -p source/tests
cp "$FEATURE/tests/m03-creekwind-host.local.mjs" "$FEATURE/tests/m03-jade-link-host.local.mjs" source/tests/
node "$C/prepare.mjs"
for kind in silver tide; do
  for mode in off on; do
    (cd source && M03_OWNER="$kind" node "../$C/native.mjs" "$kind" "$mode" "../private/$kind-$mode.json")
    cp "private/$kind-$mode.json" "private/$kind-$mode.trace" private/native/
  done
done
M03_OWNER=silver node "$C/geometry.mjs" private/silver-on.json private/geometry.json
cp private/geometry.json private/native/
node "$C/compare.mjs" private/native
node "$C/s12-contact.mjs" private/tide-on.trace private/s12-contact.json
cmp private/s12-contact.json "$C/s12-contact.json"
for kind in silver tide; do
  (cd source && M03_OWNER="$kind" node "../$C/support.mjs" "../private/$kind-on.trace" "../private/support-$kind.json")
  cmp "private/support-$kind.json" "$C/support-$kind.json"
done
cmp private/native/native-parity.json "$C/native-parity.json"
for mode in on off; do
  (cd source && M03_OWNER=joint node "../$C/native.mjs" silver "$mode" "../private/joint-$mode.json")
  cp "private/joint-$mode.json" "private/joint-$mode.trace" private/native/
done
cmp private/native/joint-on.trace private/native/joint-off.trace
cmp private/native/silver-on.trace private/native/silver-off.trace
for mode in on off; do
  (cd source && M03_OWNER=silver node "../$C/native.mjs" silver "$mode" "../private/fixed-$mode.json" ../private/native)
  cp "private/fixed-$mode.json" "private/fixed-$mode.trace" private/native/
done
cmp private/native/fixed-on.trace private/native/fixed-off.trace
sha256sum private/native/*.trace
node "$C/joint.mjs" private/native --pairs
cmp private/native/joint-parity.json "$C/joint-parity.json"
```

原生开关核对分三组。第一组为单车，第二组为三车，第三组把三车的全部方向输入给单车重放。各组启用与关闭景观时逐步文件必须逐字节相同。前两组独立使用位置反馈产生方向向量。`fixed-commands.mjs` 根据各自的原始姿态、转向点和输入曲线恢复两组指令，分别与实际执行时保存的指令哈希比对。仅第三组接受第四个目录参数。它发送校验过的三车方向向量，仍用原来的人物、时步、碰撞、停步和乘降条件，不写入回放中的位置。

不带 `--pairs` 运行 `node "$C/joint.mjs" private/native` 时保留严格的跨宿主逐字节检查。本次该命令退出 1。`--pairs` 另起子进程收集同一退出码，同时逐组严格核对开关一致性，跨宿主时逐步记录实测差值。接地、目标标签、方向、头顶读数及停靠流程仍逐一比对。`rawStepEquality` 描述三车与单车原始反馈轨迹的总体相等性，`pairs` 描述每种配置下的景观开关对照，`cross` 描述跨宿主误差，`i` 从 0 开始。此项和下文的站台严格检查是两个独立条件。

本轮入口先从归档的坐标和原 `WorldCore.locate` 计算相对位置，通过 `WorldCore.restore` 确认原站台，只在这里布置一次测试起点。原登车、下车、再登车处理器及 Rapier 障碍体均参与测试。步行提交原 `Adventure.tick` 的方向向量，原生相机仅用于驱动 LOD。银月各检查点至少提交一次零方向输入，核对接地与 `canStand`。S12 每处另停 16 个固定步。单车对照使用实际对应的服务，联合对照使用原 `m02-dual-entry.ts`。原生宿主调用原 `valley`、`WorldCore`、`starCourt`、`scenery`、`falls`、`expedition` 和 `reef`。载入 `pavilion.glb`、`pavilion-far.glb` 和 `scenery.glb`。使用原 Meshopt 解码器，并按游戏顺序在等待壁龛陈设前登记旧场景碰撞。E10B 文件只从校验过的本地输入取，保留原资产哈希和接触检查。未加载可选扩展包，跳过贴图解码，用替身骨架和内存 DOM，不运行完整天气、存档和渲染循环。切换只控制是否调用景观回调。实际入口和画面另由下节检查。

`measure.mjs` 用 N01–N08 或 T01–T05 折线测 XZ 距离，减原车 1.145 米扫掠半宽及实测胶囊半径。另外按实际水平停放车体的逆旋转局部坐标，量角色到原 2.40 × 0.72 × 1.30 米长方体和 0.14 米站牌柱的水平余量。后者不替代扫掠判据。景观复核另用 104 条轴线、六区包围盒及挡架参考点。所有测距都只作审查，不更改许可或线路。

```bash
node "$C/strict.mjs"
```

上条命令是独立的原标准检查，预期退出 **1**。原始输出见 [strict-exit.json](strict-exit.json)。在没有这份回执的新目录可执行 `node "$C/record-strict.mjs"` 记录退出码。任何一次往返成功都不会放行该门槛。

## 楼阁转角与方向输入

`geometry.mjs` 在未挂载候选前，先按真实流送地形和楼阁碰撞检测旧环径与五个北绕位置。旧点必须站不住，新的五个位置必须可站立，并逐步验证整条修订路线。旧走法的网页现场见 [PAVILION.md](PAVILION.md)。下列测试复用 `route.mjs` 里的同一组转向点、速度和前视算法，分别保持方向 6、12、18、24 个物理步，在观察点松开方向 18 步。用原输入曲线与角色控制器，测量是否碰墙、攀爬、离地、涉水，核对原服务和座位。各次进程重新加载场景。

```bash
for n in 6 12 18 24; do
  (cd source && M03_OWNER=silver node "../$C/steering.mjs" "$n" "../private/steer-$n.json")
done
node -e "console.log(JSON.stringify([6,12,18,24].map(n=>require('./private/steer-'+n+'.json')),null,2))" > private/steering.json
cmp private/steering.json "$C/steering.json"
```

`pavilion-web-hold.mjs` 仅用于核对已封存的首轮失败记录。使用当时的私有输入 `node "$C/pavilion-web-hold.mjs" private/silver-web-b private/pavilion-web-hold.json`。该工具交叉验证先前阶段的 284 帧及五个控制台样本，不能将后来的路线当作旧输入。无需重跑该失败路线。

以上方向保持测试使用原生宿主。后面的统一浏览器运行使用真实页面输入。

## 统一网页与取景

以下命令分开执行，任何一次只开一个重任务。云端因工作盘空间不足，在三份关闭版各自完成独立构建、逐文件比较和回执归档之后，对本次产生的三份相同输出缓存作了硬链接去重。去重后 93 个文件的内容及各自清单哈希再次通过。开启版构建和源文件未参与缓存去重。网页临时目录单独保存新画面和日志，沿用原来的一份开启版构建。测试加载上节核过清单的生产构建。所有应用请求由本地拦截器从同一个构建目录应答，地址栏的 WebView 域名仅作同源标识。没有联网部署，浏览器上下文用完即关闭。每次只在初始站台注入一次经原迁移函数构造的测试起点。地表起点按归档的 `tests/u01-g-dual-touch.mjs` 使用草原原点 (0, 18.279682575062147, 115)，地下起点使用潮汐区域原点 (−106, −26, −199)。写入区域相对坐标，启动后再核对实际位置与站台中心距离。时钟固定在 10:21，画质为 0，关闭自适应，启动时设置七个旧键哨兵，并让游戏写自己的私有副本。这里只核对合成键。

严格模式未设置 `M03_OBSERVE_SETTLE`。首次保留的严格中断可在 [b98a9a4 的脚本版本](https://github.com/rrfdth2-sys/WindStars/tree/b98a9a4ecae3bad847158e797ef2e972b71c9540/checks/m03-moon-walk) 核对。该次 `web.mjs` 的 SHA-256 为 `9c3a04a8018b1818725257cd9dd4f3029aea003de0fd18702acdee4b714a7672`。原始帧号、姿态和停步时机受机器负载和输入事件到达时机影响。若新的严格检查没有在相同位置中断，以该次实际记录为准。

```bash
unset M03_OBSERVE_SETTLE
export M03_BROWSER
if node "$C/web.mjs" tide private/web/on private/tide-strict; then
  node "$C/web-report.mjs" private/tide-strict private/strict-completed.json
else
  # 只接受原停步接地断言触发且已恢复的中断，其他错误会再次退出。
  node "$C/s12-web-hold.mjs" private/tide-strict private/strict-receipt.json
fi
```

银月路线保持默认严格停步。本次沿用上文已经取得的 S12 严格中断回执，不追加第四轮 S12 渲染。`M03_OBSERVE_SETTLE` 仅为脚本中的可选观察分支，本阶段没有用它补齐中断路线。下列命令只复核银月路线。网页正常重登车后退出 0。本次摘要脚本另有两帧没有满足对景观包围盒大于 1 米的补充要求，因此先保存摘要，再按原门槛退出 1。保留退出码并核对具体原因，其他错误直接停止。

```bash
unset M03_OBSERVE_SETTLE
node "$C/web.mjs" silver private/web/on private/silver-web
if node "$C/web-report.mjs" private/silver-web private/web-silver.json; then
  echo "No visual stand-off miss in this run"
else
  code=$?
  test "$code" -eq 1
  node -e "const q=require('./private/web-silver.json');require('node:assert')(q.status==='RETURNED_TO_SAME_CART'&&q.extra.visualStandOff.status==='HOLD'&&q.extra.visualStandOff.misses.length>0);console.log(q.extra.visualStandOff)"
  echo "Visual stand-off HOLD. web-report.mjs exited $code"
fi
```

私有画册额外要求当时的 S12 中断目录，按 `s12-web-hold.json` 逐项比对原始记录、轨迹、指针事件和取景帧的 SHA-256。它不能接受另一轮画面冒充历史记录。可选的第四个参数为当时银月第一次遇到楼阁中断的目录。没有相应原始材料时，只做上文的独立路径验证和静态回执检查。

```bash
node "$C/proof.mjs" private/silver-web private/tide-c private/WindStars-M03-R20-evidence.html private/silver-web-b
node "$C/proof-check.mjs" private/WindStars-M03-R20-evidence.html private/proof-qa.json
```

- 乘降点按原按钮。行走、转向和双指缩放只向原页面发送浏览器触摸事件。控制器、时步、相机和角色位置都不由观察器改写。上车、下车和重登车都核对原站、服务、原车位置、处理序号和三车停靠表。远离车站后，界面的默认车信息会变化，此时只使用三车停靠表作连续核对。
- `observer.mjs` 在原场景绘制结束时记录帧序号、角色位置、接地、胶囊、当前服务、乘坐阶段、处理序号、两处分级、三车表、原登车条件、翡翠线与竖井、车场的联锁字段、封存 Forge 的区域及端点和提交量。Web 的步行长度对相邻渲染帧的三维位置求和。`extra.legs` 分段记录触屏行程、停步点间直线距离和首次进入目标 30 厘米范围后的最大水平偏差。原样计入触控越过目标后的回调。每个渲染帧可包含多个固定步，不能用其估算物理步数或漏掉的接触事件。读回画布、软件渲染及自动化开销均在运行中，时间不代表设备性能。
- `original` 是应用完成渲染的游戏画布。比较帧只在同一个同步回调中隐藏一处景观、重绘、恢复并再次重绘，核对相机参数。比较数字用恢复与隐藏两次重绘作差，`replay` 另外记录恢复重绘相对原帧的差异。恢复重绘时另按实际绘制的网格与目标统计，主画面单列。重绘没有占用行走帧序号。`trailhead-arrival` 和 `lake-arrival` 在本次转向或缩放之前保存，与两个拉近后的观察点分列。每个测试目录中的 `record.json` 记录运行时三个脚本的哈希，汇总前校验。地标绘制成本不代表整帧提速。
- `web-report.mjs` 复核浏览器生成的触控事件、轨迹、停步点、原帧、旧键摘要及绘制差值。网页汇总和原帧哈希与当次实际取样绑定，换机后不能用整份 JSON 逐字节比较。复核前保留各次独立目录。画册分列银月实走、独立 S12 严格中断和银月旧走法中止，帧号独立。本轮提供的私有证据包含楼阁旧帧。HTML 未内嵌游戏模型、真实存档或网页运行代码。GitHub 不含原始 PNG、游戏构建、测试浏览器目录及原始存档。
