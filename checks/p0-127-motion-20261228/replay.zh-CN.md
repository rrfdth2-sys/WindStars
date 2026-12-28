# 只复核 P0-127K

本检查从完整 R8-63 的 854 份源文件出发，先应用 [P0-127](motion.patch)，再应用 [127K](kinematic.patch)。无需 P0-123、124、128 或其他试验。脚本只将实际改动的 8 个文件写进临时目录，哈希仍按整树计算。原树和它的依赖目录保持原样。

```sh
python3 -B "$C/patchcheck.py" "$S/coach" \
  "$C/motion.patch" "$C/kinematic.patch" \
  --expected 3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9
```

其中 S 指有权使用的 R8-63 私测构建根，C 指本目录。[正反向记录](reversal.json)逐一列出来源、补丁和中间状态。每步先运行 `git apply --check`，再实际应用，随后依次反向撤回。每一步均要求哈希一致。原树以 `c904e523` 开头。用已改动的 K 目录冒充基线会被拒绝。

在独立私测工作树应用以上补丁。继承原高画质私测配置，只增加 `VITE_WS_PRIVATE_P0_RAIL_127=1` 和 `VITE_WS_PRIVATE_P0_TIDE_127K=1`，默认均关闭。[现有 K 构建清单](../p0-128-forge-20261228/k-build.json)核对了 101 个 Web 文件、70 项固定资源、30 项存档测试、6 项拒绝测试和启动器自检。复核运行记录见[原生对照](../p0-128-forge-20261228/matrix.zh-CN.md)和[原版完整回放](../p0-128-forge-20261228/full-baseline.zh-CN.md)。

要还原原始字节，先反向应用 `kinematic.patch`，再反向应用 `motion.patch`。只关闭开关会保留条件代码，产物哈希可与原版不同。
