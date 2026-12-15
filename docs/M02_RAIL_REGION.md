# M02-04 · 区域铁路接驳合同 V1

这是 Forge 区域增量登记能力，不是世界铁路发行、现有地图施工或 QA9/QA10 修改。合成演示不代表溪风村或旧矿区的位置。

## 数据来源与边界

- `windstars.rail.region.v1`：`world=windstars`、米制 XYZ、北为 −Z，沿用游戏五层 ID。地区、轨段、站点、线路、设备、端口和资源使用稳定 ID；`revision` 为正整数。
- 轨段直接复用 QA9 `RailEdge` 和 `compileFixedRailLane`。每个区域保留原有数据、Atlas 位置、采样与 ID，不合并或重命名老对象。站点只是实轨里程处的信息标志，不会开放地图传送。
- `surveyRailRegion` 从现有轨道端点推导端口位置、切向量、层级、轨距与 SHA-256；指纹同时绑定版本和导出端所在轨道几何。用 `railPortPin` 提取四项引用写入另一新区域的 `links`。两侧必须都主动导出实际端口；不按地理距离自动配线。
- 单向出端只对接同层、同轨距的入端；延用 QA9 接缝门槛（小于 1 mm、切向点积大于 0.99985）。同一物理端口只能有一条连接，不能默认绕过道岔或变成双向。要返程请显式注册真实反向线路。跨层设备只注册锚点、类型与资源引用，由现有机械宿主单独验收；本合同不授予设备状态或跨层通行。
- `railRegionLoadPlan` 给现有加载器提供区域与跨区邻接依赖，资源 ID 不代表素材入库或已加载。`railBoundarySuccessors` 默认不返回通行边；只在两个地区真实就绪，且当前发布代次、索引指纹、下游/机构权限均被宿主明确确认时，才返回可交给现有导航的接驳信息。卸载重挂同一内容也会失效旧授权。

## 登记、回退和复验

```sh
npm run forge -- rail studio/examples/m02-rail-regional-batch.json
node tests/m02-rail-region.mjs
CHROMIUM=/path/to/chromium node tests/m02-rail-region-browser.mjs
```

批次按依赖顺序登记。发布前可用 `railRegistry` 预检候选并原子替换内存快照：缺失、过期、错误或并发抢占时不改变旧快照；仅编译新地区，复用既有地区和 Atlas 对象。撤回独立区域后恢复旧内容散列；如另一已挂载地区仍引用它，拒绝撤回，先处理依赖。不改存档协议、内容包协议、资源文件或任何签名。

- [合成区域 Forge 回执](../checks/m02-rail-region/fixture.json)：两地区，0 mm 几何接缝，1.06 m 轨距；未挂载、未开权限。
- [L1 回执](../checks/m02-rail-region/contract.json)：新旧连接、版本/指纹/几何/并发/授权负例、回退、原 QA9 路网、V01 编译产物和两种合成旧存档字节不变。
- [浏览器合同回执](../checks/m02-rail-region/browser-contract.json)：Node Forge 与 Chromium WebCrypto 的区域和端口指纹逐项一致。哈希绑定原始几何而非解析器浮点截面；实际接缝仍以采样验证。不是 Android 或游戏运行测试。
- 基座：`5ba4fdffc9c5510cefe564d538ff3281af0eb0a2`。QA10 `59e3267` 的空转盘呼叫未改变该几何合同；本分支不接管它。
- 下一步由首段实景候选提供真实可建端口及加载生命周期，再由既有运行时正向验证跨区进入、倒车/折返、阻挡与卸载后的旧权限。实际跨区游戏、碰撞、Android、安装包：NOT RUN。
