# S6-B · 西线干廊连续岩面 / V2 审图

这是 `feature/s6b-underground-world` 上的第二轮西线独立样板。首轮封存远端
`65d814ea82b859d28720ca26e2e8c77d75ec8131` 及其 ZIP 不变。本轮不启用正式图，
不修改未经审批的 L-2、竖井、水区、存档、更新协议或 APK。

## 改了什么

首轮实录抬头时看成粗模的蓝色大面不是洞顶。原 `s4/lake-and-river` 水面在
(y≈0)，从西线洞里会抢在 (y=1) 的封闭原岩顶前画进屏幕。实际镜头射线依次
命中水面 7.617 m、旧岩顶 8.687 m。在已封闭、已测量的西线 (d=74…108) m 区间
按原三角面对应的屋顶宽度去掉这类穿帮像素。只在该试样选中连续岩面时、只在西线
干洞内向上的遮挡角度生效。不是把湖全局设透明，不移除真实溪流、浅溪入池口、
水量、上下压力、流速或水碰撞。

使用星图工坊原工程数据的 `caveStudy.westRim: "laminated-v1"` 比较初版与这一版。
岩壁和顶沿同一世界坐标叠层：折线石板、压碎带、尺度不等的岩面和相邻截面共同过渡，
原有三维洞形保留。相同种子与坐标确定相同层理。块状浮凸是光照法线，不内挤走廊，不
改属性、网格、碰撞或原合法落脚点。保留有意保留的蓝柱、木梁、轨道、遗迹门边和瀑帘；
不把硬直的人造形体混进石头，也不把地板和湿润低岸蒙成新材质。调用原有经审核 E09
出露岩块的实例；复制石头材质而不复制资产、运行时或碰撞。默认选择 `none`，未加新模型。

## 如何复现

```sh
npm ci
mkdir -p .studio-build/rim
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-west-rim-recipe.json .studio-build/rim/project.json
node tools/forge.mjs generate .studio-build/rim/project.json .studio-build/rim/compiled
npm run test:forge
node tests/s6b-west-ui.mjs .studio-build/rim/project.json
node tests/s6b-west-rim.mjs /path/to/initial-west-checkout /path/to/initial-west-districts.json .studio-build/rim/compiled/districts.json .studio-build/rim/replay.json
WS_CAMERA_PLAN=studio/examples/s6b-west-rim-views.json node tests/s6-cameras.mjs .studio-build/rim/project.json rim-review
WS_CAPTURE_FIXED_T=1 WS_CAPTURE_WATER=1 WS_CAMERA_PLAN=studio/examples/s6b-west-water-views.json node tests/s6-cameras.mjs .studio-build/rim/project.json water-review
WS_WET_STUDY=.studio-build/rim/compiled/districts.json node tests/s4-dive.mjs
```

Chromium、画面截图和色彩比较的依赖与西线首轮一致（参见 [西线原地门禁](S6B_WEST_REFERENCE.md)）。
用 `WS_CAMERA_PLAN` 的绝对路径在首轮 checkout 复用相机计划。新旧各拍仰视、左壁、右壁、
入口和北喉五张真实运行帧；同时从同一组固定镜头拍上湖面、下湖面、东支路水下、原干坡。
画面无人工后期填色；动态水、角色动画不承诺像素级完全相同。用于审图的是仰视、左、
右的原生截图，不是离线模型画的概念图。界面通过「打开西线连续岩面」进入，单按
「查看初版岩面」可不改坐标切换。试走始终隔离。实际 2 次角色水路回环用主游戏体，
包括原来的南部湖、帘下潜水、东支路到蓝萤庭和地面回程。

规范区块 SHA-256 `d35c5efb0230ec5716c307c3d48e4824490692d689c2a1b5be94b0afd098302c`；
V1 `4733dae48ba5e6d8c95f595e7d91c0b3c2f610c528630f0d2a0e9af6d1dd111f`。
独立渲染/碰撞对照 [西线基准](../checks/s6b/west-rim-baseline.json)：
地板和顶 1,507 点、侧面 6,576 条射线、30,825 水面/水域/流速采样（6,588 湿点）
与初版逐项一致，镜面划分、地图标识与站点候位身份也相同。对照模式关闭饰面时，原
顶/墙网格、Rapier 原碰撞三角面等二进制摘要一致。真机和触屏手动试玩未代用户主观验收。

运行环境为无真实 GPU 的 SwiftShader。下版本是否对原岩轮廓做更激进的雕刻（特别是近景
剪影和隔开人造接缝），须先评审该轮真实帧并保留每个原脚点；本轮不为提前解决这个问题
自动迁移、扩大作用区或推送进常规游戏。下一现有干段仍暂停。
