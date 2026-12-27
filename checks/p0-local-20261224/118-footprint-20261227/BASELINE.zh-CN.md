# P0-118 · 原版高画质反射普查

从 [R8-96](https://github.com/rrfdth2-sys/WindStars/commit/dca786730f968879a06f839a26b68c697d42f74e) 的 853 项授权源、101 项 Web 和 17 项启动运行组件开始。[固定摘要](source.json)与[原版记录](survey.json)按原入口核验。仅隔离试验，不换包，不改地图、物理、正式图、原 D、游记和旧路径。

* [35](https://github.com/rrfdth2-sys/WindStars/blob/f853b82a3d76727992b400f8ae752fe51e89f0f7/checks/p0-local-20261224/35-water/runtime-from-34.patch)判断 Q1 远处站场盒体能否命中 512 × 320 镜面像素中心。[38](https://github.com/rrfdth2-sys/WindStars/blob/a12078d24c8dcf4f10a212395bd40d7fbad86d9d/checks/p0-local-20261224/38-draw/runtime-from-35.patch)复用实例池。
* [59](https://github.com/rrfdth2-sys/WindStars/tree/feature/p0-59-r8-terrain-submit-20261226/checks/p0-local-20261224/59-r8-terrain)独立按相机视锥排序，地形遮挡只用于主相机。[旧遮挡实测](https://github.com/rrfdth2-sys/WindStars/tree/6718e587fc8151fc0d2213e876f1d6ae92705921/checks/p0-local-20261224/96-occlusion-20261227)在 112 记录中称 97，仓库目录实际编号 96。查询当步不可用，井内、反射有误裁反例。本轮不使用深度查询决定提交。
* 当前 sky.ts 在相机高于 0、平距小于 163 米且画质非最低时照常绘制反射。主相机真实右键转动九个方向，原 L0 风语草原 Q2、480 × 300 固定视口、关闭自适应。反射独立 768 × 480，单采样、双线性、边缘夹取、不生成 mip。原水面主绘通过 ANY_SAMPLES_PASSED 的结果只作独立事后观察，仍可能被后绘制的内容盖住。

真实单个采样者含平面 10 三角形及非平支流 3,040 三角形。支流 X 从 256 至 362.377 米，高差 16 米，不能把整张网格当平面。拟要求支流全体严格出主相机后才使用湖面界。草原复看仍有 2,125 次反射，抬头约 0.417 弧度时仍提交 651 次和 1,556,199 个三角形，湖面已在下边界外。向东存在支流入镜风险。表内 cuts 是普通网格按投影纵向上限估计的各行以下数量，未检验全部候选条件，不能计为实际减少量。等待同状态逐像素核验和独立计时。发布 HOLD。
