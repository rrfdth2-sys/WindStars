# 复核 Mirror K 桌面存档

## 私有输入

先按 [Mirror K 构建说明](../k-four-mirror-stage-20261229/REPLAY.zh-CN.md) 恢复 e21d77a0cf5d27b505a34e89dc82e006e68f7d94 的 stage 树，设为 `STAGE`，只需完成构建和摘要核对。沿用其 `FOUR`、`ENTRY`、`INPUTS`、`PUBLIC70`、`REF`、`BUILDER` 和依赖版本，`META` 为该提交的 checks/k-four-mirror-stage-20261229。`OLD` 从 [0c50f86](https://github.com/rrfdth2-sys/WindStars/tree/0c50f864054fcfc4b23830b74525ce38b7697905/checks/k-four-export-20261229) 单独取得。`ARCHIVE` 指向已授权的原 Mirror K 预览 ZIP，仅用来核对旧入口。所有输入均固定摘要，私有源码、用户档和整包不随差分提供。

使用 Node 24.24.0、Python 3.10 以上、Git、Linux，所有变量为绝对路径。`HERE` 指向本目录。`WORK` 为未创建的私有工作目录，位于 Git 工作树和所有输入之外，与源码同盘。只链接不变的源码，不要在链接上原地改写或重用原用户目录。构建器先检查 860 个源文件、原启动器、清单和各输入，在独立目录依次应用 desktop-save.patch 和 backup-menu.patch，单撤后者须回到 fadc481 的源码摘要，再撤前者须回到 e21d77a。重新应用这两个差分后按原参数构建。重新生成的启动器差分须逐字节匹配。

```sh
set -eu
umask 077
mkdir "$WORK"
python3 -B "$HERE/adapt.py" "$FOUR" "$ENTRY" "$INPUTS" "$PUBLIC70" "$REF" "$BUILDER" "$STAGE" "$META" "$OLD" "$WORK/unit"
cmp "$HERE/build.json" "$WORK/unit/build.json"
cmp "$HERE/node.json" "$WORK/unit/node.json"
python3 -B "$HERE/pairing.py" "$STAGE" "$WORK/unit" "$ARCHIVE" "$PUBLIC70" "$WORK/pairs" > "$WORK/pairing.json"
cmp "$HERE/pairing.json" "$WORK/pairing.json"
node "$HERE/activation.mjs" "$STAGE/source/coach" "$WORK/unit/source/coach" > "$WORK/activation.json"
cmp "$HERE/activation.json" "$WORK/activation.json"
node "$HERE/examples.mjs" "$STAGE/source/coach" "$META" "$WORK/probe"
cmp "$HERE/inputs-summary.json" "$WORK/probe/inputs-summary.json"
```

## 菜单、落盘和重启

`CHROMIUM` 为本次软件图形 Chromium 可执行文件，SHA-256 为 `78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121`。Linux 启动器的系统路径检查也需要已安装的 /usr/bin/chromium。实际测试运行 Play-High.cmd 末行调用的 Node 主入口，参数只有 `--high`，没有走启动器的 test 分支。Node 预加载的驱动在创建浏览器时选用上述可执行文件及适合云端的无头软件显示参数，关闭浏览器进程沙箱。因此仅在隔离、可信、离线测试环境复核。保持原离线拦截、原下载处理、持久化资料目录、原启动画质逻辑和真实菜单。浏览器初始化脚本只记录事件和存储摘要。

```sh
flock -n -E 73 /tmp/windstars-render-serial.lock nice -n 12 ionice -c 3 taskset -c 0-6 python3 -B "$HERE/sessions.py" "$WORK/unit/build/runner" "$STAGE/source/coach" "$CHROMIUM" "$WORK/probe"
python3 -B "$HERE/audit.py" "$WORK/probe"
```

锁忙返回 73，资源不足返回 72，均应立即停止。未完成不得以 Node 用例代替。两个 HOME 由脚本新建，第三次只重开 B 原目录。程序产生的合成档、下载、原图和 Profile 全留在私有目录。不要通过脚本把任何档写入浏览器存储。菜单按钮由 Chromium 鼠标事件触发，文件选择使用原游戏 file input 的浏览器选择器。操作系统原生选择窗口交互不在核验范围内。`audit.py` 接到新测目录时自动调用 `postcheck.py`，从对应的合成 Downloads/WindStars 重读十份文件并核对哈希、权限、进度和位置。不要把用户目录作为参数。

## 记录复核

完整进程记录齐备后即可离线审查。记录不全时不能据此宣称通过。运行以下两条命令。校验脚本直接读取压缩记录，用解压后的原始字节对照进程退出记录。脱敏的 `disk.json` 只记录重读结果，原始游戏存档不在版本库中。外部复跑会产生不同的文件名、时间和落脚微差，复跑时核对断言与游戏状态即可。初版 `first-*` 记录对应 [fadc481](https://github.com/rrfdth2-sys/WindStars/tree/fadc481292bde6b4857bcd3ad892a3fb7658854d/checks/k-mirror-desktop-20261229)，仅作问题来源，未纳入修复版成功统计。

```sh
(cd "$HERE" && sha256sum --quiet -c SHA256SUMS)
python3 -B "$HERE/audit.py" | cmp - "$HERE/summary.json"
```

## 撤回

原 Mirror K 目录从未被修改。整项撤回可直接切回原版独立启动目录。若需复核差分，在独立候选树的启动器目录对 `desktop-launch.patch`、源码目录先对 `backup-menu.patch` 再对 `desktop-save.patch` 各运行 `git apply --no-index --check -R` 后再反向应用。必须从已还原的源码重新构建完整入口，或同时恢复原版 web 和清单，确认 `node play.mjs --verify` 回到 `OK 101 a2026983a823e9bb30962fb1ce716eff692b690c5c15e23a44146146e3d5ac73`。单换启动器会被清单校验拦截。保留独立目录的进度和下载文件。不要替换已交付的包或覆盖任何 Profile。
