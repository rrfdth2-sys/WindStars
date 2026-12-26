# M02 第 48 阶段 · 从主世界乘银岭原车

**同源构建、回退与原生空档启动已核验。** 乘车和生产 Web 验收暂挂起。第一轮乘车进程在 Vite 载入依赖时超时，尚未进入游戏。后续需用同一构建验证站外进站、原车、踏板占用、落座输入、急停和恢复。

本轮只移植客车服务。第 47 阶段用的 R20 演示服、地址、独立存档前缀、空档站台出生和 Service Worker 处理均不进入候选。完整 R8 的入口仍是 `https://appassets.androidplatform.net/index.html`，测试用独立 Chromium 上下文把这个地址的请求映射到私有构建文件，不访问外网。这里只描述 Web 驱动方式。没有生成、安装或签发 Android 包。

## 入口和操作

1. 首次进入从风语草原正常出生。有原 V2 时按原规则复制到 R8 已有的 `windstars.u01-g-m02-unified-copy-v2.` 候选槽。已有候选槽优先。不会读取 47 演示槽来决定出生地点。
2. 沿原世界到达银岭换乘站 `m02.ridge-tide.exchange`，从站外一侧的七级坡道上台。原站标为 `m02.silver-ridge.a`。距站较远时面板隐藏，未站稳时不可召车。不要走向另一处岩台北站的站牌。
3. 确认矿车在储车位、客车在原东端且两车制动后，点 **召唤客车**。留在干燥站台，等原车停稳，放下踏板。按摇杆提示走入过道，再到后排窗座旁落座。观景模式可切换车外视角。
4. 驶往东端后只能原车返回。回到银岭、车停稳并完成解锁后起身。对准门口走出车厢，离开踏板和胶囊占位范围再收板。可重新开门回同一辆车，也能沿坡道离站继续探索。
5. 选择客车后，本次加载的换乘站只显示客车操作。矿车原有召车流程保留在选择前。重新加载世界后恢复原服务选择，绝不把正在行驶的车或未释放的座位存成出生点。**重置车次** 会重新加载世界，不保证重载位置在站台。

## 输入与回退

- 沿用 [M02-47](../47-RESULT.zh-CN.md) 的八文件差分作为定位依据。构建器根据清单选取车厢、踏板、坐席、视角和行车所需的源文件，并用 [48-port.patch](48-port.patch) 对接 R8 的唯一宿主。站台两个选项共用同一组车辆和一个调度台。切换后移除原面板，物理仍由原游戏推进。
- [C03 c8c6189](https://github.com/rrfdth2-sys/WindStars/tree/c8c61898c7af9cd48c63b5fa64318d73b519f88a/checks/cloud-c03-world-motion-20261224) 的 `input-ownership.patch` 在构建前应用。没有叠加另一份 `release-ownership`，没有更换角色。C03 新控制布局与车厢面板并存仍须复核。
- [P0-54](https://github.com/rrfdth2-sys/WindStars/tree/7d86e346ab0953e0c5cb0c9dd1a5775e5a52a736/checks/p0-local-20261224/54-r8) 和 [P0-55](https://github.com/rrfdth2-sys/WindStars/tree/f5d454bc5481c2fcc1abbd7da3e1cc658c7d148d/checks/p0-local-20261224/55-r8) 提供完整 R8 恢复链与独立准备脚本。原 829 文件摘要为 `5fcf8b23357958b9d89dd1c897358a4b7b6500cf6c1c034c9e6e21048f075381`。另核对地形、植被、封闭回程、升降机、角色、原 Web 和原回执。未使用 P0-49 重造源码。
- [唯一开关清单](inputs.mjs) 包含 P0-55 的 12 个开关、R8 的既有能力和本次的 `VITE_WS_PRIVATE_M02_R8_COACH`。不串联不同的旧 Web 构建包装器。关闭采用同批重建的原 P0-55 独立源码和 Web，客车与 C03 输入补丁一起退出。切回原始 R8 或保留的原 A 可退出整个试验。切换版本不会要求清空原进度。

## 复核与边界

运行 [review-build.mjs](review-build.mjs) 可离线检查本分支的补丁、开关和构建记录。私有实跑要用上面的固定输入。Node v24.24.0、TypeScript 5.9.3、Three 0.180.0、Rapier 0.17.3、Vite 6.4.6，其他版本见 [source.json](source.json)。原干净 R8 装好依赖，P0 检出保留同级的 `54-r8` 和 `54-retirement`。C03 检出包含原始输入补丁和 `tests/c03-world-motion`。另备同源合成测试种子。下列 `SEED` 只接受 SHA-256 为 `c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0` 的合成文件。工作目录不存在且父目录已存在，位于所有输入目录之外。

```sh
set -eu
umask 077
M=checks/m02/local-m02-train-ux-20261224/48-r8
node "$M/review-build.mjs"
node "$M/prepare.mjs" "$R8" "$P0/checks/p0-local-20261224/55-r8" "$C03" "$REC" "$WORK"
node "$M/build.mjs" "$WORK" "$REC" coach
WS_PRIVATE_M02_COACH=1 VITE_WS_PRIVATE_M02_R8_COACH=1 VITE_WS_PRIVATE_FORGE_COLD_COHORT=1 \
 VITE_WS_PRIVATE_M02_WALK_CLIMB=1 VITE_WS_PRIVATE_P0_FORGE_55=0 WS_M02_UNIFIED_YARD_SEAT_OPTIN=0 \
 node "$M/build.mjs" "$WORK" "$REC" p55
node "$M/native.mjs" survey "$WORK" "$C03" "$REC" "$SEED" "$WORK/survey"
```

[客车构建](web-coach.json) 两次生成相同的 97 文件清单与构建回执。[关闭版](web-p55.json) 回到 P0-55 的原清单和回执。两版各 70 个固定资源与原 R8 逐文件相同，分别通过类型检查、30 个 V2 作用域用例和 6 个读档前入口拒绝。两种源码差分均在独立目录反向应用并核回 P0-55。没有在同一棵源码里用单个环境变量宣称输入补丁也随之消失。

| 版本 | Web 字节数 | 文件清单 SHA-256 |
|---|---:|---|
| P0-55 | 28,005,000 | `d98219aad4f1f38e98439a5e646c9cdf4c5ee6d9b82e7b1615059e9a861e0eb4` |
| P0-55 ＋ M02-48 | 28,023,565 | `67caf48aa6a07f92c6d3628ac1b773169acc1e5e340050d7a00a187f29ef151a` |

[原生空档](native-survey.json) 在模拟 DOM 和原生游戏控制下，挂载原地形、植被、聚落、主角、三条服务和封闭设施。角色在原风语草原出生，24 步后已接地，距换乘站中心 322.090 米，站内控件隐藏。五辆车、两台升降机、两个有效挡架和 106 个活动 Forge 碰撞体。另从该世界的 `locate` 生成距站中心 13.103 米的站外合成 V2 位置，只供后续独立进程使用。主游戏没有注入合成起点。

本分支保留原固定地图、B25、原 G、原 A 和 PR #1–6。新轨 0 m，0–5.8 m NO-GO 禁入段和封闭 1,040.45 m Forge 不授予公共路权。没有改动站牌或服务归属。S12 接地、真实用户进度、Windows 硬件、人工观感、Android、APK 和签发均未测。私有恢复目录、构建产物、角色资产、存档、浏览器数据和完整轨迹均不得随本分支上传。
