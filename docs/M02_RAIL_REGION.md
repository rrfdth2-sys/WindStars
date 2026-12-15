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

## 首段精确线路的只读复核

`e5ed20b` 线路与 `6166eb4` 地面勘测绑定，读取 `6965ad9` 地图投影，不另造场景或改旧世界。现有东草甸、溪风村旧区 ID 不变；本线跨越 x=248 是同一条 L0 轨道和车辆标识，不是传送或新跨区授权。详见[实际数据 L1 回执](../checks/m02-rail-region/exact-survey-atlas.json)。

```sh
node tests/m02-rail-survey-atlas.mjs \
  <e5ed20b 的 creekwind-south.json> <6166eb4 的 creekwind-south-ground.json> \
  <与勘测哈希一致的 districts.json> <6965ad9 世界投影源码目录>
```

- 可选 `runs[].direction: "both"` 只向地图表示地方线上可以有反馈的双向行程；运行时仍检查实体许可、占用和速度。显示已接受的行程时用真实的 `fromM`、`toM`，**不得排序后再传入**，否则西行箭头会指向东。默认方向、边界假设和宿主权限不变。
- 两个车站使用测绘里程，不改原导航锚点，不产生传送权限。用实际终端 pin 做合成扩建负例，不生成真实附加线路，也没有自动通行。实际跨区实载、施工碰撞、旧档读取和 Android 均由之后独立验收。

## 同一条服务显示两区、三站

保持 `m02.creekwind-south` 第 2 版原件、里程、轨段 ID 及车站锚点不变；南田线独立注册为 `m02.village-south`，固定接入已导出的旧东端和新区西端。溪风村西南站由终点变中途站，但其原里程和地图对象不变；南田站使用独立 ID。合并后的地图只绘制一套轨道和一个矿车标记，不再逐区重复绘制。

- `composeRailServiceAtlas(index, [{regionId,runId}, ...])` 只组合已经编译、按顺序明确连接的完整轨段，不添加轨道或授权。原车站和轨迹对象原样复用。重复车站、轨段 ID、同形全段和缺少端口的区域顺序均拒绝。
- `railServicePlan(service, fromCumulativeM, toCumulativeM, gate)` 把宿主已经接受的全程里程切成逐段地图路径，保留西行的负向顺序。跨区必须有最新登记版本、两区真实加载且宿主对该方向明确许可。东行许可不能当成西行许可，也不创建反向物理边；过期、卸载、取消、无授权都不高亮。
- [联合地图静态回执](../checks/m02-rail-region/service-atlas.json)：已验原段 72.336 m，测绘延伸段 19.045 m（接缝复验基于南田第 2 版），两个端口在 [305,20.42,121.15] 精确重合。旧站不漂移，接驳进度复用旧数据；3 个站点、10 个不重复轨段。这里的去程/返程只是已给定的合规投影测试，不是新线路实驾或发行。

```sh
node tests/m02-rail-service-atlas.mjs \
  <4c03537 的原段 route.json> <相符摘要的南田测绘新段 JSON> \
  <原世界地图投影源码目录> <延伸段SHA-256> \
  <本地延伸段几何提交> <私有仓库勘测回执提交>
```

南田数据由勘测回执 `cf5af9e` 的 `fixtureSha256` 绑定；镜像站点地图不重新计算站台或授权。
