# 42 · E21 独立整图源码与关态验证

**PASS** 第 41 阶段 [D19](39-d19.json) 的 874 份源码输入、三份原 ZIP、两个补丁的完整字节与远端 Git blob 一致。本轮只从 D19 单独建立 Map-E21-R20。保留原静态提交、完整世界、R20、车辆、求解区与计数。镜面合批保持关闭。

- [P0-21](https://github.com/rrfdth2-sys/WindStars/blob/ebb89623372c240650f5bf95187ceb2efb0f532d/checks/p0-local-20261224/21-queries/D19.patch) 两个文件及 [M03](https://github.com/rrfdth2-sys/WindStars/blob/e47e9999281e6e4115305f9a882214ffbfaa4eee/checks/m03-frame-matrices/runtime.patch) 的 sky.ts 前后 Git blob 均完全匹配。M03 主入口原始 blob 不同，D19 另有已整合内容。已核对反射位置、画质、渲染分支和唯一挂载，仅在原始上下文完整且唯一处应用一段修改，并比较完整输出等于该单段替换。没有覆盖整个主入口。
- [四文件补丁](42-runtime.patch) 相对 D19 直接使用，勿与上游补丁叠加。[输入和逆向核验](42-stage.json) 记录前后像、来源、实际恢复及原包摘要。开关为 VITE_WS_PRIVATE_P0_LOCAL_RAYS=1 与 VITE_WS_PRIVATE_M03_FRAME_MATRICES=1，要求既有 VITE_WS_PRIVATE_M03_STATIC_SUBMIT=1，保持 VITE_WS_PRIVATE_M03_MIRROR_SUBMIT 未设。
- [双关态](42-off.json) 移除两个新变量重新编译。103 个文件、28,151,778 字节，完整清单及每个文件的字节都与原 D19 一致，清单 SHA-256 `75c64c8bab646f1a7f6ecf3ad41f041bcf5d4940eb483f1b5022c98935c598c7`。此结论仅限 E21 退至 D19。[双开态](42-e21.json) 103 个文件、28,152,427 字节，原 70 个非脚本资源完全相同。两次 TypeScript 和原 Web 生产入口均通过。
- [原生回执](42-native.json) 在 E21 实际源码对照 10 组原生射线。肯定站台命中和限定长度相机射线可以避免重建，移动障碍进出、超长、方向超限、未排除角色、自定义谓词、静态编辑和登记角色均保留重建。两侧命中一致。按哈希复用上游原生夹具并调整本机依赖位置。开新查询后重放原第 20 步全唤醒、64 步、25 组检查，输出与 [D19 原件](39-wake.json) 完整相同。未据此推断全地图接地稳定。

在 M02 根目录用 42-stage.mjs 准备新目录。42-build.mjs 无参数生成双关态，带 `--experiment` 生成双开态。已存在的相应产物可加 `--verify` 校验。42-native.mjs 复验原生。保留 A 为默认交付，未接触正式存档、正式地图、主干、APK 或 0–5.8 m 挡架。真实帧时、接地、召车和旧键另见第 43 阶段。
