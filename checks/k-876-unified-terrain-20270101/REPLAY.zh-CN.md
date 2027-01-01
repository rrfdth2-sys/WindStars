# 统一地形候选的复验与回退

## 只读核对

在本目录执行以下命令。使用 Python 3.12，不能关闭断言。离线核验无需启动浏览器、游戏或访问任何个人档案。

```bash
set -eu
set -o pipefail
sha256sum --check SHA256SUMS
python3 -B audit-cpu.py | cmp - cpu-summary.json
python3 -B audit-web.py | cmp - web-summary.json
```

可额外传入 [74b4b8c 的原始记录目录](https://github.com/rrfdth2-sys/WindStars/tree/74b4b8ce44bf0ab7e52bffed52ca677fe6087325/checks/p0-876-drybank-land-20270101)，逐项核对 A1、B2、A3 的历史帧、动作及运行清单。历史数据保留原有计时，不重复执行。

```bash
python3 -B audit-cpu.py --archive "$P0_REF" | cmp - cpu-summary.json
```

## 复建玩家目录

Linux x86-64、Git、Node.js 24.24.0、Python 3.12。输入只需已授权的上一版完整开发恢复归档。原 SHA-256 为 `7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b`。采用既有离线依赖、原编译器和观察器。无需新的依赖安装。输出目录需不存在，保留至少 730 MiB 可用空间。本检查目录和所有输入都留在输出目录外。

```bash
set -eu
umask 077
CHECKS="$PWD"
OUT="$PARENT/new-unified-land"
python3 -B "$CHECKS/build-land.py" "$SEALED_P1_DEV_ZIP" "$OUT"
cmp "$CHECKS/build.json" "$OUT/build.json"
cmp "$CHECKS/source.json" "$OUT/source.json"
cmp "$CHECKS/launcher.json" "$OUT/launcher.json"
APP="$OUT/WindStars-DryBank-Complete-Terrain-20270101"
node "$APP/play.mjs" --verify
```

最终校验行应为 `OK 101 0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56`。目标玩家目录为 APP，包含高档启动器、独立本地存档端口、web 和 runtime。不要使用 production/runner 里的历史参考入口替代这个集成启动器。源码交接目录为 `$OUT/source/coach`，依赖在 `$OUT/node_modules`。新的开发工作应使用独立工作区，禁止改写已核构建目录。

也可使用原归档的独立已解压目录作第一个输入。程序会核验原归档成员和清单，拒绝错误基线和重复应用。两个新目录间可比较 `source.json`、`build.json`、`launcher.json`、`files.json`、`production/manifest.json` 与 `production/observed.json`。独立复核全部文件时运行如下命令，P1_REBUILD 指向前一份统一候选的完整复建输出。

```bash
python3 -B compare.py "$FROM_DIRECTORY" "$FROM_ZIP" "$P1_REBUILD" "$SEALED_P1_DEV_ZIP" "$OLD_PLAYER_ZIP" "$OLD_DEV_ZIP" | cmp - rebuild.json
```

## 观察器与入口

- CPU 复验沿用已归档的 Three r180 列表和模拟 DOM。在一个新辅助目录 HELPERS 中，放入 [env.mjs](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)、[lists.mjs](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs)、[host.py](https://github.com/rrfdth2-sys/WindStars/blob/9b69387468623d40dca0309fcd86be6299e8d4db/checks/p0-876-drybank-board-mounts-20270101/host.py)，以及上面 P0_REF 中的 boot.mjs、physical.mjs、guard.mjs、guard.json。cpu.py 从实际候选解析原始 HTML，并单独对比只替换三项资源名后得到的参考摘要。原测试宿主的旧样式名和文件根地址换成当前准确值。三维输出用原 CPU 列表。测量过程中使用编译模块名适配后的被动计数、地块摘要与注册回调，不替换高度函数、材料、输入、碰撞和游戏逻辑。
- CPU 调用正常菜单处理函数，按原宿主的固定回调方式推进。代码中还有从新编译模块截出的查表函数边界反例，仅在独立试验中更换高度供值器。反例没有进入玩家包或游戏场景。
- Chromium 复验使用新独立测试 HOME，非阻塞获取共享实绘锁一次。等待上限 365 秒，禁止抢占。使用固定的云端 Chromium，校验身份见 launcher.json。实绘采用原应用和真实浏览器输入，通过被动 DOM 事件、逐帧只读快照和原启动器校验观察。不能用 CPU 的第 19 步推断浏览器传送后也从未离地。
- 以下为独立运行入口。真实新机步号和耗时可变，归档核对以现有实录为准。不要将新运行写到已归档目录。

```bash
python3 -B cpu.py "$HELPERS" "$APP" "$OUT/node_modules" "$NEW_CPU_DIR"
python3 -B run.py "$NEW_CLOUD_HOME" "$PINNED_CHROMIUM" "$APP"
```

## 回退

已收到的原 ZIP 和资料目录无需更改。关闭候选后从原目录打开原启动器即可回到原版本。此次构建有单独的资料目录 `R8-63-127K-DryBank-Integrated-Terrain-20270101`。不会扫描或复制旧浏览器档案。

改动顺序为 `terrain.patch` 和 `land-pin.patch`。仅在独立候选源码的工作副本内使用逆补丁。确认没有其他开发修改，再按以下命令整组撤回。

```bash
cd "$WORK_COPY/coach"
git apply --no-index --whitespace=error --check "$CHECKS/rollback.patch"
git apply --no-index --whitespace=error "$CHECKS/rollback.patch"
```

程序在两次正式生成目录前均实际验证了逆补丁回到整树 `0d63fb280655f4cac9121263348ceba125bb8c8e6b4596a9f05242f5ed1a525a`，然后重放到本候选。撤回源码不会更改已编译文件。若需要旧版运行文件，请使用上一版恢复归档内的 rebuild.py 在新目录复建。
