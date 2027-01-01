# 877 生态游记与银岭直线路基复建

本目录只包含两份原始源码差异、复建工具和测试证据。保密资产、数据库、私人存档、完整源码和运行文件均不上传。脚本使用 Python 3.12，不能加优化选项。完整复建使用已授权的 Linux x86-64 环境、Git 与 Node 24.24.0，保留硬链接和符号链接权限，在同一文件系统中新建工作目录。仅使用原有输入，无需下载依赖。

## 只读复核

```bash
set -euo pipefail
sha256sum --check --quiet SHA256SUMS
python3 -B verify.py
python3 -B web-check.py | cmp - web.json
```

`verify.py` 交叉检查两个源差异、回退、完整 Web 启动清单、地表和地下 18 个回调、旧档站台 260 个回调、1,221 次求解和落点反例。`web-check.py` 解码压缩文本中的原始浏览器记录，校验引导失败与实走分支。命令不会打开世界或访问存档。

## 已有 877 游记源

给整合线的第一种用法是直接取已验证的 `WindStars-Journal-Straight-20270101` 运行目录并核对 [files.json](files.json)。该目录包括自己的 `Play-High.cmd` 和受保护的新资料目录。用户不需要手动打补丁。

对源码的单独复核如下。WORK 必须是新的私有目录。JOURNAL 是原 877 项生产构建目录，MERGED 是本轮构建目录。脚本只将核定的源码文件写入未存在的输出目录，跳过 node_modules。两次独立生成对应 [rollback.jsonl](rollback.jsonl)。

```bash
python3 -B source.py apply "$JOURNAL/source/coach" "$WORK/merged"
python3 -B source.py reverse "$MERGED/source/coach" "$WORK/reversed"
diff -r --exclude=node_modules "$JOURNAL/source/coach" "$WORK/reversed"
diff -r --exclude=node_modules "$MERGED/source/coach" "$WORK/merged"
```

回退玩家版本时关闭候选，选用原 877 或 876 自己的启动器。两者的资料目录留在原位。源码逆向操作只在新副本内进行。禁止用新 Web 直接覆盖旧入口。

## 干净地形版完整复建

从原地形开发恢复资料 `WindStars-DryBank-Terrain-Offline-20270101.zip` 开始，SHA-256 为 `2be7ef59d08e98e380ddba5b25ad4e45cd8571169f61c16c84e169d89b729a6d`。TERRAIN 为已验证外层解开的目录。P1 内层 ZIP SHA-256 为 `7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b`。已有符合摘要的目录直接复用。原版、生态版与本次合流分别使用三个不同目录。

```bash
set -euo pipefail
umask 077
S="$PWD"
BASE="$WORK/terrain"
P1D=WindStars-DryBank-Integrated-Offline-20270101
(cd "$TERRAIN" && sha256sum --check --quiet SHA256SUMS)
# 仅在没有 BASE 时运行
python3 -B "$TERRAIN/build-land.py" "$TERRAIN/base/$P1D.zip" "$BASE"
for f in source.json build.json files.json launcher.json; do cmp "$BASE/$f" "$TERRAIN/$f"; done
KIT="$BASE/private-input/$P1D/kit"
# 如需对照原 877 并且没有 JOURNAL，使用原 970cda6 的 build.py 新建
python3 -B "$ECO/build.py" "$BASE" "$KIT" "$JOURNAL"
python3 -B "$S/build.py" "$BASE" "$KIT" "$MERGED" "$JOURNAL"
for f in source.json build.json files.json launcher.json; do cmp "$MERGED/$f" "$S/$f"; done
cmp "$MERGED/production/manifest.json" "$S/manifest.json"
python3 -B "$S/wiring.py" "$BASE" "$MERGED" | cmp - "$S/wiring.json"
APP="$MERGED/WindStars-Journal-Straight-20270101"
node "$APP/play.mjs" --verify
```

ECO 对应 [970cda6](https://github.com/rrfdth2-sys/WindStars/tree/970cda691c8b9da40b3083dcbe68bb059f069c36/checks/k-877-eco-journal-20270101) 的检查目录。本轮复用了已有的完整原 877 构建和经过检验的 KIT。若只构建成品，最后一个 JOURNAL 对照参数可省略。仍严格核对补丁、依赖、地形、生态、合流各自的精确源码摘要，记录中的 journalRuntimeCrossChecked 将为 false，源码证据 JSON 因此有一处差异。应继续逐字节校验 build、files、launcher 和 Web 清单。启动器应返回 `OK 101 b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1`。源码目录沿用原依赖符号链接，运行目录自带本地运行文件。

## 原生抽测与比对

`station.mjs` 和 `travel.mjs` 以正式编译模块为输入，只在进程内切换到 CPU 列表和 DOM 观察宿主。均校验 101 个输入。HELPERS 是固定版 [env.mjs](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs) 和 [lists.mjs](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs) 所在目录。需要原 `@napi-rs/canvas 0.1.100`。本次完整性清点沿用 [4208958](https://github.com/rrfdth2-sys/WindStars/tree/4208958aa391b6db0352c521cf81d598f09e17ec/checks/p0-876-terrain-solver-20270101) 的私有观察工作目录 OLD 和检查目录 PRIOR，未重复轨头扫掠或 A/B/A。CASE 为新测试目录，下面的外部路径只允许指向测试资料。若要复核全量差异，CASE/merged 指向 MERGED。

```bash
mkdir -p "$CASE/station" "$CASE/travel"
python3 -B "$S/dom.py" "$APP/web/index.html" "$CASE/dom.json"
export HOME="$CASE" TMPDIR="$CASE" NODE_PATH="$BASE/node_modules" LANG=C.UTF-8
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
for kind in station travel; do
  node --max-old-space-size=3200 --v8-pool-size=1 "$S/$kind.mjs" "$CASE" "$BASE/node_modules/three" "$HELPERS" "$CASE/$kind" "$APP" B "$OLD/route1"
done
node "$S/origin69.mjs" "$OLD"
python3 -B "$S/compare.py" "$CASE" "$OLD" "$JOURNAL" "$PRIOR" "$FOUR"
```

`origin69.mjs` 只复算原异常路径的第一条垂直射线，随后在运行入口用原 canStand、WorldCore.restore、chooseLanding 检查脚点，未将角色放入障碍物。站台路线单独使用旧格式的匿名 v2 合成位置和真实恢复分支。没有写入车辆位置、车门、座位、区域状态、权限或完成标记。计时只保留运行记录，不能据此做新版本性能百分比对照。

FOUR 对应 [b4d8f44](https://github.com/rrfdth2-sys/WindStars/tree/b4d8f4481846e455cf4e84c9729c1af9dcc6a744/checks/k-877-journal-four-20270101)。五项自然小记复开使用当时已退出的匿名 CPU 试验库和日志，精确核对 B2、restart、主库和 WAL 的字节，验证成功才把私有测试副本交给 Node。没有历史试验输入时不调用本项，禁止代入真实档案。测试库和副本都不提交。

```bash
python3 -B "$S/reopen.py" "$OLD_B2_SESSION" "$FOUR_RESTART" "$FOUR" "$BASE" "$MERGED" "$CASE/natural"
```

## 真实高档入口

需要原启动器记录的私有 Chromium、可用内存和独占实绘锁。本轮仅一条实走路线，不用重新测试首次断言失败。工具只使用独立的空白 HOME 和离线的 openWorld 入口，锁忙或容量不足即退出。首个脚本的历史断言可由 [仅测试端的逆差分](recover-first-driver.patch) 检查。真实输入顺序为按 M、选择 L+1 云巅、在地图上围绕银岭放大、触控选点、传送、站稳后召唤客车、停稳后放下与收起踏板。操作依赖正常显示的按钮。

```bash
python3 -B "$S/probe.py" "$FRESH_PRIVATE_HOME" "$PINNED_CHROMIUM" "$APP"
```

云端 Chromium 使用 SwiftShader。浏览器受信事件只证明该入口接受了这些键鼠和触控输入，硬件性能、触屏手感与像素一致性另验。
