# P0 第 11 阶段 · 旧档位置通过验证后提前分格

默认关闭。仅设置 `VITE_WS_PRIVATE_P0_RESTORE_CELLS=1` 且已启用受限封闭区分格时，在原 World.restore 成功、预览边界通过后，进入原 Game.warp 前执行一次分格。Physics.warp 的目标、站立检查和原生固定步保持原样。未通过恢复的路径不执行提前分格。后续保存前的区域、层级和偏移上限保护不变。

- 潮汐地下站台的合成 V2 旧档，完整入口单次启动 114.356 → 17.833 秒。恢复段 81,573.5 → 1,796.5 毫秒，其中原有落位求解一次，81,526.1 → 1,668.1 毫秒。下一物理步 16,498.6 → 28.9 毫秒。分格的原生索引刷新从恢复后移到恢复段内，该段刷新 2 → 3 次，至采样帧总计均为 138 次，物理步均为 26。
- 两版真实落点、旧档副本位置、81 条射线、66,229 个碰撞体和启用位清单一致。普通首帧分格内 5,816 个物理常驻，完整库存含原两端挡架，无新增权限。各绘制 97 次、472,873 个三角。
- 无保存位置的草地入口仍在最后正常分格，首帧 25 次物理步和 137 次刷新相同。D/A 跨界往返，两版初帧 81 条及返程 54 条固定射线同值。松键后 60 步均落地，脚底间距分别为 0.021037 和 0.021470 米。两种入口各 8 个合成旧键未改。默认及显式关闭与原版一致。

## 复现和边界

从独立 Windows 快照依次重放到第十阶段后再应用本补丁。对照使用第十阶段的功能组合，候选只提前分格。为减少高负载全图启动，先重建对照并核对全部 93 个文件清单的 SHA-256 与真实历史 pages-b 完全相同，再复用它的原始审计回执。脚本严格核对浏览器版本、探针和合成旧档脚本哈希，按构建模式选取同一对照，旧日志原始哈希都保留。独立重放可在空闲且同版的干净副本内重新采集两版。

~~~text
node node_modules/typescript/bin/tsc --noEmit --pretty false --incremental false
node tests/p0-build.mjs restore-default default
node tests/p0-build.mjs restore-off off
node tests/p0-build.mjs restore-a pages audit
node tests/p0-build.mjs restore-b restore audit
node tests/p0-build.mjs restore-clean restore
node tests/p0-web.mjs tide-pair audit restore-a/tide/0 restore-b/tide/0
node tests/p0-ground-compare.mjs tide-pair
node tests/p0-web.mjs meadow-pair settle restore-a/meadow/0 restore-b/meadow/0
node tests/p0-ground-compare.mjs meadow-pair
~~~

receipt.json 为地下恢复，crossing.json 为地表跨界。面板未运行，时间为带审计的单次墙钟，与稳定帧率分开。初始移动、图形驱动缓存、系统竞争等会影响启动时间。两版只使用各自的私有离线浏览器上下文与合成键，未访问用户真实进度。此处未测试拒绝落位、重载、Android 或长期稳定性。回退时关闭本阶段开关重建，或先检查 SHA-256 再逆向应用。
