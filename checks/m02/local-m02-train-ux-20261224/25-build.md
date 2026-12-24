# M02 第 25 阶段 · 统一核心独立 Web 构建

本地输出 Unified-Core-7ee4e10-M02/evidence/web-core/index.html，复用 tools/m02-unified-web.mjs 原始入口，不覆盖现有预览。不上传构建、角色或私人输入。源码顺序为 P0 第 14 阶段 → 23-runtime.patch → 24-input.patch。25-build.mjs 在本地 M02 根目录构建一次，附加 --verify 时只核对已建目录。不得直接叠加其他 R8/R10 构建器。C03 仅有五处输入修复。M03 与 M04 等候兼容包。

25-build.json 提供输入哈希、全套开关、依赖版本、入口与资源验证。生产编译与 TypeScript 无输出检查均退出 0，93 个文件共 27,990,177 字节，清单 SHA256 为 94f965e644df8a116e9f28feefaeea9dd4c37aa3339cd57844877f2ce94f6280。70 个非脚本资源与第 22 阶段一致。R20 原模型、封闭挡架、存档隔离及 P0 采样和遮挡入口均保留。

此处只验证生成物和入口，真实浏览器、Web 触控、Android、签发均未运行。真实 FPS 仍 HOLD。回退可继续使用原第 22 阶段目录，源码按相反顺序撤销 24、23 两份补丁。未改正式地图、冻结版本、主干和 PR。
