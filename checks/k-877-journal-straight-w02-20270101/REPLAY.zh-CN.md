# W02 离线复验

## 仅复核报告

在本证据目录运行以下两条命令，使用 Python 3.12，保留断言。给第三条命令提供两份私有原 ZIP 可额外核对成员和摘要。无需联网、设备或用户数据。

```sh
sha256sum --check --strict SHA256SUMS
python3 -B verify.py
python3 -B verify.py "$PLAYER_ZIP" "$W02_ZIP"
```

## 运行件验收

按[简明说明](START.zh-CN.txt)将原玩家 ZIP 与增量解压到同一父目录下的两个全新文件夹，不改名、不覆盖。仅校验文件时运行下列命令，不会创建 Profile 或打开游戏。

```sh
node WindStars-Journal-Straight-20270101/play.mjs --verify
node WindStars-Journal-Straight-Trace-W02/trace.mjs --verify
```

正常 W02 入口是增量文件夹里的 Play-Trace.cmd，调用 node trace.mjs --high。原版 Play-High.cmd 和 desktop-save.mjs 不承担 W02 导出。诊断只主动保存 Downloads 下的 JSON。文件名和页面上的原始 JSON 完全匹配才写入。关闭后移开独立目录即可撤回，不需要改动玩家文件。读取一份明确选定的报告可用以下命令。

```sh
node WindStars-Journal-Straight-Trace-W02/read-trace.mjs "$FRAME_JSON"
```

## 从已锁定输入重建

原工作环境为 Linux x86_64、Node 24.24.0、Python 3.12.16。以下参数均须为绝对路径。用全新隔离输出目录，不在同一文件夹复写。构建不会重编正式游戏。

- PLAYER_ZIP 为 16:50 交付的 WindStars-Journal-Straight-20270101.zip。
- W01_ZIP 为原 WindStars-K876-DryBank-Windows-Trace-Private-20270101.zip，摘要固定在 common.py。W01_REF 为 [upstream.json](upstream.json) 指定版本的 W01 小型配方目录，保留原始 LF。
- OBS 为 [A06](https://github.com/rrfdth2-sys/WindStars/tree/01931e1726b73a64b9c7978bc93b26067052c258/checks/k-877-journal-straight-android-20270101) 的离线输出根目录。仅需 AndroidProject 中的诊断 Web 和已复建源，核验完整树。不会打包 Android 工程。
- MERGED 为 [877 原合流](https://github.com/rrfdth2-sys/WindStars/tree/ef6683603b2cbdb4735676b3c1ef326716221b5d/checks/p0-877-journal-straight-20270101) 的已核私有目录。包含 source/coach、source.json、production/observed.json 和不含说明与 SHA256SUMS 的原 121 项运行目录。若只有独立还原输入，可用第二份已验 877 源与对应 observed.json，原合流 source.json 和从玩家 ZIP 仅取 121 项运行文件的目录重建相同结构。derive.py 核实逐文件匹配。
- AUDIT 为 [audit-reference.json](audit-reference.json) 指定的 frame-audit.mjs。只复用原 W01 读取逻辑，未加载可选分项覆盖。
- BUILD 是不存在的新路径，父目录须已创建。OUT 为新建的空目录。

```sh
python3 -B derive.py "$PLAYER_ZIP" "$W01_ZIP" "$OBS" "$MERGED" "$W01_REF" "$BUILD"
python3 -B compose.py "$BUILD" "$AUDIT" "$OBS/android-kit/reader"
node --experimental-vm-modules graph.mjs "$BUILD/WindStars-Journal-Straight-Trace-W02"
```

输出与 derived.json、entry.json 比较。package.py 会封装本目录 START.zh-CN.txt 及生成文件，并以独占创建写入归档收据。若要自行封装，先将脚本和本目录资料复制进新的临时工作目录，不带已发布的 package.json 和 SHA256SUMS。在该副本执行 `python3 -B package.py "$BUILD" "$OUT"`。原始 ZIP 使用 Python zlib 生成，跨工具链以解压后逐文件摘要为准。

## 仅在新 QA 目录重放接口测试

每个参数分别给出不存在的子目录。仅用此前确认能离线运行的云端隔离 Chromium。在已安装 Chromium 的 Linux 宿主复核控制分支时，mock-boot.mjs 仅替换浏览器启动函数和菜单响应，不启动游戏。

```sh
python3 -B reject.py "$BUILD" "$W01_ZIP" "$TMP_QA/reject"
python3 -B dom.py "$W01_REF/probe.mjs" "$BUILD" "$ISOLATED_CHROMIUM" "$TMP_QA/dom"
python3 -B measure.py "$BUILD" "$W01_ZIP" "$TMP_QA/measure"
```

dom.py 保留测试生成的文件用于关闭回读。请勿指定实际玩家档。readback.py 是本轮私有归档的定向核验脚本，需要同版本 Library 原件和取回件的扩展属性、第二份独立 A06 与本轮原 DOM 测试的下载摘要。若重新采样，随机记录 ID 和时间会改变，不能用新记录替代原收据。不同轮次的宿主耗时无需数值相等。只用本次模拟数据核对工具正确性。
