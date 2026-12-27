# P0-98 · 69 版井塔固定箱体

**独立实验，默认关，保留原版 69 和发布 HOLD。** 研究范围是 m02.ridge-tide 的固定升降井架。仅使用已有授权输入，不改轨道、地形、灯、车辆、联锁、碰撞或动力学。

[原版 69](https://github.com/rrfdth2-sys/WindStars/commit/f9ce431b961a466cb44cfa655973a391966fcc55) 的 [输入核验](inputs.json) 覆盖 849 个源文件、100 个 Web 文件、70 个固定文件、17 个运行组件、34 项标志、启动器和依赖。原 play.mjs --verify 通过。未复制场景，未归档资源、贴图或私有代码树。

## 先核对装配与原始实绘

[原始普查和分组证据](https://github.com/rrfdth2-sys/WindStars/tree/6718e587fc8151fc0d2213e876f1d6ae92705921/checks/p0-local-20261224/96-occlusion-20261227) 的 census 和 control 两份原始记录由 [survey.py](survey.py) 在解压、校验 SHA-256 后，以首帧场景遍历序号和实际绘制次序连接。[抽取的逐件序号和材质表](survey.json) 可复算。只取绘制信息，未再测遮挡。

- m02-shaft-entry.ts 创建根，m02-loaded-lift-device.ts 调用 mountRailLift。rail-lift-view.ts 用同一单位箱和按颜色缓存的 Lambert 材质，把固定塔件直接装到 structure。移动平台、前后门和配重挂在子组内。直接相连的绳弧、轮和伸缩绳也须排除。另一个独立机构组仍由 m02-loaded-lift-mechanics.ts 驱动。
- 两个相机都实绘 274 个固定箱，每个 12 个三角面，几何号同为 743，材质号 281 至 285 分别有 8、60、34、28、144 件。阴影通道没有这些物件。另有 14 个与固定件共用材质的非目标物，禁止按材质整组替换。
- 保留原版逐物体视锥、排序、组顺序和材质顺序。只研究各相机原不透明队列中连续、同材质且同局部 8 米高度区间的固定件。跨多层长件和落单件保留。阶段一尚无任何运行时收益结论。
