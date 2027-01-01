# 877 静止转镜头试验的复核与回退

## 直接复算已归档样本

在本目录运行以下命令。Python 3.12，保留断言，不需要安装游戏。matched.py 另读同分支上一级的旧 [walk-B2.json](../p0-877-solver-writes-20270101/walk-B2.json)，先核 SHA-256。没有旧目录时，仅 verify.py 也能复算本轮的两组比较、站台及恢复反例。

```bash
set -euo pipefail
sha256sum --quiet --check SHA256SUMS
python3 -B verify.py
python3 -B matched.py
```

- [compressed.json](compressed.json) 保存原始字节长度、SHA-256 和分片顺序。拼接每片去掉末尾换行的 Base64，再解码和解压 gzip。verify.py 在内存中做这一步。样本 A1、B、A2 是独立进程，pair-A1、pair-B 是两进程轮流放行，profile 只用于解释上轮试件，station-a 和 station-b 只用于乘降。未上传模型、存档、完整应用或私有安装文件。
- [metrics.csv](metrics.csv) 给出均值、P50、P95、最大值及合计。按从小到大第 ⌈分位数 × 样本数⌉ 项计算。小于 20 个样本时 P95 为最大值，尤其两次传送与 10 次行走回调仅表示本次最坏样本。全程保留所有样本。窗口会相交，不能把分组加起来当作总计。
- 原始 steps 和 callbacks 行是阶段、墙钟 ms、线程 CPU ms、起始 performance.now 的 ms。solves 行是求解序号、阶段、临时屏蔽数量、原生求解墙钟及线程 CPU。stages 行是序号、阶段、开关路径、墙钟及线程 CPU。旧 profile 没有末尾起始时刻，栈采样 [scopes.json](scopes.json) 按微秒记录开始及区间，每层依次为调用数、扣掉子级的墙钟和线程 CPU。gc 行是 performance.now 时基下的开始、持续 ms、类型、标志。Node 的已上报 GC 有交集时只报墙钟重叠。
- 每个普通固定步的计时包含嵌套区间。disjoint.csv 的 callback = native + loops + restOfStep + outsideSim，sim 是前三项之和，保留到 0.001 ms，可能有舍入差。loops 是紧贴原生求解调用的启停循环。不含每次读取、恢复中断和控制守卫。线程时间短区间量化明显，先看循环墙钟。查询与索引数只有回调增量，没有将增量平摊到具体步号。arrival 的求解数包含传送菜单额外的求解，而回调时间只含实际 rAF 同步执行。startupThroughBirth 含首次回调，不能再加一次。stepsSeconds 固定按普通步数除以 60，callbackSeconds 是同步回调墙钟合计，排除宿主和进程间等待及菜单事件。仅在 CPU 宿主用固定输入时间戳驱动，无实际显示帧率。
- [windows.csv](windows.csv) 的 entered、reused、woke 分别是整批进入次数、跨步复用次数、查询临时启用数。enabledAfter 字段对应回调结束时仍被候选暂时关闭的数量 held，正常值为零。baseline 是原求解前后每成员各一次的循环写，candidate 是实际分支计数。校验式为原写次数减去被复用的整批双向写，再加查询临时暴露成员的双向写。这里不计独立的 Forge 开关。小型绑定另外逐次截获 coSetEnabled 核数。
- 站台的 calls、duration 顺序为线程 CPU、墙钟，单位微秒。steps 为累计求解号、角色 xyz、胶囊、接地、铁路忙、车态、座态、速度、制动、门、踏板、车厢地板、Forge 活跃、累计查询和累计完整更新。station-write 每行是步号、屏蔽数、held、累计关写、开写、恢复、借用例外、范围启用、直接读取、进入、复用、中断、未登记、静止计数和距完整重建步数。无此字段的原版为 null。输入 SHA 覆盖摇杆事件，菜单与乘降按钮另存于 events。
- [guards.json](guards.json) 是计时之后的临时反例。异常用三个隔离小世界单独测量。画面只核实原始资产及主画面、镜面、阴影、调色列表数量与三角数，真实像素和 GPU 时间未测。CPU 宿主发原回调，含指针捕获模拟，没有真实浏览器事件信任或设备触屏结论。

## 可恢复的独立源树

|对象|SHA-256|
|---|---|
|原交付源|c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d|
|原交付 Web|b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1|
|原交付 121 文件清单|c44f41c1b98a1c3ae019919be8336abe636a9e44d018be94526f7360d043c3be|
|本次试验源|d1b0bddea9ba3e6a5923f4360beeeb501aebac7651f2cb62760db7ac9ce89b7c|
|本次试验 Web|6b4416dbb830a7a8e81ea7b2559bddc38bd1d0f5a9ad06464b48cc5acb3d7b74|
|试验 121 文件清单|e5bc57ceb05d944bc4638ffa55ebfb4943f50cae21593e364f8e360b2d84c99a|
|单一源差量 stationary.patch|172a70ddb6db26ee36c443d85d5e3f3e77f2e4c65619b1892356f818ee1cc869|

实际使用 [877 合流版](../p0-877-journal-straight-20270101/REPLAY.zh-CN.md) 的授权输入。按该文定义 BASE、KIT、MERGED、HELPERS，WORK 指向新建的空目录。实际环境为 Linux x86-64、Node 24.24.0、TypeScript 5.9.3、Vite 6.4.6、Three 0.180.0、Rapier 0.17.3。只读共享原依赖。这里是独立 QA 复现步骤，无需替换原玩家包。原构建目录与新目录不重叠。

```bash
set -euo pipefail
umask 077
S="$PWD"
PREV="$(cd ../p0-877-journal-straight-20270101 && pwd)"
T="$WORK/trial"
A="$MERGED/WindStars-Journal-Straight-20270101"
B="$T/WindStars-Stable-View-20270101"
python3 -B "$S/build.py" "$BASE" "$KIT" "$T" "$MERGED"
for key in files source build launcher; do cmp "$T/$key.json" "$S/$key.json"; done
cmp "$T/production/manifest.json" "$S/manifest.json"
node "$A/play.mjs" --verify
node "$B/play.mjs" --verify
python3 -B "$S/source.py" apply "$MERGED/source/coach" "$WORK/forward" > "$WORK/apply.json"
python3 -B "$S/source.py" reverse "$T/source/coach" "$WORK/reverse" > "$WORK/reverse.json"
diff -rq --exclude=node_modules "$WORK/forward" "$T/source/coach"
diff -rq --exclude=node_modules "$WORK/reverse" "$MERGED/source/coach"
cmp "$WORK/apply.json" "$S/apply.json"
cmp "$WORK/reverse.json" "$S/reverse.json"
```

原 877 仅在七个功能源文件与一处摘要校验表改变。869 个文件字节相同。源码前后各自独立验证，重复套用拒绝。已核 3,234 份依赖、106 个候选源锁、57 项开关、30 个存储用例、6 个拒绝用例、29/29 入口可达、70 份原始资产一致。101 个 Web 文件按生成名归一后 82 个内容不变、11 个只改引用，另外 8 个有代码变化。[构建记录](build.json) · [源码摘要](source.json) · [文件差异](web-diff.json) · [正向](apply.json) · [逆向](reverse.json)

B 独立资料名 R8-63-127K-Stable-View-20270101，未生成新安装包。使用 A 即回到原行为。源码退回使用上方 reverse 命令在新目录还原，不能把旧版的 retain.patch 叠在 B 上。

## 仅在需要重采样时使用的宿主命令

以下与只读复核互相独立。U 为[上一版归因目标](../p0-877-solver-writes-20270101/REPLAY.zh-CN.md)的 WindStars-Solver-Window-20270101 目录，仅供第一条 profile 读取。没有 U 也可直接使用仓内已归档的归因资料。不要用重跑的时间替换本次样本。profile.mjs 生成的私有闭包内容留在隔离目录，公开只存标识摘要。计时器通过内存挂钩精确匹配已核实的编译块，校验失败即停止。

```bash
export HOME="$WORK" TMPDIR="$WORK" NODE_PATH="$BASE/node_modules" LANG=C.UTF-8
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
THREE="$BASE/node_modules/three"
python3 -B "$PREV/dom.py" "$A/web/index.html" "$WORK/dom.json"
cd "$WORK"
function sample877View() {
  local tag="$1" script="$2" app="$3" mode="$4"
  mkdir "$WORK/$tag"
  timeout 212s node --max-old-space-size=3200 --v8-pool-size=1 "$S/$script.mjs" "$WORK" "$THREE" "$HELPERS" "$WORK/$tag" "$app" "$mode"
}
sample877View attribution profile "$U" B
for fault in solve on off; do
  node --v8-pool-size=1 "$S/edge.mjs" "$T/source/coach" "$WORK/edge-$fault.json" "$fault"
  cmp "$WORK/edge-$fault.json" "$S/edge-$fault.json"
done
sample877View A1 travel "$A" A1
sample877View B travel "$B" B
sample877View A2 travel "$A" A2
mkdir "$WORK/pair"
cp "$WORK/dom.json" "$WORK/pair/dom.json"
timeout 315s node --v8-pool-size=1 "$S/paired.mjs" "$WORK/pair" "$THREE" "$HELPERS" "$A" "$B"
sample877View station-a station "$A" A1
sample877View station-b station "$B" B
```

archive.py 只在需要导出新记录时使用，三个参数为 WORK、MERGED 和另一个全新证据目录。脚本先再次核实 A/B 两棵源树和全部可运行文件，再压缩原始值。verify.py 与 matched.py 的 --emit 仅允许向新目录补写不存在的派生表，已存在且不相同则报错。重采样需保留原相邻目录关系，并另外放入对应的 stationary.patch、travel.mjs 和 edge-*.json。
