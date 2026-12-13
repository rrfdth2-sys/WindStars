# 0.3.2 风车花坡与月脉浅河

本轮从 88113ee 的后继 c56c25f 继续，分支为 feature/layered-world-visuals。版本码 6 对应 0c01d18，最终版本码 7 对应 bd4e509，PR [#6](https://github.com/rrfdth2-sys/WindStars/pull/6) 叠在五层世界 PR #5 上。没有合并主分支。本轮只验收出生地、湖岸、银月门与矿道的阶段增量。

## 实际画布

| 场景 | c56c25f | 0.3.2 |
| --- | --- | --- |
| 风车花坡 | ![原风车坡](visuals/meadow-before.png) | ![新版风车坡](visuals/meadow-after.png) |
| 月脉矿口 | ![露天轨道](visuals/mouth-before.png) | ![覆盖后的轨道](visuals/mouth-after.png) |
| 辉晶洞 | ![原洞内地面](visuals/river-before.png) | ![新版浅河和步桥](visuals/river-after.png) |

Playwright 驱动 Chromium，WebGL 2 使用 ANGLE SwiftShader。固定 960 × 540、设备像素比 1、晴空、高画质、关闭动态分辨率和自动走时。清晨为 09 时 06 分，黄昏为 17 时 36 分。直接读取实际游戏画布 PNG，网页 HUD 不在画布内。相机、四元数、视场、角色位置、时间、动画时钟、天气、画质和尺寸保存在同名 JSON。采图用定位接口到达机位，连续探索另以键盘脚本独立验证。

- 近景新增两种受风、脚步、技能影响的花，沿原坡布石径并调整灌丛。保留风车转轴，重做石基、窗、木廊和弯帆。首次检查发现花树遮轴，移位并调整比例。高档湖岸首次复拍发现近镜花挡住角色，加入近镜距离衰减并再次复拍。
- 沿用 [已核验 CC0 资源](../docs/SCENERY.md)，额外树干启用原物理碰撞。天空岛使用原库植被点缀。听风楼、悬桥和地下湖保留基线主体结构。
- 地表使用实例投影遮蔽和坡面断层色带，叠加原有笔触及近景 PCF 阴影。天空采用视线方向雾层、移动的多频云及云沿亮度。湖面重调菲涅耳、日光高光、浅岸双色泡沫和高档折射。调整洞内补光、室内暖色、空中雾密度、高档亮部扩散和色调。地表遮蔽为静态近似，未实现全场实时全局光照或硬件光追。
- 银月门保留原交互，新增门盘、拱廊和斜轨上的覆土壳体。洞内西侧约 24 米浅河可涉水，最大下切 32 厘米。过桥可到另一岸。瀑帘与水流采用着色器，浅河没有推进水流或游泳判定。真正的游泳和下潜仍在 L-2。

## 复现对照

在两份检出中安装锁定依赖并准备同一份预制资源。将本分支的 tests/visuals.mjs 同样复制到 c56c25f 的 tests 目录。用两个不同的绝对输出目录运行。交付采样中，河道的自动跟随镜头因新三角网的落地差异偏移约 0.29 毫米，因此两版均使用独立的 ONLY=river 摄影机位重拍并覆盖这一组。保留其余八组的初次跟随机位。最终比较以九组 PNG 对应的 JSON 为准。八个未改机位的画面取自版本码 6，版本码 7 修整矿顶北沿和洞内水边后，替换了受影响的浅河画面。对照结果见 [九组逐项校验](visuals/compare.txt)。

画册在离线 Chromium 390 像素触控视口验证全部图片与切换按钮。云端浏览器禁用 file 协议导航，测试通过 Playwright 将自包含 HTML 装入离线页面。[画册测试](visuals/gallery.txt) 未验证安卓文件管理器的打开方式。

```sh
# 各自的检出目录内，分别运行第一组和第二组
SHOTS=/tmp/windshots/before node tests/visuals.mjs
ONLY=river SHOTS=/tmp/windshots/before node tests/visuals.mjs
# 切换到本轮检出目录
SHOTS=/tmp/windshots/after node tests/visuals.mjs
ONLY=river SHOTS=/tmp/windshots/after REF=/tmp/windshots/before node tests/visuals.mjs
python3 tools/compare-canvas.py /tmp/windshots
```

## 运行证据

| 项目 | 结果 |
| --- | --- |
| STRATA=1 node tests/journey.mjs | [七站连续按键](visuals/journey.txt) 通过。无传送、无预装存档，经 L0、L-1、L-2、L-1、L0 折返，再飞至渡风台、星落山巅、云栈渡口，过桥到天弦星庭。按固定步长运行，未逐帧录像。 |
| node tests/spring.mjs | [八处实测](visuals/spring.txt) 均落地，SaveBook 写入、重新实例化、WorldCore 恢复的最大距离偏差约 4.86 厘米。X 为 -144、Z 约 -46 的顶面为 L0 高 11.61 米，下方轨道为 L-1 高 4.35 米。另验证浅河床、木桥、深层、天空、按键横渡以及 Z 约 -55.5 米的矿顶接缝。 |
| node tests/strata.mjs（版本码 6） | [触控浏览器回归](visuals/strata.txt) 通过。首次与高画质采集并行时导航 60 秒超时，放宽测试导航时间后重跑。验证旧档与九地标、听风楼上楼重载、五层切换、矿内安装月脉双庭、同 XZ 的 L+2 / L0 / L-1 传送、密殿卸载回滚和水下读档。 |
| STRATA=1 npm run test:offline（版本码 6 对应 Web 构建） | [断网测试](visuals/offline-v6.txt) 通过。激活缓存后禁用网络，重载、安装月脉双庭、再次重载、卸载并返回永久地图。版本码 7 未重复全套离线和触控回归，已重跑连续探索及八处落地读档。 |
| 两包素材复核 | [模型清单](visuals/scenery.csv) 与 [哈希校验](visuals/inventory.txt) 对应最终 APK。自然包 11/68，村庄包 4/176，共 15/244，含远景变体。 |
| npm run packs 和 npm run test:protocol | [协议检查](visuals/protocol.txt) 通过。四个既有包与索引不变。永久地形和渲染变更随核心提供。 |
| npm run build 与 Android 打包 | [签名检查](visuals/android.txt) 通过。版本码 7，[证书摘要](visuals/signature.txt) 与上次 0.3.1 一致。APK 与 Web ZIP 各含 [21 个与 dist 逐字节相同的文件](visuals/assets-check.txt)。 |

## 升级与边界

同签名版本建议先导出存档再覆盖安装，不卸载旧客户端。安卓要求 Android 8 及以上和支持 WebGL 2 的系统 WebView。包名保持 art.windstars.realm。手机初次启动采用低档，高档对照图需在设置中手动选择高。可选月脉双庭沿用旧版原文件。卸载扩展即可退回永久地图。若要撤销核心变更，开发者可从 c56c25f 构建更高版本码的同签名修复包，并使用升级前的备份。安卓可能拒绝直接降版本码安装。

云端没有连接安卓设备。未验收真机帧率、功耗、内存、离线冷启动、覆盖安装或旧签名冲突。未重新验收全部天气、每一处室内或所有岩壁。村镇建筑细节、远山和深层地貌、天空群岛仍需进一步制作。存档格式与内容协议保持不变，新增实体占位附近的任意旧存档未穷举。局部障碍会由既有落点校验处理。
