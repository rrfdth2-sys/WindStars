# P0 第 7 阶段 · 原物理分区索引复用

仅在指定统一全图设置 `VITE_WS_PRIVATE_P0_STREAM_SYNC=1` 时，原 Physics.stream 完成分区装卸与查询索引刷新后，向下一条语句返回该世界的引用。仅限 Rapier 0.17.3 原方法和同一个世界。五处调用方可省去紧邻的重复刷新。未改变同步装卸、查询结果使用方、移动、步长、求解器、列车占用或碰撞启停逻辑。

- 真实入口使用相同植被与道岔候选，两次独立全图启动。升降机、旧路、返回、升井和房屋外立面五处的 QueryPipeline.update 总次数 10 → 5，墙钟累计 56.6 → 25.3 ms。至同一首帧累计刷新 141 → 136，物理步均为 25，绘制均为 4,317。单次启动样本不外推至稳态 FPS。
- 两版可信 D/A 键跨界返回，松键至少 48 个固定步后均已落地，Y 为 18.218306 和 18.218314 米，脚底间距 0.021058 和 0.021037 米。起点 81 条射线与全部碰撞清单 A/B 相同，返回两版库存和 54 条固定射线逐项相同。两版从起点到返程都在 sealed-900 的一条零距离射线换了相同的命中句柄，原值见 temporal 字段。随角色移动的 27 条射线记录原值。
- 九项真实地形及 Rapier 原生路径更新 16 → 10 次，射线和格键一致，同格新增和位移各强制刷新一次，未知适配器保留两次。显式关闭与默认清单均等于原版。

## 核对方法

使用原独立快照及 01 至 06 的补丁。sync-a 仍是 05 的四项渲染和预载，sync-b 只多开启本阶段的开关。测试插件在实际 queryPipeline.update 方法记录每次调用及作用域，不改 World.updateSceneQueries 的身份。相机、玩家与第三方素材不公开。数据只包含合成旧键摘要、数值姿态、原射线、封闭边界与诊断数据。未使用云端计时或 R8 占用过滤。

~~~text
node node_modules/typescript/bin/tsc --noEmit --pretty false --incremental false
node tests/p0-sync-native.mjs
node tests/p0-build.mjs sync-preoff off
node tests/p0-build.mjs sync-default default
node tests/p0-build.mjs sync-clean sync
node tests/p0-build.mjs sync-a stream audit
node tests/p0-build.mjs sync-b sync audit
node tests/p0-web.mjs sync-travel settle sync-a/meadow/0 sync-b/meadow/0
node tests/p0-sync-compare.mjs sync-travel
~~~

首次复核要求同一次测量中的起点和返程固定射线所有句柄不变。原始回执显示两版均有一条跨时刻零距离换柄。现先在每个阶段逐项对照 A/B，再独立断言换柄位置、零距离、法线和两版的前后句柄值完全相同，不豁免开关间差异。所有原始值保留在 receipt.json。原生数据在 native.json。此处不宣称稳态性能、任何移动端或真实档验证。取消开关后重建，或先检查哈希再逆向应用增量。
