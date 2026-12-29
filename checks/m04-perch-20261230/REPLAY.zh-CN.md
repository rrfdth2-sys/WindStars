# 金盏停栖复核

从 [c29dc7d](https://github.com/rrfdth2-sys/WindStars/commit/c29dc7d1d8ef84c679fb2dc1af0d307aa476d8b3) 的逐蜜候选复核。这里只发布增量、脱敏记录和检查方法。以下路径均使用绝对路径。需要本地获准使用的 Mirror K 存档版开发输入、Node.js 24.24.0、Python 3.10+ 和 Git。保留上一版的独立输出 `OLDOUT` 和本次全新的空闲位置 `OUT`，不要在原工程、正式包或实际资料目录运行写操作。

## 读回已有证据

```sh
HERE="$PWD/checks/m04-perch-20261230"
PREV="$PWD/checks/m04-ecology-mirror-20261230"
python3 -B "$HERE/verify.py"
```

## 最小应用与撤回

只在已通过上版 `bower.patch` 的独立可写副本中执行。操作前断开要修改的文件与其他目录之间的硬链接。不要对已交付的 Web 或 APK 直接打补丁。启动器有清单校验，代码变化需要重新构建。

```sh
cd "$ISOLATED_C29_COACH"
git apply --no-index --whitespace=error --check "$HERE/perch.patch"
git apply --no-index --whitespace=error "$HERE/perch.patch"
git apply --no-index --whitespace=error --reverse --check "$HERE/perch.patch"
git apply --no-index --whitespace=error --reverse "$HERE/perch.patch"
```

## 重建和原几何复算

沿用[上版受控输入定义](../m04-ecology-mirror-20261230/REPLAY.zh-CN.md)。`OLDOUT` 是上版运行过 `check.cjs` 的构建目录，包含该检查器产生并经过校验的本地几何模块。只使用本地可信产物。缺少这个目录仍可对新候选编译及执行原来的 27 项检查。`OUT` 的父目录须存在且与输入位于同一文件系统，`OUT` 本身须不存在。旧版构建器会对不变资源使用硬链接，这些文件按只读处理。

```sh
set -eu
umask 077
export GOMAXPROCS=1
python3 -B "$HERE/assemble.py" "$SOURCE" "$BASE" "$PUBLIC70" "$INPUTS" \
  "$REF/observe.mjs" "$REF/walk.css" "$OUT"
for f in audit.json delta.json geometry.json contracts.json
do
  cmp "$HERE/$f" "$OUT/$f"
done
mkdir "$OUT/sight-check"
node "$HERE/sight.cjs" "$OUT" "$INPUTS" "$OUT/sight-check" "$PREV/after.json" "$OLDOUT"
cmp "$HERE/sight.json" "$OUT/sight-check/sight.json"
```

`assemble.py` 在私有临时目录中只重建上次补丁涉及的五个文件，验证原补丁哈希，再应用、拒绝重复应用、单独撤回、重新应用本次修复。合成的完整差异仅用于本地构建。这里的 `audit.json` 比较 Mirror K 与逐蜜加本修复，`delta.json` 比较 c29dc7d 与本修复。`sight.cjs` 读取实际草地三角面和着色器的风摆、脚边偏折、近镜压低公式，使用旧版记录的脚点和名义相机，以倒深度逐像素判别前后遮挡。排除穿近裁剪面的三角形。另按坡面高差推算五个相邻脚点，保留实测脚点相对地表的高度。模型不处理镜头遇障缩短、其他独立植被、角色、UI 和突发阵风，不能替代原生截图。

## 唯一一次生产入口试走

使用原有 Linux Chromium，`ECO_BROWSER` 所指的文件需与 `walk.mjs` 内的 SHA-256 一致。使用独立空目录。串行锁忙即退出，690 秒到时停止。不需要再次运行即可读回证据。

```sh
test ! -e "$RUN"
mkdir -p "$RUN/home/tmp"
(
  cd "$OUT/runner"
  export HOME="$RUN/home" TMPDIR="$RUN/home/tmp"
  export XDG_CONFIG_HOME="$HOME/.config" XDG_CACHE_HOME="$HOME/.cache" XDG_DATA_HOME="$HOME/.local/share"
  export ECO_OUT="$RUN" ECO_MODE=after ECO_BROWSER="$BROWSER" GOMAXPROCS=1 UV_THREADPOOL_SIZE=2
  node --check "$HERE/walk.mjs"
  flock -n -E 73 /tmp/windstars-render-serial.lock timeout -k 15 690 node --import "$HERE/walk.mjs" play.mjs --high
)
```

外部适配器只调整 Linux 无头浏览器启动参数、记录只读状态、发送键鼠输入并请求一张停栖原帧。原启动器会在新会话里通过界面选择高画质，最初的设置、画质改变、关闭三个事件由启动器生成。之后的操作经浏览器输入。计划沿用正午晴天、高画质、992 × 600、DPR 1，右键从 (615,272) 拖至 (615,334)，再从步行导航选择“沿花坡寻蓝蝶”，按 W 下坡。实际到达阶段以 [web.json](web.json) 和 [status.json](status.json) 为准。只采已有原生绘制计数，不触发完整性能采集，不进入用户 Windows，不导入存档。
