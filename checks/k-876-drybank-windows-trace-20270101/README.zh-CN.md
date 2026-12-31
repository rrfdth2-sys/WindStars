# DryBank 876 · Windows 本机逐帧记录 W01

这是一个独立的离线试玩候选。私有 ZIP 已在另一个目录重新取回，比对结果逐字节一致。原包保留。记录器默认关，GPU 计时默认关。它采集卡顿线索，尚无 Windows 设备帧率结论。

## 给试玩者

1. 需要已安装的 Node.js 22 或 24 和 Edge 或 Chrome。解压到新目录，双击 `Play-Trace.cmd`，保留命令窗口。启动器按原设置菜单选择高画质和关闭自适应。请确认后保持窗口大小不变。
2. 在草原和 L-2 安全干地各记一次 10 秒。每次在固定位置站 3 秒，往前走 2 秒，退回 2 秒，转镜 3 秒。用“记录 10 秒”开始。如需单独测传送，先点“记录落地”，再从 M 地图自由传送。
3. 每段结束立即点“导出 JSON”。看到“已写入”后，从 `%USERPROFILE%\Downloads\WindStars\DryBank-876-W01` 取回 JSON 即可。未写入时用“看 JSON”或“复制 JSON”。无需手工分析。详细步骤见 [包内说明](START.zh-CN.txt)。

## 输入与差分

- 唯一游戏输入为 [DryBank 876](https://github.com/rrfdth2-sys/WindStars/commit/692fa1d6ac7d09ae0341f8dae4adf3def902e9fe)。重算完整 876 项源码、落点实现、原 120 个试玩文件、101 项清洁 Web 和 17 项启动组件的摘要。清洁入口使用逐字节相同的 Web，仅变更启动器显示名、入口文件名与独立 Profile。
- [移动诊断增量](https://github.com/rrfdth2-sys/WindStars/commit/1774c9e5a58766dc1c99aac8d7ee3a5c51ff49a3)含清单在内 43 项，没有 Windows 启动器或预编译 Web。使用此前在本地独立验证的 101 项诊断 Web。[早期桌面工具](https://github.com/rrfdth2-sys/WindStars/commit/daf878889d3f5b1e05b7306fe8511be6045c13df)仅提供两个启动命令、离线加载与校验写盘流程。没有使用其旧游戏内容。
- 诊断 Web 99 项未动。入口脚本只替换桌面导出适配、提示和版本、独立存储前缀，另一处为停车键前缀。保留内部引用的文件名，以新清单绑定字节。逆向替换后逐字节复原 101 项。原存档导出通道保持原样，逐帧 JSON 单独导出。回执核对来源、UUID、记录版本、源摘要、数量、上限 8 MiB 和可见 JSON，再独占新建、写入并读回。
- 清洁和记录入口用不同的全新 Profile。W01 使用 `windstars.drybank876.wintrace1.` 和 `windstars.content.1.drybank876-wintrace1`，与既有诊断分开。沿用 `windstars.cloudbrook.frame.v1` 数据格式，归属以 `DryBank-876`、`D876-W01` 和源码摘要为准。
- 两入口共享同一份 70 项原资源。原角色、自由传送、两处地湖修正、正式地图、碰撞、独立车辆及联锁保持原基线。0–5.8 米两挡架保留，新轨 0 米。未混入水中提示或优化试件。没有改动冻结版本、主干、PR 或个人档案。

| 校验项 | SHA-256 |
|---|---|
| 876 源文件 | `34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145` |
| 清洁 Web | `574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee` |
| 移动诊断 Web 输入及逆向结果 | `cc236e9da085a8a5bcd39548bcda4fb121fad839e137cb1a6c6618355f1df717` |
| 桌面诊断 Web | `b4f00f4bd4f8b54152a1bdca2e53e9aaa67154f5c6060463e9a2d35a2542ccc9` |
| 两入口 70 项固定资源 | `b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091` |
| 私有 ZIP · 19,835,058 字节 | `ab3f017068bf1bbd0a067d23b1dd5db04d3dbf1d9d7694d9959d13dc2bc88b51` |

## 实测范围

- [构建核验](build.json)和[独立回读](readback.json)显示两次解压均通过 ZIP 完整性检查、清单内全部 155 项、双入口各 101 项及两个改动模块语法检查。用 Node 24.24.0 运行各自原 `--verify`，另核对两个 CMD 的调用行。未在 Windows 执行 CMD。
- [离线 Chromium 158 记录](verified.json)使用包内 HTML、CSS 和编译后面板、记录器、存档与启动器设置片段。临时空白目录、禁用 WebGL，测试页提供对话框开闭、三次模拟地图观测及一次落点信号。10 次真实按钮点击，一次程序触发启动被拒。计时自然满 10 秒，能显示 JSON、取消等待和由落点信号触发。浏览器实际产生 Blob 下载，用包内处理器两次写入相同原文并保留重名文件，第三次目标不可写时自动显示原文。未运行游戏循环，模拟观测不可用于性能分析。
- 同一独立测试页验证编译后的存档打开与确认逻辑，首次创建、再次打开，14 个合成旧键值不变。15 次取值或写入全部位于新前缀，旧值访问为零。原隔离器会枚举键名过滤前缀。停车、寻路和 IndexedDB 名称按编译物核对。没有访问玩家目录。没有把这一范围外的完整游戏存档路径计作实测。
- **NOT RUN** 包括 Windows 双击、实际设备性能、完整游戏画面及真实落点的桌面记录、Android 真机。未重复 44 个地标、联程或软件渲染。无 APK、签名或安装。

## 有授权输入时复核

在本目录使用 Python 3.11+ 与 Node.js 24。三个 ZIP 摘要见 [输入锁](build.json)。`DIAG_WEB` 取自 1774c9e 的已核诊断 Web，或按其 [源码恢复步骤](../k-876-drybank-trace-20261231/REPLAY.zh-CN.md)准备的 `app/src/main/assets`。不使用 CPU 测试构建。输出必须放入新的空目录，不能覆盖已有 ZIP。

```sh
sha256sum -c SHA256SUMS
OUT="$NEW/WindStars-K876-DryBank-Windows-Trace-Private-20270101.zip"
python3 build.py "$DRY" "$ANDROID_DELTA" "$DESKTOP_TEMPLATE" "$DIAG_WEB" "$OUT"
python3 audit.py "$OUT"
# 在隔离测试环境可另传兼容的 Chromium 路径，运行无 WebGL 的临时 DOM 检查
python3 audit.py "$OUT" "$TEST_CHROMIUM"
```

仓库只保留差分工具、说明与脱敏校验。退回时关闭 W01，直接使用未改动的原 DryBank 包，勿将 W01 的 Profile 覆盖到旧版。
