# 风与群星之境 0.3.1 · 五层探索验收

2026-12-13，feature/s2-strata，游戏代码 11d589c，基座 88113ee。S2 本次交付为阶段可玩版本。现有地图、世界 ID、存档格式 2、内容协议 1 与七站发现 ID 继续使用。

## 实测

| 项目 | 命令与证据 | 结果 |
| --- | --- | --- |
| 键盘贯通 | STRATA=1 node tests/journey.mjs · [日志](strata/final-journey.txt) | PASS。空白存档从出生点出发，不调用 warp，不预设任务、体力或坐标。茶棚、月门、花径、矿道、晶厅、潜水穿石幕、密殿、回地表、渡风台、山巅、云栈、悬桥、星庭。七站均站稳 |
| 水下与碰撞 | node tests/depths.mjs · [日志](strata/depths.txt) | PASS。先定位到门外再实际行走与游泳。石幕两侧表游分别停在 Z −166.49 与 −169.51，潜过后可上浮、离水和返程 |
| 同坐标与分层 | node tests/strata.mjs · [日志](strata/strata.txt) | PASS。9 个永久落点通过站立与错层拒绝检查。X −144、Z −90 分别到林脊 10.81 m、辉晶洞窟 −9.69 m、银霄台 109.01 m。星图自动定位、手动五层切换、回到当前层和跨层传送均通过 |
| 存档与扩展 | 同上 | PASS。旧版格式 2 测试存档继承星光、开门与发现记录。进入听风楼并登楼、二层重载。在晶厅通过文件选择器安装月脉双庭，重载不掉层。银霄台、密殿和湖水中重载通过。卸载后永久地点与扩展访问记录保留 |
| 云舟与栈道 | node tests/ferry.mjs · [日志](strata/final-ferry.txt)；node tests/berths.mjs · [日志](strata/berths.txt) | PASS。走上平台后触摸交互，角色静止时水平位移约 ±20.4 m，升降 ±12 m。双向上下船、中途保存、重载到高侧安全泊位、召回及返航通过 |
| 键鼠与触控 | STRATA=1 FAST=1 npm test · [桌面](strata/desktop.txt)；MOBILE=1 FAST=1 npm test · [触控](strata/mobile.txt) | PASS。桌面 41 项、触屏模拟 7 项。包含走桥、收集、传送、碰撞、技能及摄影 |
| 资产 | node tests/scenery-data.mjs · [网格](strata/geometry.txt)；node tests/collection.mjs · [渲染](strata/styles.txt) | PASS。15 款网格、15 张内嵌纹理、49,971 个顶点，检查法线与数值。4,395 为实例绘制记录，含材质分片与 LOD，并非独立物件数。检查村庄、草原、森林、地下和高空画面 |
| 打包 | npm run build、npm run packs、npm run test:protocol、npm run test:remote · [清单](strata/packs.txt) · [协议](strata/protocol.txt) · [下载](strata/remote.txt) | PASS。20 项协议检查。签名目录、Range 续传与篡改拒绝通过。既有三个包相对 88113ee 内容未变。Vite 提示分块大于 500 kB |
| Android | android/build.sh、apksigner、zipalign · [签名](strata/android.txt) · [证书](strata/signature.txt) · [包内资源](strata/assets-check.txt) | PASS。包名 art.windstars.realm，版本码 5，签名 v2/v3。证书与上一阶段一致。21 个运行文件在 APK、Web ZIP 和 dist 之间逐字节相同 |
| 断网 | STRATA=1 npm run test:offline · [日志](strata/offline.txt) | PASS。生产版首次启动并缓存后，浏览器断网重载、导入月脉双庭、重载保持两处入口、卸载并回到永久地图。之后仅更新许可说明并重新打包，复核 JS 哈希不变 |

## 复核与限制

- 实测采用 Chromium + Playwright、WebGL 2 和 SwiftShader。移动触屏为模拟，未测 Android 真机安装、旧 APK 覆盖升级、真机 GPU 性能、帧率、发热、音效听感与长时间稳定性。固定 60 Hz 模拟步用于验证输入和物理，并非实测帧率。
- 分阶段记录。分层 UI、旧格式、扩展、湖水和泊位重载在本轮较早提交上运行。全图换模后重新运行键盘贯通、双向渡船、桌面和触摸、资产及实景检查。截图测试可使用定位，和无传送连续测试分开。站立点与坐标检查覆盖已列位置，未遍历每个山坡。
- 修复记录包括船缘卡住、门廊落点偏低、矿口植被遮镜、远景穿入密殿。桥面首轮截图将测试角色直接放到下方地形，改用步行过桥拍摄。新模型及授权见 [资产说明](../docs/SCENERY.md)。
- 月脉双庭 0.3.1 是该包首版。卸载即可回到永久地图，不能在此包内回到不存在的旧版本。既有云港双版本回退证据见 [七站基座](s2.md)。旧核心不能读取新地层落点。保留升级前导出的备份，安卓不支持较低版本码直接覆盖。
