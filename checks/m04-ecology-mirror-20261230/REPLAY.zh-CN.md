# 在授权本地副本复核

使用 [bcba724 存档版](../k-mirror-save-preview-20261229/REPLAY.zh-CN.md) 对应的已核对输入和 [e6d14ae 构建说明](../k-mirror-desktop-20261229/REPLAY.zh-CN.md) 中的授权工具链。此处只包含差异、复核脚本与摘要。需要 Linux、Python 3.10 以上、Git、Node.js 24.24.0 和原依赖。脚本在本地工作，不下载、安装、发包或导入存档。

- `HERE` 为本目录，`SOURCE` 含存档版的 `coach`、`flags.json` 和已安装的 `coach/node_modules`，相邻 `build/observed.json` 供比对。
- `BASE` 为解压后的原存档版入口目录。网页清单的 SHA-256 为 `41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16`。
- `PUBLIC70` 含原 70 项静态资产，`INPUTS` 含编译用 `flora.json` 和 `field-habitat-v1/districts.json`。`REF` 含原 `observe.mjs` 和 `walk.css`。
- 使用绝对路径。`OUT` 必须是尚不存在的独立私有输出路径。为节省磁盘，未改文件用同文件系统硬链接，依赖使用链接。**输出中的已有文件也按只读对待**，编辑前另建副本。

```sh
set -eu
umask 077
python3 -B "$HERE/build.py" "$SOURCE" "$BASE" "$PUBLIC70" "$INPUTS" \
  "$REF/observe.mjs" "$REF/walk.css" "$OUT"
GOMAXPROCS=1 node "$HERE/check.cjs" "$OUT" "$INPUTS" "$PUBLIC70"
for f in audit.json contracts.json geometry.json
do
  cmp "$HERE/$f" "$OUT/$f"
done
```

`build.py` 在变动前校验原树、静态资源、入口和依赖，验证不能重复打补丁，反向应用后核对 860 个原文件，再次正向应用并构建。原始入口和候选均执行 `node play.mjs --verify`。构建工具只替换私有测试启动器中网页摘要及测试资料目录标识。运行依赖、原样式、地图挂载、主循环及存储检测保持不变。测试目录仅用于临时核验，不能作为交付包分发。

正常撤回直接继续使用原包。若要在未编辑的隔离源码副本中撤回增量，先停用候选，再执行下列命令，命令不涉及存档。已有构建不会随源码撤回自动改变。

```sh
cd "$OUT/coach"
git apply --no-index --reverse --check "$HERE/bower.patch"
git apply --no-index --reverse "$HERE/bower.patch"
```

## 地点、组件计时与实际入口

在上面同一组只读输入上执行。选址脚本只看既有地形布点、原生态源和资源摘要，不能推断可步行或无碰撞。独立组件计时复用上一步产生的本地测试模块和已挂载模型的原形状。与同样的原分区显示对照，交替 24 组，单组 65,536 次可见性计算或 1,536 次飞行姿态。计算本线程累计 CPU 时间的中位数，不把运行时间当作固定值核验。初试短批次低于计时粒度，故使用长批次报告。

```sh
python3 -B "$HERE/siting.py" "$SOURCE/coach" "$BASE" "$PUBLIC70" "$OUT" > "$OUT/site.json"
cmp "$HERE/site.json" "$OUT/site.json"
node "$HERE/phase.cjs" "$OUT" "$PUBLIC70" > "$OUT/component-time.json"
GOMAXPROCS=1 node "$HERE/phase-full.cjs" "$OUT" "$INPUTS" "$PUBLIC70" "$SOURCE/coach" > "$OUT/full-component-time.json"
python3 -B "$HERE/verify.py"
```

实际入口沿用 `Play-High.cmd` 内的 `node play.mjs --high`。外部 Node 驱动通过原包运行依赖，在 Linux 上以授权的无头 Chromium 158.0.8127.0 代替桌面浏览器。浏览器二进制 SHA-256 为 `78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121`。保留离线资源验证和原网页，路由及游戏代码不注入。每次新建独立 HOME，不读取用户档。关闭沙箱的无头浏览器只能在隔离云机上使用，勿用于外网或个人浏览。

将 `BROWSER` 指向已有云机浏览器，`RUNROOT` 指向空私有目录。持锁运行一次，锁忙立即退出。关闭其他图形任务后再分别复查原版和候选。下方列出两种可复核命令。实际候选本次使用 walk.mjs，原版只有后述两次超时尝试，未再启动第三次。以下命令只用于复核，网页清单之外的资料、原始完整归属记录和浏览器资料目录不能提交。

```sh
run_bower_entry() (
  set -eu
  umask 077
  mode=$1
  folder=$2
  run="$RUNROOT/$mode"
  test ! -e "$run"
  mkdir -p "$run/home/tmp"
  export HOME="$run/home" TMPDIR="$run/home/tmp"
  export XDG_CONFIG_HOME="$HOME/.config" XDG_CACHE_HOME="$HOME/.cache" XDG_DATA_HOME="$HOME/.local/share"
  export ECO_OUT="$run" ECO_MODE="$mode" ECO_BROWSER="$BROWSER" GOMAXPROCS=1 UV_THREADPOOL_SIZE=2
  cd "$folder"
  node --check "$HERE/walk.mjs"
  flock -n -E 73 /tmp/windstars-render-serial.lock timeout -k 15 3900 node --import "$HERE/walk.mjs" play.mjs --high
)
run_bower_entry after "$OUT/runner"
# Optional separate baseline capture, not run in this round
# run_bower_entry before "$BASE"
```

原启动器在新资料目录首次设为高画质时会主动点击设置、切换质量并关闭，所以头三个事件由启动器生成。之后驱动使用真实浏览器按键和鼠标输入。通过设置关闭时间流动和自适应分辨率，点击时间条中点。面朝北，右键从屏幕 (615,272) 竖直拖到 (615,334)，按原公式俯角为 0.363 弧度。姿态未通过脚本写入。浏览器的只读监听器记录输入、原生坐标和路线上已有的文字。截图采用 992 × 600 的原始 JPEG，未裁切。原归属统计接口只在主视图单独记录一帧，与屏幕性能按钮的十秒采样分开。

首次原版截图超过 120 秒，第二次归属查询超过 240 秒。两个测试都保留为 [HOLD](timeouts.json)，第二次唯一收到的合成帧仍是设置菜单，不作对照。可在临时副本中分别用 `reproduce-before.diff` 和 `reproduce-pre.diff` 从 `walk.mjs` 还原当时的驱动。两次均为 `ECO_MODE=before`，时限分别 900 秒、1,520 秒，CPU 亲和范围分别 0–6、0–7，进程优先级为 nice 12、空闲磁盘队列。新一轮不再连续录制合成器，进程使用系统默认调度。脚点、画面、帧数和耗时受云机调度影响，复算时区分输入轨迹与硬件表现。

## 现场证据界限

`meadow.json` 是同次候选中按 M 打开地图时的记录节选，`after.json` 是该次运行在收口时的原生记录。先在本目录执行 `sha256sum -c SHA256SUMS`。复核已取得的图片只需 `python3 -B verify.py` 和 Node.js，脚本不会进入游戏。以下可在拥有输入的本地构建目录按实际起飞脚点复算地面净高。只用于解释近景遮挡，未在游戏中替换摄像机或地形。

```sh
node "$HERE/framing.cjs" "$OUT"/paper-*.cjs "$OUT/geometry.json" "$HERE/after.json" > "$OUT/framing.json"
cmp "$HERE/framing.json" "$OUT/framing.json"
```

本轮按现有窗口收口。第 636 步出现收录，保留到第 648 步后主动中止外部驱动，退出码 130。渲染锁已释放。没有继续等第二次打开地图或十秒计时结束。`after.json` 保留实际写出的状态标识，`RUNNING` 表示截取于未终结的运行中，不能解释为浏览器已退出或原生十秒计时已通过。独立复核使用第 636 步原生界面收录、各次可信输入与地面坐标。更高机位仅作离线估算，未运行额外局次。
