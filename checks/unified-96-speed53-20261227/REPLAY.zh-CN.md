# 复核步骤

## 只用本目录的复算

在此目录使用支持 Python 3.10 及以上的环境。先运行 `sha256sum -c SHA256SUMS`，再用 `python3 -B recheck.py`。代码对两次触摸序列、速度、限速、站名命中、停车、旧键摘要、采样缺口及汇总值交叉核对。表中布尔值记录为 0 或 1，数字最多保留八位小数，缺失和空串留空。屏幕像素坐标仅用于检查触摸。只有原始私有记录能复查 WebGL 采样和关页后的实际写入。

## 原始输入

需要在已有授权云端材料的隔离工作目录操作。输入目录使用绝对路径，沿用 [96 上游的依赖与原生路线](../unified-69-8385-20261227/REPLAY.zh-CN.md)。不可替换成玩家浏览器资料。测试不调用外网，不需要新下载。固定源码、原模型、浏览器目录、测试存档、资源和原图均不在本目录。

- `UP`、`C96` 分别是 [96 提交](https://github.com/rrfdth2-sys/WindStars/commit/dca786730f968879a06f839a26b68c697d42f74e) 中的 `checks/unified-69-8385-20261227` 和 `checks/unified-96-exit-20261227`。原 96 源码树 `SRC96` 为上游的 `B/coach`，含已装依赖。`ZIP96` 是未改名的 96 实物 ZIP。另需上游原生 `B1` 读数和驱动。
- `C52`、`C53` 分别指向 [52](https://github.com/rrfdth2-sys/WindStars/tree/7c08a54bd8fb9531eeaf6c0e9adc1eb6b6c3d28a/checks/m02-52-69) 与 [53](https://github.com/rrfdth2-sys/WindStars/tree/a366708190e1d0d9b4f37f28bec43750bb842c18/checks/m02-53-69) 的检查目录。`M52` 含原有 base、release/on、walk，`M53` 含 candidate。确认 [来源表](upstream.json) 中的路径和提交。使用了原 52 空档步行抵站生成的合成档和原 53 的六个合成键。两个 Web 会话均新建资料且互不拷贝。
- `ROOT` 为与源码及固定资源同文件系统的新私有目录。复用固定文件的硬链接，只读使用，不可在其中就地编辑原件。构建生成的待改文件单独写入。依赖从候选目录内的独立 node_modules 指向既有依赖。
- `CHROMIUM` 指向已核验的 Chromium 158.0.8127.0。保留原 Node.js 24.24.0、Vite 6.4.6、Three 0.180.0、Rapier 0.17.3 与 TypeScript 5.9.3。保持 Python 断言开启。

## 生产构建和撤销

```sh
set -eu
umask 077
mkdir "$ROOT"
W="$ROOT/merge"
R="$W/candidate"
G="$ROOT/drivers"
mkdir "$ROOT/summary"
nice -n 17 python3 -B integrate.py "$SRC96" "$ZIP96" "$M52" "$M53" "$UP" "$C52" "$C53" "$C96" "$W"
cmp source.json "$W/source.json"
cmp build.json "$R/result.json"
cmp reverse.json "$W/reverse/result.json"
python3 -B derive.py "$C53" "$C52" "$R" "$G" > "$ROOT/scripts.json"
cmp drivers.json "$ROOT/scripts.json"
python3 -B gates.py "$W" "$M52" "$C52" > "$ROOT/gates.json"
cmp gates.json "$ROOT/gates.json"
node "$C52/predicates.mjs" "$R" > "$ROOT/predicates.json"
cmp predicates.json "$ROOT/predicates.json"
node "$G/regression.mjs" "$R" "$ROOT/regression.json"
cmp regression.json "$ROOT/regression.json"
node "$R/runner/play.mjs" --verify
node "$W/reverse/runner/play.mjs" --verify
```

## 浏览器

两个会话依次运行。启动器在原生产地址离线提供清单内文件，初始化脚本只写入特定的合成旧键并记录输入。首个会话沿用 53 先从设置界面关闭自适应和时间流动，第二个保留触屏默认值。行车时使用 Chromium 触摸事件。程序一直由游戏循环控制，没有写入坐标、车速、座位、选站或联锁状态。测试驱动从 53 的原文件派生，增加了 96 身份、运行钩子和实际三档测量，确认调速后普通选站、制动与下车仍然可操作。

```sh
python3 -B run.py "$G/web.mjs" "$R" "$M52/walk" "$CHROMIUM" "$ROOT/narrow" 576
python3 -B audit_web.py "$ROOT/narrow" "$G" "$C53" "$ROOT/summary"
python3 -B run.py "$G/web.mjs" "$R" "$M52/walk" "$CHROMIUM" "$ROOT/wide" 844
python3 -B audit_web.py "$ROOT/wide" "$G" "$C53" "$ROOT/summary"
```

浏览器序号、触摸时间、滑行距离、内部渲染分辨率与自动回站时长会受负载影响。测试以实际读数和约束判定。原始记录复算应导出相同摘要。实跑新会话不能提前指定摘要，也不与前次的帧耗混算。


## 银岭原生对照

使用原 96 的 B1 驱动目录 `B1` 及全部 112 个步骤文件，上游 `F/seed.json` 对应的固定站外合成档 `SEED` 与 [原核验器](../unified-69-native-20261227/extract.mjs) 的绝对路径 `EXTRACT`。已实际核对该核验器在 96 提交中的 Git 对象为 `f515e476c373f37b8e8b40c2163bcca4c79bce54`。运行时不用任何浏览器窗口。

```sh
chrt --idle 0 ionice -c 3 nice -n 19 python3 -B native.py run "$B1" "$R" "$M52" "$SEED" "$ROOT/native"
python3 -B native.py verify "$B1" "$R" "$ROOT/native" "$EXTRACT" > "$ROOT/summary/native.json"
python3 -B recheck_native.py
```

最后一行使用本目录的脱敏摘要与同一分支上游的 `../unified-69-8385-20261227/comparison.json`，也可把原比较文件的绝对路径作为参数传入。复测只更换源码和 Web 清单身份、来源记录、调速开关及其许可值。原生驱动的场景装配、路线、交互、输入采样、固定步和物理求解逻辑均保持原样。先核验源树和完整候选 Web 清单，再由 Node 和 Vite SSR 使用源码与资源。没有执行浏览器中的生产脚本。

[运行后的交叉核验](postflight.py)对**本次已封存的三轮原始资料**逐项复算。另一次新运行会产生独立的计时和帧序号。使用下面的命令时，`ROOT` 指本次原资料目录，含 merge、drivers、narrow、wide、native。对比过的摘要已在当前核验目录中。

```sh
python3 -B postflight.py "$SRC96" "$ZIP96" "$M52" "$M53" "$C53" "$B1" "$EXTRACT" "$ROOT" > "$ROOT/recomputed.json"
cmp postflight.json "$ROOT/recomputed.json"
```
