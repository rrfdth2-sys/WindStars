# M04-B ｜ 旱矿岩层

本分支基于 develop@f5043d1。运行依赖是带授权资源的 2026-12-23 恢复目录中 R8 ON 工程。这里仅保留新增代码、接入差异和测量回执。默认关闭。保留原图、旧档、主干、B25、G、交通与水体。0–5.8 m 为 ARCHIVED_NO_GO，挡架保留。封闭 Forge 无通行授权。

## R1 实地复验

R8 ON 复建的 95 个文件共 27,962,788 B，全清单 SHA-256 为 `72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d`。Node 24.24、Three 0.180.0、Rapier 0.17.3、Vite 6.4.6。原生检查还用到 @napi-rs/canvas 和工程中的 esbuild。

原生程序调用实际 mountM02Landscape、WorldCore、scenery、openM02WorldRail 和 Physics.move。只用 CPU 画布、合成内存存储、角色与按钮的最小接口。无 UI 驾驶或 WebGL 成绩。装载后未启用原有远区优化时，共 66,098 个碰撞体、1,414 个刚体。触发原 R8 封闭区优化后再复走，不修改启停规则。未加载浏览器渲染器、原存档或安卓应用。详见 [原生回执](reference.json) 和 [G04 宿主检查](binding.json)。

- 原有矿洞岩壳 960 格，32,046 三角面，1,954 个合法脚点和 158 个阻挡点作为基准。原图行走带 2.23 m。
- 折光大矿厅北壁，世界坐标原点 (−111.85, −9.70, −100.00)，沿 +X 取样。巡矿环线东壁原点 (−89.00, −9.70, −100.94)，沿 +Z 取样。两处均为 L−1。G04 只计算宿主剖面，不把新切口写回地区。
- 检查 E09 的岩石、蕨类和原版 [E10-B 限定用途](https://github.com/rrfdth2-sys/WindStars/blob/f2d695ef7d68a0428661fa8247d57e0a26652a4d/docs/E10B_G07_P2_SOURCE_CHECKPOINT.md)。恢复包的 5 条 E10-B 授权与总表 68 条分别计数。held 项不会由本配方追加，不把挂饰、柱子认作承重梁、桥或升降设施。

## 复验

先设置绝对路径 `RECOVERY` 和尚不存在的独立目录 `FRESH`。仅从本分支根目录启动。

```sh
node checks/m04b/install.mjs "$RECOVERY" "$FRESH"
cd "$FRESH"
node node_modules/typescript/bin/tsc --noEmit
node tests/m04b-forge.mjs "$RECOVERY"
node tools/forge.mjs mine-relief "$RECOVERY/field-habitat-v1/districts.json" studio/examples/m04b-lamina.json ../plan.json
node tests/m04b-native.mjs "$RECOVERY" ../off-native.json off
node tools/m04b-web.mjs "$RECOVERY" ../off-web off
```

所有输出用新路径。移除候选只需退回原 R8 构建。此阶段新外观、浏览器、Android 和签发均为 NOT RUN。
