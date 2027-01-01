# 复建、复验和撤回

## 仅核归档

在本目录运行。所有核验均须保持 Python 断言开启。只读脱敏记录，不需要浏览器或游戏存档。

```bash
set -euo pipefail
sha256sum --check --quiet SHA256SUMS
python3 -B check.py
python3 -B cpu-check.py | cmp - cpu-checked.json
python3 -B web-check.py | cmp - web-checked.json
```

## 离线复建

使用 Linux x86-64、Python 3.12、Node.js 24.24.0、Git，保留符号链接、硬链接和可执行文件能力，至少预留 1 GiB 可用空间。输入为已经授权的私有地形版开发恢复归档 `WindStars-DryBank-Terrain-Offline-20270101.zip`。外层 SHA-256 为 `2be7ef59d08e98e380ddba5b25ad4e45cd8571169f61c16c84e169d89b729a6d`。使用新目录解压外层，内层 ZIP 不动。无须提交私有归档、下载依赖、替换原目录或访问真实玩家档。

**复建输出和内层开发输入需要位于同一文件系统。** 原构建器直接硬链接复用运行件。一次跨盘复建在写入运行目录时返回 EXDEV，未生成可用入口。保留该失败，换回同一文件系统的另一新目录后复建成功。两份正式参与比对的构建均已独立通过启动器核对，逐字节对照 [121 个运行文件](rebuild.json)，未复用同一文件实体。

从本检查目录开始，TERRAIN 指向已解压外层中含 build-land.py 的目录，WORK 指向一个独立空目录，二者用绝对路径。直接调用原归档中的 build-land.py 得到干净 121 项运行文件。外层的 rebuild.py 最后还会追加说明与交付校验表，追加后的 123 项玩家目录不作为这里的输入。

```bash
set -euo pipefail
umask 077
HERE="$PWD"
BASE="$WORK/terrain"
OUT="$WORK/journal"
P1D="WindStars-DryBank-Integrated-Offline-20270101"
(cd "$TERRAIN" && sha256sum --check --quiet SHA256SUMS)
python3 -B "$TERRAIN/build-land.py" "$TERRAIN/base/$P1D.zip" "$BASE"
for f in source.json build.json files.json launcher.json; do
  cmp "$BASE/$f" "$TERRAIN/$f"
done
KIT="$BASE/private-input/$P1D/kit"
python3 -B "$HERE/build.py" "$BASE" "$KIT" "$OUT"
for f in source.json build.json launcher.json; do
  cmp "$HERE/$f" "$OUT/$f"
done
python3 -B "$HERE/wiring.py" "$BASE" "$OUT" | cmp - "$HERE/wiring.json"
APP="$OUT/WindStars-Journal-20270101"
node "$APP/play.mjs" --verify
```

校验应返回 `OK 101 94f373cf6d12dc75ce3d63a56b2d94620ac70d517abde264e088aee502eb632b`。玩家运行文件在 APP，独立源码在 OUT/source/coach，编译用的 node_modules 链接至 BASE 中的固定依赖。不要移走开发基线再调用源码工具。保留的启动命令为 Play-High.cmd。新资料目录为 `R8-63-127K-Eco-Journal-20270101`。原入口和旧资料目录不变。此提交未附玩家包，也没有修改外层恢复归档。

**两份已完成输出的比对**　若有两套按上方步骤从不同基线目录生成的结果，BASE2 和 OUT2 分别指向第二套，使用下面的命令。无需故意制造跨盘失败。

```bash
python3 -B "$HERE/rebuild.py" "$BASE" "$OUT" "$BASE2" "$OUT2" | cmp - "$HERE/rebuild.json"
```

## 按需重放

**实际操作**　用空白档在草原出生，打开地图，选择 L+1 云巅、星落山峰。再次打开地图，点步行导航，选择“沿金环看偃松”。面向西南走约 5 米，站在平台内等松梢和两簇花进入视野。提示答题时打开步行导航，选“冰蓝星花”。沿原路退回圆心站稳，看到“已收录 · 风写在松梢”再退出。完整关闭后从同一测试入口重开，检查步行导航的已收录标题，点“重访风栖坡”。再次完成应提示“再访 · 风写在松梢”。不要用注入状态、预填旧档、修改键名或导入位置代替。

**CPU**　准备 HELPERS 目录，放入之前固定的 [env.mjs](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)、[lists.mjs](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs)、[host.py](https://github.com/rrfdth2-sys/WindStars/blob/9b69387468623d40dca0309fcd86be6299e8d4db/checks/p0-876-drybank-board-mounts-20270101/host.py)。脚本校验输入后调整宿主的资源路径并让 Node 负责持久化。只允许在这套命令新建的实验目录中使用下面两个临时数据库。禁止指定用户档、复制已有 Profile 或导出数据库。

```bash
RUN="$WORK/native-new"
python3 -B "$HERE/journey.py" "$HELPERS" "$BASE" "$OUT" "$RUN" A1 A2 B1 B2 B3
node --experimental-webstorage --localstorage-file="$RUN/journal.sqlite" \
  "$HERE/protocol.mjs" "$BASE/source/coach" "$OUT/source/coach" "$BASE/node_modules" "$RUN"
python3 -B "$HERE/rollback-check.py" "$BASE" "$OUT" "$RUN"
```

新重放使用修正后的宿主，A1 不会故意再触发历史的两个错误。原证据按原样保留。需要检查原测试脚本时，可用 GNU patch 单独从本目录的 native.mjs 生成两个不同的只读对照文件。二者仅为测试脚本，不得应用到产品。

```bash
patch --quiet --output="$WORK/first.mjs" "$HERE/native.mjs" "$HERE/before-A1.patch"
patch --quiet --output="$WORK/offset.mjs" "$HERE/native.mjs" "$HERE/before-offset.patch"
sha256sum "$WORK/first.mjs" "$WORK/offset.mjs"
```

两个脚本应分别与 A1.jsonl 和 offset-check.jsonl 首行中的 pin.driver 一致。实际重放按所在机器产生新时钟和存储摘要。历史证据的逐项回读以 check.py 为准。

**浏览器**　仅使用 launcher.json 指纹对应的 Linux Chromium，给出绝对路径。测试脚本核验启动器、游戏清单和控件，创建单独的空白测试 HOME。只申请一次非阻塞实绘锁。若资源不足会保存中止原因。首次和冷启动必须使用同一隔离目录，期间等待旧浏览器完全关闭。每次新的独立试验使用尚不存在的空目录，不用预填或复制档案。

```bash
python3 -B "$HERE/probe.py" "$WORK/new-web-home" "$PINNED_CHROMIUM" "$APP"
```

按运行时实际操作与日志判断。原实测只走到第二次进入指引，不把 CPU 的重访完成算入浏览器。新机器的绝对步数和时长会变动。保留本次独立归档，勿覆盖。

## 撤回

原版和候选各有独立入口与资料目录，关掉候选后从原版启动即可。用户如需跨目录迁移，应先主动导出，手选文件检查后确认。仅在单独的候选源码工作副本内使用下列命令，避免改动已验证的树。构建脚本已在应用、撤回、再应用时比对完整树和锁文件，重复叠加会被拒绝。

```bash
cd "$WORK_COPY/coach"
git apply --no-index --reverse --check "$HERE/journal.patch"
git apply --no-index --reverse "$HERE/journal.patch"
```

回退后预期为 876 项、源码树 `e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947`。原版读取到候选生成的兼容 v2 测试记录时会保留小记 ID，但仍按本局显示自己的临时提示。切回候选后才会重新显示持久状态。
