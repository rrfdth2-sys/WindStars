# B23 回光密道：水线附近岩面与水草（隔离候选）

精确起点 `2142576754003ea47c76735ac68ed9f2026e1978`。处理截图对应的 L−2 **回光密道**，不延伸到旧琉璃暗河、其他矿厅、正式山体。不改 APK。

- 原 `network/rock` 的回光密道实有顶面和外侧墙面增加材质标识；沿用现有矿岩材质，一侧有断续层理、冲蚀色差及水线暗纹，收掉整面发亮的粗模观感。没有将岩面突度当成新的真实碰撞体，**轮廓和可通行空间不变**。
- 复用原 S4 水草造型、流向与实例化。小簇仅生长在旧水底近墙、能量到真实地板且通过空间/水域检查的位置。缩短并降低发光，保留东侧鱼群、蓝萤庭及原水体；原密道的成串装饰光移除，未把水下陆生资产冒充水草。
- 水面、体积、波动、流场、浮力、导航、存档、碰撞没有改动代码。补丁目标是让原场景顺眼，不是更换水体物理或重做底层岩壳。

## 复现

候选 TypeScript 全工程无写出检查通过 134 个入口。固定场景为精确 B23 `.studio-build/production-probe/districts.json`，规范 JSON SHA-256 `928ce5750be753d9886bc13ffe125608511c950004550ea55b5514970ea1b080`。原与候选使用同一可写证据目录，原源码只拷入独立测试脚本；两边使用相同游戏资源：

```sh
CHROMIUM=/path/to/chromium node tests/b23-echo-finish.mjs /path/to/districts.json /path/to/out before
CHROMIUM=/path/to/chromium node tests/b23-echo-finish.mjs /path/to/districts.json /path/to/out after
CHROMIUM=/path/to/chromium WS_WET_STUDY=/path/to/districts.json node tests/s4-dive.mjs
```

原生相机脚本输出同机位水面上/水中两组 PNG，校验 140 个原水域、导航、旧区域恢复、碰撞射线采样和两网格原始缓冲；截图由游戏相机实际渲染，不是连续探索。无跳转潜泳回归另跑，不拿同机位截图代替。真实游戏验收以最终留存成功回执为准；Android 不在本轮。
