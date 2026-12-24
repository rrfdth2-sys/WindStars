# 28 · R20 完整世界合流构建

在 M02 独立目录使用 [28-build.mjs](28-build.mjs)，只调用原 tools/m02-unified-web.mjs。原 P0-14 开关来自 [25-build.json](25-build.json)，清除继承的 WS 与 VITE 变量后逐项设置。P0-15 未纳入。审批过的地形、铁路、角色、原有 GLB 均留在本机。无功能降级、缩图或下调画质。

| 模式 | 文件数 | 字节数 | 结果 |
| --- | ---: | ---: | --- |
| [off](28-off.json) | 93 | 27,990,177 | 原 8528b7a 清单 SHA256 完全相同 |
| [abd](28-abd.json) | 103 | 28,139,283 | 原 70 份非脚本资源匹配，增加 149,106 字节 |

两次 TypeScript 与 Vite 退出码均为零。abd 包含 M03 三处、M04-C 双建筑、M04 A+B 和 D。使用 `node checks/m02/local-m02-train-ux-20261224/28-build.mjs abd`，在已有产物后附加 `--verify` 做只读核对。未指定模式时 off。若 D 单独冲突，用 ab 退回 A+B 和 M03+C。若需完全避开六区，m03c 只打开 M03+C。两种中间模式本阶段未构建。

[源码整合](27-map.md) 与 [构建开关和产物记录](28-abd.json) 保留不同的验证范围。真实 Web、性能与 Android 本阶段均未运行。既有全图 FPS 仍 HOLD。
