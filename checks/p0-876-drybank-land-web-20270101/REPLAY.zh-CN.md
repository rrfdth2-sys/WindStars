# 复核与重建

## 不需要游戏本体

在此目录内用 Python 3.11 以上版本复核摘要。需要保留上一级的 [74b4b8ce 地形资料](../p0-876-drybank-land-20270101/README.zh-CN.md)。不会启动游戏或申请渲染锁。

```sh
sha256sum --check SHA256SUMS
python3 -B verify.py
```

## 持有原 DryBank 私有交付包时

仅使用完整摘要与 [input.json](input.json) 一致的交付包。`ORIGINAL_ZIP` 指向该文件。`QA_WORK` 指向独立私有的全新工作目录。下列路径均用绝对路径，不写入交付目录。此处使用 Node.js 24.24.0 的模块加载钩子。脚本只装入校验项，没有运行游戏。

```sh
umask 077
mkdir "$QA_WORK"
APP="$QA_WORK/app"
PATCH="$QA_WORK/Terrain.delta.json"
python3 -B stage.py "$ORIGINAL_ZIP" "$APP" | cmp - input.json
node emit.mjs "$APP" "$PATCH" | cmp - delta.json
node terrain.mjs "$APP"
node terrain.mjs "$APP" --verify-terrain "$PATCH"
node check.mjs "$APP" "$PATCH" | cmp - integrity.json
node contract.mjs "$APP" "$PATCH" | cmp - contract.json
```

`stage.py` 仅当原 ZIP 全文摘要一致时读取 `play.mjs`、`web/` 及 `runtime/` 三部分，不展开 Recovery。已经有原目录时可将 APP 直接指向它并跳过 stage。原目录的运行库和 Web 文件仍由原版校验。重新生成可逆 JSON 需要同级的原地形目录和私有原模块。

```sh
python3 -B pack.py "$APP" "$PATCH" "$QA_WORK/new" | cmp - private-bundle.json
python3 -B readback.py "$APP" "$RETURNED_QA_ZIP" "$QA_WORK/restored" | cmp - readback.json
```

`RETURNED_QA_ZIP` 指向独立取回的私有小包。回读脚本要求匹配文件名、长度、SHA-256 和成员清单。不同 zlib 版本可能造成压缩流差异，不能因此替代原包的回读验收。解包后 A/B 入口只需 `play.mjs` 所在的原目录，不依赖 Python 或本资料目录。

## 如何理解实绘口径

[once.py](once.py) 本次在申请非阻塞锁时结束。[game.mjs](game.mjs)、[observe.mjs](observe.mjs) 与 [probe.mjs](probe.mjs) 只用于说明原计划的受控观测，未作为设备工具分发。没有执行它们的页面代码，没有可比较的 WebGL 几何计数。复核已有回执不需要运行 once.py。

桌面计时模式使用 [meter.mjs](meter.mjs)。只读取原页面信号与原画布的只读状态。仅抓取受信的星图操作和 `site-6` 选择，正常模式不自动按键或更改玩家位置。用动作事件时间与对话框首次打开时间相减，和从导航到开图的墙钟分开。原启动器发出的设置 change 只用于确认画质设置时点，不能充当可信玩家操作。若设备过早按键、页面重载或初次接地检查不完整，相关字段可能为空。报告缺少有效导航、捕获溢出、发生页面错误、画质异常或入口摘要不符时应舍弃该次比较。完整使用方法和手工核验见 [DEVICE.zh-CN.txt](DEVICE.zh-CN.txt)。
