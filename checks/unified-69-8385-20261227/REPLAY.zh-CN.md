# 授权输入和运行方法

仅在已有授权输入的 Linux 隔离环境复现。缺源、原始求解记录缺失、编译锁不符或输出目录已存在时停止。用 [stage.json](stage.json) 中列出的 Node 24.24.0、TypeScript 5.9.3、Vite 6.4.6、Three 0.180.0、Rapier 0.17.3 及同版依赖。Python 3.10 以上，启用断言。下列命令从本核验目录执行，所有环境变量均为绝对路径。

## 目录关系

- `SRC` 是原 849 项解包根目录，含 `coach`、`inputs`、源码及资源清单。`PKG` 是原综合 D 交付解包根目录，`ZIP` 是其原档案。
- `BASE` 指向已完成的 [R8-94 验收](../unified-69-native-20261227/README.zh-CN.md)。`$BASE/audit` 为该提交的核验脚本与摘要，`$BASE/refs` 为原参考输入，`$BASE/private` 中保留 `combined`、`ride-support`、`station`、`station-support`。若按上游命令准备，`$BASE/private` 对应其 `$NEW`，`$BASE/refs` 对应其 `$R`。应核对上游回执中全部原输入及分段摘要。
- `F` 是原站外输入 `old/path2`，含锁定的 `seed.json` 与 `input.json`。Web 复用同一目录结构。旧键均为测试合成值，禁止使用玩家浏览器配置。
- `REF` 取 [upstream.json](upstream.json) 前四项，各自按所列提交和哈希核对，保留 `checks/p0-local-20261224/` 以下相对路径。其余条目记录浏览器生成器和 R8-94 核验脚本。其中 `web.mjs` 与上游生成器要求的哈希核对，实跑沿用已生成的 `station.mjs`。
- `P` 与 `TMPTEST` 为两个不存在的新目录。后者和 `PKG` 在同一文件系统，便于只读复用 70 项固定资源及 17 个启动运行文件。勿在此测试目录内更新原资源。源副本引用原已装依赖，无需下载。

## 合成与原生

```sh
set -eu
umask 077
mkdir "$P" "$TMPTEST"
node "$BASE/audit/verify.mjs"
python3 -B stage.py "$BASE" "$SRC" "$PKG" "$ZIP" "$F" "$REF" "$P/B"
python3 -B native.py "$BASE" "$SRC" "$PKG" "$F" "$P" B1 B ride-support
python3 -B native.py "$BASE" "$SRC" "$PKG" "$F" "$P" A1 A ride-support
python3 -B native.py "$BASE" "$SRC" "$PKG" "$F" "$P" B2 B station
python3 -B native.py "$BASE" "$SRC" "$PKG" "$F" "$P" B3 B station-support
node compare.mjs "$BASE" "$P" > "$P/comparison.local.json"
python3 -B negative.py "$SRC" "$PKG" "$F" "$REF" "$P"
```

`stage.py` 在全新目录用 `git apply --check` 后按段应用，实际演练末板往返、85/83 逆向与再次正向。每阶段均重算全部源文件摘要。源构成从 852 项变为 853 项。游戏差分摘要为 `71820b0215f3896665d76c90a73033c1ce14877d95a86f940f66f04e6ebacc0a`，加入隔离构建锁后为 `df70ea270ad09bda48cb0c152b67d7cffeb610029268c16fbeee299f8c40ed7b`。

## 实物回退和生产编译

```sh
python3 -B build.py "$BASE" "$SRC" "$PKG" "$ZIP" "$REF" "$P" "$TMPTEST" A 1
python3 -B build.py "$BASE" "$SRC" "$PKG" "$ZIP" "$REF" "$P" "$TMPTEST" B 1
cmp "$TMPTEST/A1/build.json" rollback.json
cmp "$TMPTEST/B1/build.json" build.json
```

`build.py` 在独立回退树恢复锁表，反向应用 85 和 83，核对全部原件。通过原生产配置和只读观测插件生成未打包的本地测试目录。原 101 项 Web 摘要为 `6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56`。候选为 `c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a`。生产原包没有替换。

## 浏览器前缀

`STATION` 是上游已生成的 `station.mjs`，SHA-256 为 `c4169c2cdb540d39b0e969d639ff825ef723f1718d7f64588edbc9c1ed76bae5`。如需从已核验的本地材料重建，令 `M50` 为上游 `web.mjs` 所在目录，执行 `node ../unified-69-20261227/prepare-station.mjs "$M50" "$P/station.mjs"`，再令 `STATION="$P/station.mjs"`。

`CHROME` 是已有 Chromium 158.0.8127.0 可执行文件，文件名 chromium。`UTC_LIMIT_MS` 是未来的 UTC 毫秒时间戳。使用独立空白诊断配置和低优先级进程，若有其他 Playwright 会话或内存、磁盘不足则启动检查退出 3。到达时限退出 2，保留采样并将未完成项标记 HOLD。其他运行错误原样保留。

```sh
python3 -B web.py prepare "$STATION" "$TMPTEST/B1" "$F" "$P/drive.mjs"
rc=0
python3 -B web.py launch "$P/drive.mjs" "$TMPTEST/B1" "$F" "$TMPTEST/web1" "$CHROME" "$UTC_LIMIT_MS" || rc=$?
if test -f "$TMPTEST/web1/web.json"
then
  python3 -B web_audit.py "$P" "$TMPTEST/web1" > "$P/web.local.json"
fi
printf 'browser exit %s\n' "$rc"
```

驱动通过 `play.mjs` 的原离线入口和画质菜单启动。测试用启动器仅改预期清单摘要，固定资源和 Runtime 均与原包相同。方向键事件经窗口派发，面板按钮使用 Playwright 指针点击。新配置只预置合成旧档。禁止在中途改变玩家位置、车辆状态和游戏速度。

## 本轮凭据复读

`python3 -B timing.py "$P"` 与 `python3 -B postflight.py "$BASE" "$SRC" "$PKG" "$ZIP" "$F" "$REF" "$P" "$TMPTEST"` 用于核对**本轮原始记录**，将独立复算结果与本目录固定凭据比较。新跑的墙钟、线程计时、运行时长及关联摘要自然会变化。新跑时用 `compare.mjs` 校验原始分段及语义，再核对输入、轨迹、事件和承托摘要。若需复算新数据，在新的核验副本使用其 `comparison.local.json` 作为 `comparison.json`，同时使用新跑的 `negative.json`。保留原提交，不覆盖历史记录。

`verify.py` 校验本次已提交摘要，`web_audit.py` 无参数时校验已提交的 Web 采样数据。它们不会启动游戏，也不会把用户存档或私有包写入仓库。
