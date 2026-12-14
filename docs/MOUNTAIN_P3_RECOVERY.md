# P3 山体试验断点恢复

范围：独立工坊山体小试，基线 `a6e7134`。不改生产地图、APK、存档机制或素材准入。

## 折返道路外侧横坡

保留原 6,591 步工程作对照，在同样的 Forge 工程副本中只在警告点增加一道 4 米半径局部整坡笔刷；路线及洞道设计未改。编译由 1 个 CROSS_SLOPE 警告降为 0，保留真实物理检查提示。浏览器独立启动对照与修正版，实际世界使用原 Three/Rapier 地形，四个横断面九点（含路外 0.4 米）各采样 36 处，在抽样区最大外侧落差由 2.035 米降至 0.055 米，修正版 36/36 可站立，两次隔离验证均未碰原槽哨兵。未把站立探测当作整条道路肩连续通行，也未重跑全部 6,591 步。

```sh
node tools/forge.mjs generate studio/examples/mountain-cross-slope-lab.json .studio-build/cross-slope
CHROMIUM=/path/to/chromium node tests/mountain-cross-slope-lab.mjs checks/mountain-volume-lab/cross-slope-receipt.json
```

同 XZ 叠洞负例在实际宿主确认阻塞：同投影两条等高廊道，楼层相距 12 米；交换注册次序，首条取得三处原生落脚碰撞与楼层识别，后条三处均无对齐地板、无对应楼层。不能将该技术限制称为叠洞测试通过。复现：`CHROMIUM=/path/to/chromium node tests/mountain-same-xz-blocker.mjs checks/mountain-volume-lab/same-xz-blocker-receipt.json`。室外石阶仍在执行，尚未合并到第一个检查点。真正的贴壁栈道、Android 和正式山体施工此次检查点均为 NOT RUN。
