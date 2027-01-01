# 877 分区树的最小差量和复核入口

## 用已有 877 私有恢复目录重建

代码来自 `0382fda55d12c7e6553f3df0f9ffe63b71154849` 的 [原四文件差量](../p0-877-before-step-20270101/ranges.patch)。这一版已编译并以原启动器跑过。无需把本轮的观察脚本加入游戏。已有 A 的私有恢复副本只需该 10,515 字节差量和原构建脚本。需要独立还原时再取 source.py。三个文件合计 22,142 字节，均在本分支上级提交中。

|对象|SHA-256|
|---|---|
|原交付 A 源|c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d|
|A Web|b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1|
|启用的 B 源|ed429ed1d4d3ec12eb9896d5f56f14bcc5b60346271aa9c1ad0ec1796dc0ed17|
|B Web|880088d872e0b84eaca61d9682032104ba754f6eb8a38f79bc5bb093108b0651|
|B 运行 121 项清单文件|e822e7b52e0612252adfda2da454606f9318378017b06f18fe8b3ae159bb88f1|
|B 入口主模块|84e27adf1dbc33325b18f0eb3f16e60a938eebee63d655b1bd714b124e54dec0|
|原依赖锁|42709e94cc046b50e3cc48bd459e8b8b19d0668e77df05e8fe71bee9c64de30f|

请使用[上级重建说明](../p0-877-before-step-20270101/REPLAY.zh-CN.md)与[原 877 合流输入](../p0-877-journal-straight-20270101/REPLAY.zh-CN.md)中的绝对路径。MERGED 为 A 的私有恢复输出，含 source、原运行文件夹、files.json、launcher.json 和 build.json。BASE 含原 public 及 3,234 项锁定依赖，KIT 为原离线 kit。Linux x86-64，Node 24.24.0，TypeScript 5.9.3，Vite 6.4.6，Three 0.180.0，Rapier 0.17.3。以下命令从当前报告目录执行。WORK 为另一个私有空目录。仅重建至独立目录，不发包。

~~~bash
set -euo pipefail
umask 077
D="$PWD"
S="$(cd ../p0-877-before-step-20270101 && pwd)"
J="$(cd ../p0-877-journal-straight-20270101 && pwd)"
(
  cd "$S"
  sha256sum --check <<'END'
3b915a209e98c5bc1490ec3d2e900cd811226afcd3e5865b5eabca60a054090c  ranges.patch
a62deeceb20e1ea2eee29f413f336cff4a32b3d2d75650e3d020f34f3be945a9  build.py
5efbfc3695ee1975b51b28b8e50dd9042b0c291c3c29b561903b64f4d1081d63  source.py
END
)
A="$MERGED/WindStars-Journal-Straight-20270101"
T="$WORK/trial"
B="$T/WindStars-Before-Step-20270101"
python3 -B "$S/build.py" "$BASE" "$KIT" "$T" "$MERGED"
for key in files source build launcher; do cmp "$T/$key.json" "$S/$key.json"; done
cmp "$T/production/manifest.json" "$S/manifest.json"
node "$A/play.mjs" --verify
node "$B/play.mjs" --verify
~~~

build.py 对原副本先校验、正套、反套、核对原摘要，再正套一次并校验 104 项源码锁后编译。原有受保护区域路径默认使用新树。不得再在 B 上叠加同一个补丁。原 A 始终可直接启用。若只需在新目录应用或回退源码，可以独立运行下列命令。

~~~bash
python3 -B "$S/source.py" apply "$MERGED/source/coach" "$WORK/applied" > "$WORK/apply.json"
python3 -B "$S/source.py" reverse "$WORK/applied" "$WORK/rolled" > "$WORK/reverse.json"
cmp "$WORK/apply.json" "$S/apply.json"
cmp "$WORK/reverse.json" "$S/reverse.json"
diff -rq --exclude=node_modules "$WORK/rolled" "$MERGED/source/coach"
~~~

源码摘要按 877 个相对路径排序，依次写入 UTF-8 路径、零字节、内容、零字节，排除顶层 node_modules。只有 sealed-cells.ts、p0-owner53.ts、p0-playable-guarded.ts 与 m04-69.mjs 的登记锁变化。[integration.json](integration.json)保存变更前后摘要和回退回执。运行树、上一轮已独立正反套用的输出均在本轮再次核对，未覆盖任何目录。B 的测试资料名为 R8-63-127K-Before-Step-20270101，A 的为 R8-63-127K-Journal-Straight-20270101。

## 直接复算存档证据

在同一分支保留本目录和 `../p0-877-before-step-20270101`、`../p0-877-journal-straight-20270101` 两个证据目录。Python 3.11 以上默认断言，仅读取提交的脱敏日志，无需浏览器、游戏或个人存档。

~~~bash
set -euo pipefail
sha256sum --quiet --check SHA256SUMS
python3 -B verify.py
(cd ../p0-877-before-step-20270101 && python3 -B verify.py)
~~~

- [compressed.json](compressed.json)给出两份原生 JSON 和一份浏览器逐事件 JSONL 的解压字节数和哈希。对应文件为 gzip 后 Base64。A.trace.log 与 B.trace.log 保留 Three 多实例和 Rapier 旧初始化接口两项宿主警告。主机原生窗口的启动、设置与 W 通过原回调，但使用模拟 DOM。cold.mjs 内存插桩只用于本轮原生计量。两边均有主线程计时，B 多一个 gather 进入计数，2,985 次只记首次使用的时刻。真实浏览器不装此计数器。
- [timeline.csv](timeline.csv)以原生宿主导入前为零点，loading 表示加载元素仍在，ready 来自页面标记。[first-comparison.csv](first-comparison.csv)的 startup 截至宿主实际等到 ready，稍晚于标记本身。tree 的空白包括原版无树和此前路线未测单项。未跨进程相减不同钟源。浏览器中的 readyBound 来自启动器的主机观测时钟与页面 timeOrigin，精度受轮询和跨进程时钟影响。页面输入和位移均使用同一页面 performance.now，无法直接得到屏幕呈现延迟。长任务和动画帧记录有重叠，不能相加。
- [native.csv](native.csv)以单步或单回调为样本，P50 为中位数，P95 为排序后第 ⌈0.95n⌉ 项，小于 20 个样本时等于最大值。birth 含前六步，post 是后 48 步，press 与 release 各 24 步，idleEnd 是最后两个回调。pres 为求解前检查，solves 只在临时屏蔽之后到恢复之前计核心 solve，二者都在 steps 内。完整 callbacks 包含固定步、表现与列表。CPU 来自 process.threadCpuUsage，短区间受时钟粒度影响。segments.csv 的 steps 还包括模拟循环和观测开销，区别于逐步相加。callbacks.csv 的 GC 只按 performance.now 下区间并集与各步取墙钟交集。没有将这些区间另加为 CPU。
- [station-history.csv](station-history.csv)只复算此前站台日志的 calls，按求解步号落在左开右闭区间归类，事件分界来自原 84、780、1053 步。不同采样时间、初值和仪器的结果不混算。复核脚本首次草稿误把历史 110 步检查点同新 54 步末点比较而中止。已改为用历史三条相同路线互比，另核对八条原生样本的相同出生六步，未改数据或重采。
- [此前首次严格距离断言](../p0-877-before-step-20270101/boundaries.json)仍原样存在。7 个浮点差实际略大于 1，按原游戏距离条件复核 1,581 面均正确。[复核原始结果](../p0-877-before-step-20270101/faces.json)和 5,191 次原查询、冷区、迟到障碍、回收、代次变化、旧档乘降验证由上级验证器覆盖。本次只复用该证据。

## 重采入口说明

本轮仅采了一对 B/A 和一场 WebGL。以下供授权开发环境另行复现，禁止覆盖原证据。HELPERS 为校验过的 env.mjs、lists.mjs 所在目录，CHROMIUM 为与 launcher.json 中摘要相同的原浏览器，NATIVE 为私有空目录，WEBQA 为尚未创建的独立临时路径。

~~~bash
export HOME="$NATIVE" TMPDIR="$NATIVE" NODE_PATH="$BASE/node_modules" LANG=C.UTF-8
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
python3 -B "$J/dom.py" "$A/web/index.html" "$NATIVE/dom.json"
cd "$NATIVE"
function sampleCold877() {
  local phase="$1" app="$2" mode="$3"
  mkdir "$NATIVE/$phase"
  timeout 212s node --max-old-space-size=3200 --v8-pool-size=1 "$D/cold.mjs" "$NATIVE" "$BASE/node_modules/three" "$HELPERS" "$NATIVE/$phase" "$app" "$mode" "" > "$NATIVE/$phase/trace.log" 2>&1
}
sampleCold877 B "$B" B
sampleCold877 A "$A" A1
python3 -B "$D/probe.py" "$WEBQA" "$CHROMIUM" "$B"
~~~

浏览器脚本一次非阻塞取锁，若锁忙或资源不足立即返回，不轮询。空白目录与临时 HOME 由脚本独立建立。没有真实用户档读取、状态注入、重新加载、强制关闭其他应用或 Android 构建。[archive.py](archive.py)供复核原私有证据用，参数依次是原生根、浏览器临时目录、MERGED、含 trial/applied/rolled 的上级目录、BASE/public、独立归档输出目录。它只读取测试日志和指定构建清单，写出脱敏证据。重新采样的计时不可替换归档。
