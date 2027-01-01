# 复核、复建与还原

## 用本目录独立复算

以下命令只读脱敏记录，不依赖私有地图或可执行程序。用 Python 3.11 以上，启用默认断言。

~~~bash
set -euo pipefail
sha256sum --quiet --check SHA256SUMS
python3 -B verify.py
~~~

[compressed.json](compressed.json) 列出 16 份原始 JSON 的分片、解压字节数和 SHA-256。验证器在内存中拼接 Base64、解压 gzip 并核对摘要，逐步检查角色位置、菜单、联锁、分区状态及三维提交合计，然后重新生成统计内容与已提交文件比对。[boundaries.json](boundaries.json) 中保留了最初的失败。验证器只有在原失败恰为该一项且 [faces.json](faces.json) 的原判据、严格距离和精确接触距离逐项成立时才接受。原运行记录未经覆写。

- A1、B、A2 的 steps 和 pres 分别表示固定步及求解前检查，字段按阶段、墙钟 ms、线程 CPU ms、performance.now 起点 ms 排列。solves 是求解号、阶段、临时屏蔽数、核心求解墙钟 ms、线程 CPU ms。callbacks 为阶段、墙钟 ms、线程 CPU ms。pre 与核心求解都在同一普通步内，各有独立切点。原包在菜单操作中另调用两次求解，编号 49 和 98，只计入 menu。只记录普通步的 gps 是原游戏位置向量。所有启动样本以新进程进入，系统文件缓存可能保留。
- frames 的实际注册数为 colliders，封闭池活动数为 active，临时屏蔽用 masked。between、solver 是旧宿主按注册、封闭池和另外五件状态给出的推算，未拿它们代替实际求解时间或原始登记数。passes 每行分别为本通道调用数、三角面数和 valley-floor 次数。旧计时器的 CPUOnly 只建立提交列表，不能得到真实 GPU、光栅或设备流畅度。
- broad-pre 为原版互斥计时，detail-pre 是原版内层计数，after-pre 为另一个候选进程的同位置计时。对应 durations 含其余主循环和操作。measure 每行 n 为求解号，ordinary 区分普通步与菜单，start、wall、cpu 单位为微秒，spans 每项是进入次数、独占墙钟微秒和独占线程 CPU 微秒。每行时间之和等于前置总时长。外层 dock、init、scan、roster、vehicles、coverage、validate、lookup、selected、protect、retire、flush、outside 依次对应机构校验、初始化、刚体检查、成员核验、车井读取、覆盖判断、计划合法性、查询、选择激活、退出保护、回收、提交及计划尾部。GC 由 Node PerformanceObserver 记录，按单调时钟区间算交集，不计为额外 CPU。Linux 当前线程 CPU 时间较粗，短分项同时报告墙钟。
- detail 的 groups 各行顺序见 [members.csv](members.csv)，后七列原始单位为微秒，导出转换为 ms。已走原 dockSweep 的对象仍用当步速度并执行区域预测，计入 reuse，不再次拆开。非零速度和位置相同统计只针对完整路径。actors 按类型记录计划时出现次数与上次观察到完全相同的次数。detail 的 totals 依次为生成字符串总数、网格键读取、候选成员测试、井台部件检查、新 16 m 范围进入数。after 的 totals 前三项相同，后两项为树请求数和返回候选叶数量。候选保留实参、复制计划会增加开销，主对照未带这些观测。
- 反序 birth-B1、birth-A、birth-B2 只执行首个正常回调。segments 顺序为名称、墙钟 ms、线程 CPU ms。steps 从原模拟开始到结束，presentation 到生态调用前，eco 与 cover 分别围绕原生态和地被，hud 含地被后至渲染提交前的全部工作，mirror、list、post 对应镜面、主列表和后处理。tree 是首次求解前编译静态树的单次耗时，发生在首次回调外。启动到就绪含载入和首回调。
- 站台原版直接取 [cffa011 的原始样本](../p0-877-stable-view-20270101/compressed.json)，校验原始 SHA-256。两个 station 的 calls 和 duration 依次为 CPU、墙钟，单位微秒。steps 顺序为累计步号、角色 xyz、胶囊、接地、铁路忙、车态、坐姿、速度、制动、门、踏板、车厢地板、封闭池活跃、累计查询及完整索引数。输入摘要覆盖摇杆，按钮另记于 events。station-write 候选取步号、临时屏蔽、恢复、扫描及访问，历史原版取第 1、2、6 列与前三项对齐。站台对照跨轮，不能据此单独归因收益。真实设备触控未测。

## 独立源树

|对象|SHA-256|
|---|---|
|原交付源|c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d|
|原交付 Web|b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1|
|原交付 121 项清单|c44f41c1b98a1c3ae019919be8336abe636a9e44d018be94526f7360d043c3be|
|启用静态树的源|ed429ed1d4d3ec12eb9896d5f56f14bcc5b60346271aa9c1ad0ec1796dc0ed17|
|候选 Web|880088d872e0b84eaca61d9682032104ba754f6eb8a38f79bc5bb093108b0651|
|候选 121 项清单|e822e7b52e0612252adfda2da454606f9318378017b06f18fe8b3ae159bb88f1|
|ranges.patch|3b915a209e98c5bc1490ec3d2e900cd811226afcd3e5865b5eabca60a054090c|

私有依赖沿用[原 877 合流说明](../p0-877-journal-straight-20270101/REPLAY.zh-CN.md)。按原说明设置 BASE、KIT、MERGED、HELPERS，另设 WORK 为未用过的私有空目录。各变量为绝对路径。试验实际使用 Linux x86-64，Node 24.24.0，TypeScript 5.9.3，Vite 6.4.6，Three 0.180.0，Rapier 0.17.3。原依赖只读复用，源恢复无需安装依赖。在本目录执行。

~~~bash
set -euo pipefail
umask 077
S="$PWD"
PREV="$(cd ../p0-877-journal-straight-20270101 && pwd)"
T="$WORK/trial"
A="$MERGED/WindStars-Journal-Straight-20270101"
B="$T/WindStars-Before-Step-20270101"
python3 -B "$S/build.py" "$BASE" "$KIT" "$T" "$MERGED"
for key in files source build launcher; do cmp "$T/$key.json" "$S/$key.json"; done
cmp "$T/production/manifest.json" "$S/manifest.json"
node "$A/play.mjs" --verify
node "$B/play.mjs" --verify
python3 -B "$S/source.py" apply "$MERGED/source/coach" "$WORK/applied" > "$WORK/apply.json"
python3 -B "$S/source.py" reverse "$WORK/applied" "$WORK/rolled" > "$WORK/reverse.json"
diff -rq --exclude=node_modules "$WORK/applied" "$T/source/coach"
diff -rq --exclude=node_modules "$WORK/rolled" "$MERGED/source/coach"
cmp "$WORK/apply.json" "$S/apply.json"
cmp "$WORK/reverse.json" "$S/reverse.json"
~~~

源摘要按相对路径排序，依次送入路径、零字节、内容、零字节，略过最上层的 node_modules。正反向均拒绝错树和重复套用。只有 sealed-cells.ts、p0-owner53.ts、p0-playable-guarded.ts 与 m04-69.mjs 内的源锁发生变化。873 文件保持原字节。构建核对 3,234 项已有依赖，104 项候选锁、57 项原开关、30 个存储用例、6 个拒绝用例、29 个可达模块、70 份资产。101 项 Web 中 82 项原样，17 项仅修改编译引用名，两个模块的逻辑差异见 [web-diff.json](web-diff.json)。

B 内部只在原来已启用的受保护区域走新树，无额外选项。原版完整目录 A 一直保留。选择 A 或对 B 源执行上面的 reverse 到新目录即可还原。本轮没有替换用户入口或复制用户数据。B 的测试资料目录名为 R8-63-127K-Before-Step-20270101。未打包或签发。

## 复现实验时的命令

原始证据可由开头的只读命令直接复核。以下供授权开发环境需要重采样时使用。时序随主机变化，不能用新时间覆盖这份原始样本。

~~~bash
export HOME="$WORK" TMPDIR="$WORK" NODE_PATH="$BASE/node_modules" LANG=C.UTF-8
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
THREE="$BASE/node_modules/three"
python3 -B "$PREV/dom.py" "$A/web/index.html" "$WORK/dom.json"
cd "$WORK"
function runBeforeStep877() {
  local tag="$1" script="$2" app="$3" mode="$4" option="${5:-}"
  mkdir "$WORK/$tag"
  timeout 212s node --max-old-space-size=3200 --v8-pool-size=1 "$script" "$WORK" "$THREE" "$HELPERS" "$WORK/$tag" "$app" "$mode" "$option"
}
runBeforeStep877 broad "$S/before.mjs" "$A" A1 broad
runBeforeStep877 detail "$S/before.mjs" "$A" A1 detail
runBeforeStep877 A1 "$S/route.mjs" "$A" A1
runBeforeStep877 B "$S/route.mjs" "$B" B
runBeforeStep877 A2 "$S/route.mjs" "$A" A2
runBeforeStep877 station-b "$S/station.mjs" "$B" B
# 历史边界探针原样保留。它会先保存完整回执，然后因严格一米断言退出 1。
if runBeforeStep877 after "$S/after.mjs" "$B" B profile; then
  echo "历史断言行为变动，检查新回执"
  exit 2
else
  rc=$?
  test "$rc" = 1
  cmp "$WORK/after/boundaries.json" "$S/boundaries.json"
fi
python3 -B "$S/birth.py" "$WORK/birth.mjs"
runBeforeStep877 birth-B1 "$WORK/birth.mjs" "$B" B
runBeforeStep877 birth-A "$WORK/birth.mjs" "$A" A1
runBeforeStep877 birth-B2 "$WORK/birth.mjs" "$B" B "$S/faces.mjs"
cmp "$WORK/birth-B2/faces.json" "$S/faces.json"
~~~

原生宿主以原 index.html 提取 DOM，使用内存空存储和真实键鼠、菜单、指针处理函数。模块加载前核实全量入口清单，观察只在进程内。站台使用合成档，最后检查其字符未变。离线覆盖反例直接给规划器输入几何，临时障碍仅在计时结束后创建。场景列表观测带有 Three 多实例和 Rapier 旧初始化接口警告，三次主对照使用同一环境。

若需复查归档工具，PRIOR 是原 cffa011 站台原始日志所在的父目录，含 station-a。ARCHIVE 是另一空目录。以下核对原始文件的摘要和两套应用清单，不要求重采样时间一致。对新样本使用不同的归档目录。

~~~bash
python3 -B "$S/archive.py" "$WORK" "$MERGED" "$ARCHIVE" "$PRIOR"
~~~
