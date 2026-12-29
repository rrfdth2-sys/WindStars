# 月耳鸮巢复核

公开差异只适用于 [Mirror K 存档版](https://github.com/rrfdth2-sys/WindStars/commit/bcba724f03f2086ca8ba4e57c21dbc6bdd364c98) 的已校验开发输入。仓库不含私有工程、网格、整包或测试档。只检查本目录证据时，Python 3.10+ 标准库即可。

```sh
HERE="$PWD/checks/m04-silver-roost-20261230"
python3 -B "$HERE/verify.py"
```

## 应用与单独撤回

在隔离的原版开发副本中操作。先确认待改的两个旧文件为该副本独有。不要对已交付包直接打补丁。

```sh
cd "$CLEAN_ISOLATED_COACH"
git apply --no-index --whitespace=error --check "$HERE/roost.patch"
git apply --no-index --whitespace=error "$HERE/roost.patch"
git apply --no-index --whitespace=error --reverse --check "$HERE/roost.patch"
git apply --no-index --whitespace=error --reverse "$HERE/roost.patch"
```

## 授权环境重建

以下变量均为绝对路径。使用 Node 24.24.0，版本和摘要以 [构建记录](audit.json) 和 [构建脚本](build.py) 为准。`SOURCE` 指向包含原版 `coach/`、`flags.json` 的目录，上一级保留 `build/observed.json`。`ENTRY` 是解开的 Mirror K 存档预览根目录。`ASSETS` 是已验 70 项原静态资源，`INPUTS` 含地表植物和场区目录，`REF` 含原构建观察器与桌面样式。新输出位置 `OUT` 需与输入同一文件系统，目录起初不存在。未改文件只建立硬链接，修改项独立写入。所有输出均为私有临时材料。

```sh
umask 077
export GOMAXPROCS=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
python3 -B "$HERE/build.py" "$SOURCE" "$ENTRY" "$ASSETS" "$INPUTS" "$REF/observe.mjs" "$REF/walk.css" "$OUT"
node "$HERE/native.cjs" "$OUT" "$INPUTS" "$ASSETS" --offline-mesh
python3 -B "$HERE/rays.py" "$OUT"
for name in audit native-walk checks roost mesh rays
do
  cmp "$HERE/$name.json" "$OUT/$name.json"
done
```

`native.cjs` 在 Node 中加载原项目模块、E09 与本地目录，提供原构建用的离线入口常量和极简 DOM。使用实际的地表、原生公用物理、场景碰撞与冒险移动。先检查可站立性，只在初始化时一次设置合成脚点。第 1 步起只用原 `Adventure.tick` 的移动向量和自然停止，模拟 1/60 秒观察回调。单测部分另外模拟菜单、错层、失焦和暂停，不写入步行轨迹。这里没有完整世界的列车、角色和全部物理结构。脚本同时生成一个临时 V2 导入文件，使用默认空进度，零新增存档键。原文件及其载荷不可上传。

## 同机位离线复核

`rays.py` 使用 Python 3 与 NumPy 2.3.5，在同一观察机位按 2 像素间距抽样，求光线和双面三角形的最近交点。只统计头部几何轮廓内的射线，分母不含周围空白格。索引来自此补丁的固定近景网格顺序。该检查不生成图像。

`--offline-mesh` 导出观察脚点周围的地表、草、灌丛和 E09 实际本地三角面。坐标从 Three.js 的 (x,y,z) 换算为 Blender 的 (x,−z,y)。按原几何和固定风相采样顶点色，限定范围见 [mesh.json](mesh.json)。Blender 4.3.2、NumPy 2.2.4、Cycles CPU，使用同一相机、原生投影角、光向、随机种子和近似漫反射、距离雾。只在第二次绘制开启整个鸮巢几何批。原始三角面缓冲留在私有目录，无截屏输入或合成。此对照不含玩家、界面、完整世界、原 Web 着色器和后期。

```sh
flock -n -E 73 /tmp/windstars-render-serial.lock blender -b --factory-startup --threads 4 --python-exit-code 1 --python "$HERE/render.py" -- "$OUT" "$STILLS"
```

## 单次高画质生产入口试走

`RUN` 和 `STILLS` 分别使用新路径。浏览器与离线渲染互斥，锁忙即退出。先构建同会话独立对照片段，保留失败条件以复查入口保护。该片段只供独立测试页面使用，没有放入正式地图。

```sh
node "$HERE/plate.cjs" "$OUT" "$INPUTS"
test ! -e "$RUN" || exit 1
mkdir -p "$RUN/home/tmp" || exit 1
(
  cd "$OUT/runner" || exit 1
  export HOME="$RUN/home" TMPDIR="$RUN/home/tmp"
  export XDG_CONFIG_HOME="$HOME/.config" XDG_CACHE_HOME="$HOME/.cache" XDG_DATA_HOME="$HOME/.local/share"
  export ECO_OUT="$RUN" ECO_MODE=after ECO_BROWSER="$BROWSER" UV_THREADPOOL_SIZE=2
  node --check "$HERE/walk.mjs" || exit 1
  flock -n -E 73 /tmp/windstars-render-serial.lock timeout -k 15 780 node --import "$HERE/walk.mjs" play.mjs --high
)
```

`walk.mjs` 适配 Linux 离线无头 Chromium 和 SwiftShader。只使用经哈希校验的项目入口和本地可信文件，独立临时资料目录，未执行 Windows 命令文件。生产入口设置为 992 × 600、DPR 1、高画质。最初的设置、画质、关闭三个事件来自原启动器。其后经浏览器输入，先在自然出生点按 Esc，打开“世界扩展与存档”，选择临时文件并预览确认。第二份文档计划在合成林口按 M，点步行导航、沿林径看双鸮，再 W 前进、松开观察、S 返回。仅请求一张原生画布 JPEG，保留原帧，不含网页叠层。实际完成边界请读 [web.json](web.json) 与 [status.json](status.json)。独立对照页触发了原入口防护，未覆写它，也没有二次启动。

`web.json` 中 `path` 每条依次为物理步数、x、y、z、是否落地、是否繁忙、导航文本和文档序号。`states[].frame` 是原入口读取的物理步，不等于呈现帧，`renderer` 是整景读数。独立几何批数与整景读数不可直接相减来推算耗时。
