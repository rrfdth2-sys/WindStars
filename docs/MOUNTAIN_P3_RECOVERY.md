# P3 山体试验断点恢复

范围：独立工坊山体小试，基线 `a6e7134`。不改生产地图、APK、存档机制或素材准入。

## 折返道路外侧横坡

保留原 6,591 步工程作对照，在同样的 Forge 工程副本中只在警告点增加一道 4 米半径局部整坡笔刷；路线及洞道设计未改。编译由 1 个 CROSS_SLOPE 警告降为 0，保留真实物理检查提示。浏览器独立启动对照与修正版，实际世界使用原 Three/Rapier 地形，四个横断面九点（含路外 0.4 米）各采样 36 处，在抽样区最大外侧落差由 2.035 米降至 0.055 米，修正版 36/36 可站立，两次隔离验证均未碰原槽哨兵。未把站立探测当作整条道路肩连续通行，也未重跑全部 6,591 步。

```sh
node tools/forge.mjs generate studio/examples/mountain-cross-slope-lab.json .studio-build/cross-slope
CHROMIUM=/path/to/chromium node tests/mountain-cross-slope-lab.mjs checks/mountain-volume-lab/cross-slope-receipt.json
```

同 XZ 叠洞负例在实际宿主确认阻塞：同投影两条等高廊道，楼层相距 12 米；交换注册次序，首条取得三处原生落脚碰撞与楼层识别，后条三处均无对齐地板、无对应楼层。不能将该技术限制称为叠洞测试通过。复现：`CHROMIUM=/path/to/chromium node tests/mountain-same-xz-blocker.mjs checks/mountain-volume-lab/same-xz-blocker-receipt.json`。Android 和正式山体施工均为 NOT RUN。

## 室外实体石阶与贴壁栈道缩尺验证

- 室外阶梯以 8 个 16 cm 高真实实体踏步构成，非斜坡代理；土坡入口和上平台均为同一隔离 Three/Rapier 实景。24/24 台阶落脚点渲染/碰撞吻合和可站。现有按键控制上 78、下 73 个 60 Hz 固定步，着地高度 9.2921/8.0122 米，最大逐步竖向位移 0.0873 米，无飞行/游泳，原槽哨兵不变。一次停点过深的旧试验未满足着地阈值；提前结束按键、稳定观察后才通过。不是正式石阶素材准入，也不是 Forge 石阶工具。
- 贴壁以柱间无落地桥墩的缩样验证：一侧墙体、贯入三个实几何斜撑、实桥面与外侧护栏。三处墙面探针一致约 0.1600 米；15/15 实测可通行带（角色脚心横向 −0.8 至 +0.8 米）可站，另 10 个贴墙/护栏原始几何边缘探针故意被角色胶囊净宽门禁拒绝；不要把桥面名义宽度当可通行宽。现有按键来回 105/109 步均着地，最低 9.9115 米，无飞行/游泳。本试验是试验台几何，尚未验天然岩壁安装、现有 Forge 路线资源、锚点设施或正式山路。
- 复验：`CHROMIUM=/path/to/chromium node tests/mountain-outdoor-stairs-lab.mjs checks/mountain-volume-lab/outdoor-stairs-receipt.json` 与 `CHROMIUM=/path/to/chromium node tests/mountain-wall-cantilever-lab.mjs checks/mountain-volume-lab/wall-cantilever-receipt.json`。两个检查点都不修改任何生产代码。



- 叠洞不能只把二维键换成字符串。先在测试侧设计每个 XZ 柱容纳排序的非重叠竖向区间，兼容旧 `cellAt` 默认语义；再核对 `underground` 的 y 选择、洞壳侧壁邻居的区间交集、开放坡口、天井和水体。要有两种注册顺序都能保留上下层、俯视不打通中隔岩、各自稳定 ID 与原档重载四项正回归。正式世界仍用错位替代，直到该能力单独过门。
- 贴壁栈道只把靠墙构件接触、外缘净宽、前后落脚和桥下无暗柱当作隔离测量项目。实施到天然岩壁时，先沿原游戏 collider 测得锚点，不从视觉贴图推测，另测进出坡差、护栏净宽、坡侧落差及天然岩坡接缝。
