# P0-123 复验方法

## 在报告目录离线复算

检查时保留 Python 断言。原生记录逐步计时以微秒保存，汇总表以毫秒保存，P95 取第 ⌈0.95n⌉ 项。启动期、行车和停车不能合并解释为一种负载。

```bash
set -euo pipefail
sha256sum -c SHA256SUMS
python3 -B native_check.py | cmp - native.json
python3 -B native_negative.py
python3 -B web_check.py
```

两项负测在内存中改动记录，分别检验逐步计时和控制数据、浏览器与像素证据的内部约束。Web 复算会检查四张原图的散列，全部原始像素重比还需要授权环境内的对应截图。仓库不含完整存档、逐步世界坐标、源码目录、可执行包、用户资料或浏览器配置目录。

## 授权环境的原始证据

S 为原 63 目录，B 为 123 原先的本地目录，包含原生 coach 和三组已锁定的构建缓存。K 为相邻的 p0-123-return-20261227 检查目录。CSS 为既有 103 的 walk.css。Y 为 121 的 boundary，I 为原始区划和植物输入根目录，SEED 沿用原 69 的合成种子，CHROME 为已锁定的 Chromium。P 为独立私测目录。用绝对路径。检查私有证据无需再开场景。

```bash
set -euo pipefail
umask 077
export GOMAXPROCS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 RAYON_NUM_THREADS=1 UV_THREADPOOL_SIZE=1
python3 -B project.py "$P" "$B/coach" "$S/runner/web" | cmp - web.json
```

`project.py` 用 Pillow 与 NumPy 检查 PNG 的解码像素、最终帧缓冲的原始 RGBA、载入文件和逐帧守卫，调用 `geometry.mjs` 在内存中读取候选轨道曲线和代理。几何脚本把实录车心及左右轮位投影到该段前两块合并承托面，求交只作覆盖核对。Web 操作不读取此脚本。A 的投影也使用同一 B 参考几何，只用于标里程，不代表 A 有这些代理。

## 本次实测使用的流程

仅记录复现条件。下列命令会重新运行场景，需要全新私有输出目录和同一组授权输入。不同运行的时刻、机器占用、实际耗时与原始摘要会变。Python 3，Node 24.24.0，原锁定依赖和 Git。不要把新运行的输出直接覆盖本轮证据。

```bash
set -euo pipefail
umask 077
export GOMAXPROCS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 RAYON_NUM_THREADS=1 UV_THREADPOOL_SIZE=1
mkdir "$P"
python3 -B pin.py "$S" "$B" "$K" "$CSS" "$P/game" | cmp - identity.json
python3 -B native.py "$K" "$Y" "$S" "$B" "$I" "$SEED" "$P" NB NA
mkdir "$P/export"
python3 -B native_export.py "$P" "$P/export"
nice -n 19 node web.mjs "$S" "$P" "$Y" "$SEED" "$CHROME" jadeB
python3 -B control.py "$P/control"
nice -n 19 node "$P/control/web.mjs" "$S" "$P" "$Y" "$SEED" "$CHROME" jadeA
python3 -B project.py "$P" "$B/coach" "$S/runner/web" > "$P/export/new-web.json"
```

浏览器按 B → A 串行，候选关闭后再开原版。实际使用的 A 观察器可设置 UTC 时间 `END_AT`，本轮为 2026-12-27T11:27:13Z。到时间或拍完原轨接口后剩余不足 240 秒，便在两帧之间停止取样、松开触点并关闭浏览器。该保护触发时会留下 `wall budget` 且命令非零退出。检查最末帧以前共同的输入、图像和状态，不把终止清理的松手算作同输入制动。若正常完整重放，不设置该环境变量。没有使用脚本的 tideA 或 tideB 备用路径，也没有额外开一组升降场景。
