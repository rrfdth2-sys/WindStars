# 33 · P0 与静态合批联用候选

[最小运行补丁](33-runtime.patch) 只含四个文件。基准为已在真实 Edge 与 Windows 宿主启动的第 29 阶段有序完整地图，沿用 M02、C03、M03+C、M04-A+B+D，一处 mountRidge。物理沿用 P0-15 的 6 m 细分和 16 的完整索引实现，提交优化沿用 M03 原始主画面开关。保留索引更新、原射线、胶囊与长扫掠的全部回退逻辑，不改固定步、画质、地图或权限。

| 输入 | 原提交 | 纳入范围 |
| --- | --- | --- |
| P0-15 | `f76fea0eb4e6157877d2b0ebb8e3d0fa55ed3d75` | 仅 sealed-cells.ts |
| P0-16 | `1f307fb63ebe71202cd17f5336c78b0638ebf0b0` | local-index.ts 和 sealed-cells.ts |
| M03 | `5c06ce22cfc652ad7afcfe46483022dbfa714515` | main.ts 三段与 m03-static-submit.local.ts |

用 [33-stage.mjs](33-stage.mjs) 在 M02 根目录从第 29 阶段和三个已取回的交付补丁创建隔离副本。只核对、读取相邻交付文件，不读实时工作树源码。[哈希清单](33-stage.json) 含前后、依赖顺序和精确反向验证。若改用上述合并补丁，必须单独对照有序入口应用，不叠加原三份。恢复选用旧版，或在四个文件均无其他修改的新副本先做 git apply -R --check 再逆向恢复。

- [33-build.mjs](33-build.mjs) 传入 `joint` 构建 B。只在原完整地图开关上增加 VITE_WS_PRIVATE_P0_FINE_SEALED、VITE_WS_PRIVATE_P0_LOCAL_INDEX、VITE_WS_PRIVATE_M03_STATIC_SUBMIT，均为 1。TypeScript 和原构建入口通过，103 件 28,146,589 字节，70 份非脚本资源保持一致。未修改原 Windows 包。未单跑 physics、draw，不能分别归因。
- 无参数时保持关闭，回读原 29 版的 A，不接受校验不符的产物替换它。`off --check-source-off` 保留严格的关态源码重建对照。全关重建 103 文件 28,139,289 字节与原版相同，但哈希不一致，因此这项 **HOLD**。已经构建的对照物可加 `--verify` 重现严格失败。
- [差异定位](33-off-diff.json) 逐个配对，含两份同名前缀的建筑脚本。83 项完全相同。另 20 项只观察到 19 个块文件名引用与主模块的 1,207 个标识符节点变化。由 Rollup 解析原始 JS，按实际引用对齐并核对名称以外节点。仅为诊断，未作为字节验收通过依据。

真实联用回执另见第 34 阶段。稳定包不含第 15、16 阶段或静态合批试验。
