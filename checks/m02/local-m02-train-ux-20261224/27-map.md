# 27 · 完整世界从 8528b7a 合流

**PASS** 单一私有 R20 入口完成源码合流及逆向校验。未把独立 R8 构建器带入 P0-14。正式地图、B25、挡架、车辆逻辑与全部既有开关保持原样。此次新轨 0 m。

1. 在独立 M02 目录保留已有 Unified-Core-7ee4e10-M02 和第 25 阶段输入。核对原 845 个文件、资源和 P0 版本。先准备 [M03+C 原补丁](https://github.com/rrfdth2-sys/WindStars/blob/8fc40fa6e84131661f7182e5595266795b9b0295/checks/m03-preview-content/runtime.patch)。
2. 从 [M04 原提交](https://github.com/rrfdth2-sys/WindStars/tree/68fba3883efae8b87afbae7d980cad8742a45209) 按 [清单](27-map.json) 的 m04abd.files 取 16 个增量并保留相对路径，另取 checks/m04-ab/manifest.json。GitHub 指定提交没有携带归档，在本地用已核对的同版文件。既有私有模型始终留在本机。
3. 在本机 M02 根目录运行 `node checks/m02/local-m02-train-ux-20261224/27-assemble.mjs <M04差分根> <M03补丁>`，只接受尚未创建的同级新副本。脚本自行合入 [两个文件的钩子](27-hooks.patch)，不可重复叠加。后续使用 28-build.mjs，ab 模式只含 A+B 与 M03+C，abd 才挂载一份双游线，off 默认关闭全部新增内容。
4. 源码核对覆盖 31 个与 M04 宿主完全相同的文件及 7 个 P0/M02/C03 差异，另保留自己的 Vite Web 配置。M03+C 在独立副本上正向检查通过。M04-A 原计划校验通过。M04-B 在原 Forge 默认常量下重算两处矿墙，按原发布的 JSON 序列化核对，负零在 JSON 中写为零，SHA256 完全相同。M04-D 在 pilgrimage 后挂载一次，保持原 world.tick 与 lod 顺序，沿用原乘车输入锁。
5. 退回上版只需选择原 web-core。源码逆向测试在临时目录按 27-hooks.patch、M03+C 原补丁的顺序先检查再撤回，12 个路径恢复原状态。另 17 个新增文件只存在于新副本，可直接弃用副本。

本阶段仅记录源码。实际浏览器、真机和性能由后续回执独立判断。P0-15 维持关闭。既有站台接缝和洞口、真实路肩及全线探索保留 HOLD。
