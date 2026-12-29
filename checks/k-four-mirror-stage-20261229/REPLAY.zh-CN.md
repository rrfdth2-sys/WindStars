# 从私有原件复核 Four Mirror K

所有路径使用绝对路径。只在同盘、独立、未存在的新目录中构建。不要在旧版本、原角色资料或共享硬链接上原地改写。私有原输入、依赖和原始存档不在本目录。

1. 按[三项说明](../m04-four-triad-20261229/README.zh-CN.md)在 `TRIAD` 中恢复 39f0a0d 确认的三项组合，不执行 optional。沿用其 FOUR、ENTRY、PUBLIC70、INPUTS 与已固定版本的依赖。`TRIAD_CODE` 指向相邻的 m04-four-triad-20261229，`HERE` 是本目录。
2. `BUILDER` 用 [c7b386a 的 build.py](https://github.com/rrfdth2-sys/WindStars/blob/c7b386acea8e575317f8e82916c95c68be924cfd/checks/p0-128-four-20261229/build.py)，`REF` 中含原 observe.mjs 和 walk.css。脚本先验摘要，所有断言须开启。Node 24.24.0。运行脚本需 Python 3.10+、Git 和同盘硬链接支持。
3. `WORK` 是新的私有目录，不得置于任一输入目录或 Git 检出目录内。`CHROMIUM` 为跟原触屏验证相同的云端软件图形浏览器。所有阶段都使用同一组原始文件。测试产物含临时浏览器目录和两份独立合成档，只能留在本地。

```sh
set -eu
umask 077
mkdir "$WORK"
python3 -B "$HERE/stage.py" "$FOUR" "$ENTRY" "$PUBLIC70" "$INPUTS" "$REF" "$BUILDER" "$TRIAD" "$TRIAD_CODE" "$WORK/stage"
cmp "$HERE/stage.json" "$WORK/stage/stage.json"
python3 -B "$HERE/orders.py" "$FOUR" "$WORK/orders.json" "$TRIAD_CODE"
cmp "$HERE/orders.json" "$WORK/orders.json"
mkdir "$WORK/components"
ln -s "$WORK/stage/source/coach" "$WORK/components/coach"
ln -s "$WORK/stage/build/runner" "$WORK/components/runner"
node "$TRIAD_CODE/components.cjs" "$WORK/components"
cmp "$HERE/components.json" "$WORK/components/components.json"
cd "$WORK/stage/source/coach"
node "$HERE/prepare.mjs" "$WORK"
cmp "$HERE/inputs.json" "$WORK/inputs.json"
cd "$WORK/stage/build/runner"
node play.mjs --verify
flock -n -E 73 /tmp/windstars-render-serial.lock nice -n 12 ionice -c 3 taskset -c 0-6 bash -ec 'node --v8-pool-size=1 "$1" "$2" "$3" station; node --v8-pool-size=1 "$1" "$2" "$3" lake' -- "$HERE/probe.mjs" "$CHROMIUM" "$WORK"
```

返回 73 表示忙，立即停止，不能假定网页通过。启动器调用的是随包 `openWorld({high:true,test})`，测试参数只指定全新资料目录、浏览器、横屏视口和软件渲染参数。外部驱动在浏览器创建时开启触屏与中文，附加被动事件和只读观察，保持网络离线设置。初次画质设置由原启动器自己的菜单逻辑完成，后续交互用受信触摸。每个分段只用一次文件选择器和一次“恢复并重启”，两个初始合成档互相独立。`inputs.json` 只含合成落脚点推导资料和校验值。没有向游戏写入车辆、镜头、时钟、进度或物理状态。

## 撤回

在**可写的独立副本**的 coach 内，将 K 与单行摘要作为同一组撤销。中间状态不要用于启动。

```sh
git apply --no-index -R --check "$HERE/crest.patch" "$HERE/crest-pin.patch"
git apply --no-index -R "$HERE/crest.patch" "$HERE/crest-pin.patch"
```

此时必须恢复三项源树 `e2ba5f07…`。再按上游逆序 H、C、B、A 可回到最初 Four D。保留 K 只撤交通样式时，先还原 H 再还原 C。原样式摘要和 game 摘要是两条不同的路径。完整回退的最短做法是退出本版，重新使用未动过的原入口和它自己的资料目录。

## 核对站台原始数据

```sh
cd "$HERE"
sha256sum -c SHA256SUMS
python3 -B verify.py --station
```

`station.json.gz` 是原始观测 JSON 的无损压缩，含可信指针事件、脱敏存档摘要、位置、操作区矩形和只读显示采样。截图只留本地，证据中仅有它们的 SHA-256。原启动器首次设置高画质时合成的点击保留 `trusted=false`，不算入触控计数。原页面内菜单导入会重启，文件选择器由浏览器自动化提交使用原 SaveBook 生成的新档。未调用游戏保存或恢复内部接口。网络离线设置只在浏览器会话层应用，不能证明系统断网。

## 复核两段证据和打包

```sh
cd "$HERE"
sha256sum -c SHA256SUMS
python3 -B verify.py
```

复核器直接读取仓库中两份压缩记录。两者都是文件级无损压缩。读入前无需重放长路线，也不需要用户存档。若在另一环境重跑，触摸时点、采样次数、行走修正和摘要可能不同。只应在独立证据目录内生成新的汇总，原始记录和旧摘要不可覆盖。

只给**本次已验证的相同构建**重新生成私人预览时，在完成上述编译和两段证据核验、同意沿用原测试范围后，可在私有材料所在工作区调用下列脚本。

```sh
python3 -B "$HERE/package.py" "$ENTRY" "$WORK/stage/build" "$WORK/package"
```

打包器复核 gate、最终启动器和运行组件，检查 127 项回解字节、126 项内部清单和回解后的启动器。仅使用 ENTRY 中的原文档、历史路线图及本次 runner 组合。压缩容器的逐字节摘要依赖 Python 和 zlib 实现版本。回退只须退出本版后打开原版，两个启动器使用不同的 Profile。请勿将任何 runner、游戏档、浏览器 Profile、截图或 ZIP 提交到仓库。
