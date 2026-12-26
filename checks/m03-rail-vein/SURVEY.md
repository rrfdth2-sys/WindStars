# 密殿东廊勘测与原车步行初测

前置提交 `58da0604d8c61fa5e5982dba867d3cbd523bbe5b`。原始 R20 独立源码运行 `m02-dual-entry`，使用真实 Rapier、Adventure 和原乘降回调。初始站台通过合成位置设置一次，登车、下车后才开始步行计数。场景省略依赖模型的外部区域与真实 UI。不能用此结果代表当前 P0 或 M02 联合版。

`route-original.json` 保留 0.78 摇杆原始样本。1,357 个固定步后返回同车再登车成功，原地停车、车主、挡架和零授权断言通过。坡顶第 1,310 号步在中心射线距脚 0.014783 米处有支承，`grounded=false` 一步，`walk.mjs` 严格断言按预期退出 1。此条件保留 HOLD。原站台至 T 线车辆扫掠的胶囊余量最小 0.44958 米，同一 0.8 米要求下站台段 HOLD。廊道侧 Z≤−199.2 的余量最小 1.55892 米。使用单一 T 线轴及半宽 1.145 米计算，不能表示乘降区全部其他构件。原始记录的 maxCrossM 是未赋值占位项，不作为验收依据。

复演时从原始包复制 `source/`、`inputs/` 到隔离根，安装原锁定依赖。将本分支 `5199ac4` 的 `tests/m03-creekwind-host.local.mjs` 和 `tests/m03-jade-link-host.local.mjs` 复制到 `source/tests/`，保留其他源码原状。建立空的 `private/`。在 `source/` 运行以下命令。输出文件须为新建。

```sh
M03_INPUTS="$PWD/../inputs" node ../checks/m03-rail-vein/survey.mjs
M03_INPUTS="$PWD/../inputs" node ../checks/m03-rail-vein/walk.mjs ../private/route-original.json
```

从 `rrfdth2-sys/WindStars@3016d7acefe36c0010bb9dc8c5729e240f1d48e5` 的 `checks/m02/cloud-rail-cartography-20261224/data/` 原样复制 `surface.json` 和 `below.json` 到 `private/`。将已生成的 `survey.json` 留在仓库对照位置，在无输出文件的独立副本根运行 `node checks/m03-rail-vein/clearance.mjs survey`。M04 六区取自 `68fba3883efae8b87afbae7d980cad8742a45209` 的 `checks/m04-ab/manifest.json` 和 `abd-native.json`。均为测绘参考。
