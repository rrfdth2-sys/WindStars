# M02 · 潮汐南廊至星泉密殿跨点

初始断点 `c564bb141a0e1708a35d1e9ea0610a753159f607`：地下 L−2 已验潮汐南廊线 14m、2 站，两端封闭。保留该线、原碰撞、原地宫地形和存档身份；没有新增孤线、没有制造铁路邻接，也没有签发 APK。

优先勘测西向密殿东廊和沉星阶道支向，验证真实图层、原脚路、原结构和 S4 水体。

- **西端**：原西端车需比旧时可驾驶区继续前移，其真实保守车头包络会进祭场前岔的原保护圈。尝试改在旧站中心朝西延伸但保留原站后，实际搜索只推进约 0.45m 即遇原岔保护，尚未进入可到达的跨区铁路。两个不同路基宽度都没有绕开。
- **东端**：加长时包络进入琉璃暗河的保留地宫片区。不能因当前探针未命中水面就把它当成可铺干台地。现有水域、片区边界和原功能全部不动。
- **可重新勘测的方案**：在 6m 最小弯半径与旧路保留约束的 12 组限域计算中，未找到正例，不代表地下永远无法连通。放宽旧岔保护和原行人通道两条门禁后，得到约 22.05m 通密殿廊的几何对照；它不是合格路线。架空跨旧路若按 2.10m 净空及约 .22m 结构深度预筛，现西站到旧岔中心的 5.58m 在 16% 限坡下只能升高约 .89m。后续需单独测纵向改线或受控平交、或不碰旧走廊的独立隧道，不能据此推断完成。
- **本轮已落实的替代**：用现 Forge 与旧路网、地图及历史稳定 ID 做可回退的实地步行跨点。同一隔离候选中，西廊经祭场前岔、密殿东廊和密殿东侧到星泉密殿；地面不是传送或隐藏连接。靠原站的一块西向指示牌明确提示“铁路未接通”。此牌为离开步行线的无碰撞装饰，无新增地形、支护或铁路身体。
- `m02.tide-west.foot-transfer` 不是轨网边；真实西站原端口指纹、区域版本、1.06m 轨距、L−2 图层和历史星泉密殿锚须匹配。只有旧干路段被引用，无越过缺失节点。即使宿主声称可放行也不会出现新区铁路后继。对真实地质施工与列车通行仍保留门槛。

## 复跑

```sh
node_modules/.bin/tsc --noEmit
node tools/m02-tide-links-survey.mjs "$FIELD" .studio-build/tide-connection/survey.json
node tests/m02-tide-transfer-contract.mjs "$FIELD/districts.json"
WS_M02_TIDE_FOOT_LINK=1 WS_M02_UPLAND=1 WS_M02_THROUGH=1 WS_M02_DUAL=1 \
 node tools/m02-world-preview.mjs "$FIELD" .studio-build/tide-connection/web
WS_M02_TIDE_FOOT_LINK=1 WS_M02_UPLAND_TEST=tide-ledge WS_M02_DUAL_TEST=jade WS_M02_THROUGH=1 \
 CHROMIUM_BIN=/path/to/chromium node tests/m02-world-ride.mjs .studio-build/tide-connection/web \
 "$FIELD/districts.json" .studio-build/tide-connection/walk
```

原西站外侧陆地与旧西廊衔接已在初始潮汐南廊实驾回执验证；本次新增验证原干路往返和原站上下车，不重复对既有无变化轨道做全线试验。轨距、保护地质、水系和冻结版 B25 均不改变。真机和正规包 NOT RUN。
