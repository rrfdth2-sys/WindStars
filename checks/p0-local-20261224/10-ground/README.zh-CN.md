# P0 第 10 阶段 · 复用地表与碰撞区块的整数高度

仅在原有统一站场、升井和私有全图开关同时满足，并额外设置 `VITE_WS_PRIVATE_P0_GROUND_PAGES=1` 时，地形装配完成后复用 32 米格内的整数高度。缓存保留 Float64 原值，最多 512 页、4 MiB 高度值。换采样器自动绕开旧页。旧版高度查询、非整数、负零、越界和非有限结果均不复用。视觉和物理继续各自决定加载范围与洞口。

- 本机原生使用相同的地区、返回、站场和升井输入，223 个地形网格、579,573 个顶点、2,035,773 个索引和四档 LOD 摘要相同。279,841 个高度、529 个开口半格与 27 个位置上的 243 次地形区块清点一致。地形生成 2,128,007 次读取，复用 1,798,174 次，单次 2,632.04 → 1,519.07 毫秒。地形物理装卸读取 161,172 次，复用 153,063 次。
- 真实草地 Q0 的地形生成复用 2,062,216 次，2,847.8 → 821.8 毫秒。D/A 往返累计物理地形读取 116,523 次，复用 112,640 次，变格调用累计 429.7 → 330.3 毫秒。初帧 81 条和返回 54 条固定射线、碰撞体、挡架以及画面计数相同。松键后各 60 步落地。草地合成档位置为空，使用默认出生点。
- 真实潮汐地下 Q0 使用显式合成 V2 地下站台位置。地形生成 3,093.2 → 810.5 毫秒，首帧 81 条射线与库存相同。8 个旧键、升井封闭、站场权限和全量恢复检查通过。总启动 109.121 → 114.356 秒，未改善。两版旧档落位首次求解均在分格启用前，分别占用 75.092 和 81.526 秒。接下来首次分格求解再耗时 18.626 和 16.499 秒，需单独处理。

## 核验方法

以原 Windows 快照按顺序应用第 01 至 09 阶段的补丁，再应用本次增量。A 为第八阶段全图分格，B 只多启用高度缓存。受测环境中的立交施工、原挡架、升井、站场、草地及旧档路径保持原样。未修改正式地图、游戏存档、素材或依赖。审计入口只对当前隔离构建计数，不进入干净构建。重放时在没有同名产物的副本内依次执行。保留 original 与 indexed-clean 的既有清单供回读。

~~~text
node node_modules/typescript/bin/tsc --noEmit --pretty false --incremental false
node tests/p0-ground-native.mjs
node tests/p0-build.mjs pages-default default
node tests/p0-build.mjs pages-off off
node tests/p0-build.mjs pages-clean pages
node tests/p0-build.mjs pages-a cells audit
node tests/p0-build.mjs pages-b pages audit
node tests/p0-web.mjs pages-travel settle pages-a/meadow/0 pages-b/meadow/0
node tests/p0-ground-compare.mjs pages-travel
node tests/p0-web.mjs pages-tide audit pages-b/tide/0 pages-a/tide/0
node tests/p0-ground-compare.mjs pages-tide
~~~

native.json 使用 Vite 载入真实统一地形入口，按原哈希读取本地地区、返回和升井输入，仅为未绘制的地图符号和画布初始化提供空界面对象。原生验证不加载完整美术或列车。物理清点记录地形块的原始句柄、位姿、碰撞组、三角与高度场内容摘要。网格摘要包含所有地形顶点、颜色、法线、岩性属性、索引及四档 LOD 距离。另做 1,300 次换格、负坐标、负零、非整数、越界和非法值测试。

receipt.json 与 underground.json 是同一 Windows 设备、独立无界面 Edge 的原始脱敏全图回执，分别记录地表和地下。自动化通过真实键盘事件和游戏 API 查询检查同一姿态。地表返回时的 27 条角色相对射线只留原值。强制全量枚举仅在普通状态与存档检查之后执行。所有时间都是单次墙钟测量，受场景、顺序及其他负载影响。此处不宣称帧率改善或长期稳定性。未测 Android、真实用户档或长时游玩。

回退时关闭本阶段开关并重新构建。也可按 SHA-256 检查后逆向应用补丁。未改存档格式，无需迁移。
