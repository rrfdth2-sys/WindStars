# P0-91 · 草原视角提交的非铁路固定矿灯

**仅作隔离验证，继续使用 [R8-69](https://github.com/rrfdth2-sys/WindStars/commit/f9ce431b961a466cb44cfa655973a391966fcc55)。** 云端 Chromium 158，ANGLE SwiftShader。没有 Windows、独显或安卓测量。

## 原入口选型

[原 69 源与构建收据](../69-r8/web-coach.json) · [本地复核](inputs.json) · [启动记录](survey.guard.jsonl) · [逐次原始数据](survey.raw.json) · [复算](selection.json)

先读 [84 实机记录](https://github.com/rrfdth2-sys/WindStars/blob/e8f9bc04e36b806fb9e455f2721cc722826b6e4d/checks/p0-local-20261224/84-render-rx7700s-20261227/README.zh-CN.md)、[88 原入口普查](https://github.com/rrfdth2-sys/WindStars/blob/e7c6bec6b39d12232b072e40679e29e3bef29ae6/checks/p0-local-20261224/88-render-20261227/census.json) 及 [64 分组](https://github.com/rrfdth2-sys/WindStars/blob/9a4745ef343bd4079bf71cbd74f24725e3195b7f/checks/p0-local-20261224/64-r8/selection.json)。84 的 204 个站立间隔合计 9.5154 FPS，第一轮提交均值 40.69 ms。88 的灯组为 192 次绘制、41,400 个三角面。未把旧样本纳入新统计。沿用 88 的 app.mjs 和仅保留空档路径的帧观察器。没有复用旧候选。

原 play.mjs → openWorld → 离线 index.html，独立空白资料。1280 × 720，DPR 1，Q1，时刻 10:21，晴。只用菜单固定设置。原世界有 14,663 个节点及 2,595 个直接子节点。挂接 Three 的 renderBufferDirect，按 info.render 的实际增量计数，阴影从主相机中拆出。复算命令为 `python3 -B survey.py`。raw 文件是逐项 JSON 的无损 zlib + Base64，按记录的长度与 SHA-256 校验。对象编号是该帧的场景先序，几何、材质号为对象引用首次出现的序号。数值表仅为筛选而排除 m02 前缀及 p0-59 池，不能用名称直接认定其他根都是静态景观。启动时最后一次 CPU 读取与上次计数间隔为零，100% 是旧守卫分母保护的无效瞬时读数。启动门槛取此前连续 3 个 3 秒区间，无浏览器标记及近期同机重测日志。

|实绘|全部提交|固定矿灯|灯具实例|灯具三角面|
|---|---:|---:|---:|---:|
|主相机|2,258|96|1,150|20,700|
|反射|2,098|96|1,150|20,700|
|阴影|163|0|0|0|

合计 4,519 次与 5,598,671 个三角面，均与游戏原计数吻合。灯位在矿廊内，草原地表相机确实提交这些物件，统计没有证明它们被遮挡。src/cartography/excavation.ts、galleries.ts 通过 miner-lanterns.ts 在原场景挂接 28 个 28 米网格组，含 129 盏装饰灯、1,290 个实例。原逻辑只在组内实例化。每个相机有 24 个组进入实际绘制，灯架盒、底座圆柱、灯罩和带颜色玻璃分别为 24 次。同色金属的三种几何保持分离。同场景透明精灵、会转动的索道齿轮和有风动、视距或遮挡逻辑的树冠均不作为候选。未改矿廊、轨道、调查地图、灯光或碰撞。

第一阶段只确认选型，尚无候选实测，发布 HOLD。
