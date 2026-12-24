# 36 · 仅在完整地图 B 接入 P0-18 的两个运行文件

**PASS** 两文件差分、原生负例、逆向校验、TypeScript 与独立 Web 编译。默认交付仍为第 32 阶段的 A。B 保留原样，C 使用独立目录 Map-Clear-18-R20。第 15 阶段启动、关态源码重建哈希与第 17 阶段原跨越计数 HOLD 仍保留。

- [来源](https://github.com/rrfdth2-sys/WindStars/tree/69aede0cb1ed99b89fc8a996b7ba4f45b79ecb9a/checks/p0-local-20261224/18-parked) 的 Git blob `220a6d2e13ed0004861dfe0aac47e6a8efba88f3` 与本机交付一致。原站场文件完整前像吻合。只从其 changes.patch 按字节抽取 [两段](36-runtime.patch)，不带其他八份测试或构建修改。基于 [B 的 872 文件清单](33-joint.json)，只增加 parked-occupancy.ts，修改 m02-transfer-native-fixture.ts。两文件的后像与原补丁完全相同。独立临时目录反向校验恢复原前像。
- 该模块只依赖 Rapier。本机 0.17.3。调用条件为私有统一入口、外部地形、封闭接收端、非 Android 以及显式 VITE_WS_PRIVATE_P0_CLEAR_MEMO=1。第 17 阶段 solver-regions.ts 和开关均不在 B、C。保留第 15 和 16 阶段的完整实现、M03 原始静态提交与原调用顺序，未加入新反射优化。地图、画质、物理步长、双挡架、联锁、真实存档与通行授权均无改动。
- [原生回执](36-native.json) 在本次源码使用原 P0-18 测试，唯一适配是共享依赖的位置。真实站场 857 刚体、3,173 碰撞体、3 个车辆盒。26 组前后事件完全一致，四次请求被阻止，接收端挡架保持启用。累计世界车辆形状查询 1,932 到 968。东西道岔首次各 46，原地重复各 0，行驶、预写移动、尺寸变化与陌生车辆重标记均重查 46。正命中必须重算，不能缓存。测试不含全图渲染或真实驾驶。
- [生产构建](36-memo.json) 103 文件、28,148,404 字节，70 份非脚本资源不变。产物的 intersectsShape 调用点由 3 到 4，保留逐车核对。未据此推断运行收益。性能与真实控制另见第 37 阶段。

在本机 M02 根目录可按 36-stage.mjs、36-native.mjs、36-build.mjs 顺序运行，首次组装需新路径和已有 B。已有生产产物用 `node checks/m02/local-m02-train-ux-20261224/36-build.mjs --verify` 只读复核。手工应用时只使用 36-runtime.patch，不能同时叠加上游整包。回退直接选原 A 或原 B，无需修改源码或迁移存档。
