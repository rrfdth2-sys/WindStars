# 复核与撤回

## 仅复核已归档的证据

在本分支完整检出后执行以下命令。无需私有压缩包、GPU 或浏览器。请保留仓库原文件的 LF 换行以及 Python 断言。

```bash
cd checks/p0-876-drybank-board-hud-20270101
python3 -B verify.py
sha256sum --check SHA256SUMS
```

[verify.py](verify.py) 从同一分支的 [801c3cd](../p0-876-drybank-board-web-20270101/) 和 [9b693874](../p0-876-drybank-board-mounts-20270101/) 读取已固定摘要的原始观测，重算浏览器任务与原生列表的边界。逐项检查路牌开关、地下 49 个采样点的原文字与候选输出、分支条件、视锥与遮挡反例、类型检查结果和差量摘要。此步骤只校验证据。需要重算源代码顺序和重新执行原生夹具时，使用下一节。

## 从原始输入重算

仅适用于获准使用原始 DryBank 876 私有恢复包的环境。实测环境为 Linux、Python 3.12.16、Node 24.24.0、Git 2.56.1。请从本目录执行，将 `ARCHIVE` 指向保留原文件名的 `WindStars-K876-DryBank-Private-20261231.zip`，`DEPS` 指向既有原版依赖目录 `node_modules`，两者均为绝对路径。不要使用上轮启动差量或并行补丁。以下命令产生一个限本机访问的临时工作目录，需留在私有环境。

```bash
set -eu
set -o pipefail
umask 077
D=$(mktemp -d)
cp ../p0-876-drybank-board-web-20270101/chromium.gz.b64 "$D/old-web.gz.b64"
cp ../p0-876-drybank-board-mounts-20270101/turn.json.gz.b64 "$D/old-turn.gz.b64"
cp ../p0-876-drybank-board-mounts-20270101/raw.json.gz.b64 "$D/old-mounts.gz.b64"
python3 -B stock.py "$ARCHIVE" "$D/stock" | cmp - stock.json
python3 -B startup.py "$D" "$ARCHIVE" | cmp - startup.json
python3 -B candidate.py "$D/stock" --stage "$D/directions" | cmp - candidate.json
node controls.mjs "$D/stock" "$D" | cmp - controls.json
python3 -B typecheck.py "$ARCHIVE" "$DEPS" | cmp - typecheck.json
python3 -B verify.py "$D"
```

- [stock.py](stock.py) 验证原包、内嵌恢复输入的 876 项源文件树和 101 项 Web 清单。只写入两份源文件、原模块、样式和两份地形定义等 34 项，合计 10,253,294 字节。源树按路径排序，连续哈希路径、零字节、文件内容和零字节。
- [startup.py](startup.py) 在获得原包时还会检查三个交付模块的摘要和代码顺序。输出中的 `stockUnicodePositions` 是各项在原主模块内的字符位置，`tokenCountsOnly` 是代码中出现的次数，两者都无法测出执行耗时。
- [candidate.py](candidate.py) 默认只比对差量和逆向恢复。显式传入 `--stage` 时才向新的独立目录写入候选源文件。单项差量的 SHA-256 为 `3bf8ff5472f91fc1ddde569c5b22dbe6578084768aef13952ec8b0880d290b08`。
- [native.mjs](native.mjs) 在独立 Node 进程中以加载钩子替换自动启动调用，仅导出原始地形、物理、导览和文字等函数。读取固定的本地文件，使用模拟 DOM 和二维画布，未栅格化。原 Rapier 初始化可能向标准错误输出旧参数提示。
- [controls.mjs](controls.mjs) 对比交付 JS、原版和候选 TypeScript 中可直接执行的文字表达式。复用原 `mineHint`、`CaveGuide` 和后续控制顺序。位置和开关来自旧路线，负例与测试相机为定点输入，不代表连续移动、真触控或真实遮挡。原生额外的中心线及四角检查仅在 [visibility.mjs](visibility.mjs) 内执行，候选不包含这些检查。
- [typecheck.py](typecheck.py) 逐项验证六个依赖版本，在新的临时目录仅展开类型检查所需的 465 项共 6,596,827 字节。执行 Git 正向检查、应用、原项目严格模式 `tsc --noEmit`、Git 反向检查及撤回。再核实全部源文件还原。没有运行打包程序。

## 原始反例与复核边界

1. 首次仅生成岩壁得到 16,810 面，与原版 16,806 面不符。补回原 `mountM02Landscape`、`fitNextMineShell` 和两份经校验的地形输入后，实际岩壁和五块牌的摘要全部匹配。没有降低比对要求。
2. 设想在牌上方 7 米能触发空提示，原函数仍判在高巷道范围内，首次断言失败。该点保留为有提示的正例，另测下方 4 米的无提示位置及关牌分支。这些点仅测试代码分支。
3. 首次类型检查缺少原项目的 `checks/v01-f/e/layout.json` 和 `checks/v01-f/lots/garden-layout.json`。从同一归档补齐后按原配置通过。

## 默认状态与回退

仅保留差量文件，启动交付版本不需要任何操作。若要在独立测试源码目录复现，先核对 [candidate.json](candidate.json) 内 `before` 与 `stockSource`，再使用 `git apply --check` 和 `git apply` 应用该差量。仅在 `src/main.ts` 摘要匹配 `after` 时，执行 `git apply --reverse --check` 与 `git apply --reverse` 撤回相同差量。实际还原结果见 [typecheck.json](typecheck.json)。

真实验收还需原高档入口同机位看正面、背面、边缘、移入遮挡和路牌开关，确认方向行不会压住其它提示，并判断正面与路牌同时显示的接受度。未验证前不替换交付版本。
