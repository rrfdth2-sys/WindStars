# 全图资源与风格

先查询 `origin/handoff/ai-resources:assets/CODEX_RESOURCE_INDEX.json`。本次依据交接分支 17622de 选取两个 Quaternius Standard 发布包，校验文件大小、SHA-256、ZIP CRC 及内附 CC0 1.0 许可证。未发现可直接覆盖本世界的独立高度图。继续使用原有 500 米地形及开口碰撞。

| 来源 | 已用模型 | 许可与用途 |
| --- | --- | --- |
| [Stylized Nature MegaKit](https://github.com/rrfdth2-sys/WindStars/releases/tag/asset-quaternius-nature-gltf-e471872c817b) | CommonTree 1/5、Pine 2/5、TwistedTree 1、Bush Common Flowers、Flower 3 Group、Fern 1、RockPath Round Wide、Rock Medium 1/3 | [原始许可](../public/licenses/Quaternius-Nature.txt) · 地表林木、山石、林下植被、石径、洞壁与浮岛 |
| [Medieval Village MegaKit](https://github.com/rrfdth2-sys/WindStars/releases/tag/asset-quaternius-medieval-village-gltf-e60dea67c10f) | Wagon、Crate、Vine1、WoodenFence Single | [原始许可](../public/licenses/Quaternius-Medieval_Village.txt) · 村舍周边、林门、矿道与原有可推木箱 |

## 使用顺序

1. 检查本地 `public/scenery.glb`、下载缓存及源码内的模型列表。需要增加款式时，在两个已核验的原包和交接索引中查找对应模型及依赖。已有的资源优先复用，同类物件沿用同一材质与距离分级。新包按索引的获取工具校验后再接入。
2. `tools/scenery.py` 只处理列出的模型。构建时对树干和树冠整体弯曲、抬高下层树枝、展开树冠，校准远近尺寸并柔化叶片法线。保存透明裁切、双面、法线和粗糙度语义。使用 ImageMagick 时将部分大纹理缩到 1024 级别，保留松针遮罩。每张共享贴图只打包一次。
3. `src/assets.ts` 统一读取，`src/world/scenery.ts` 按空间和材质实例化。草原用暖青绿，林区偏青碧，花树用粉色渐变。按叶片高度、原纹理明度和光照调节色带，叠加风动。石料和木构在 `src/render.ts` 接入原有笔触、云影与分阶明暗。近远景树使用同包不同网格。
4. 旧版实际散布位置已固化到 `src/world/plots.json`。plants 每项为 x、z、比例、朝向、花树标记，stones 为 x、z、比例、朝向。保留旧量测点和新房、入口的净空。skyline 仅作场外剪影，地下关闭。物理仍由 Rapier 管理，装饰花草不创建碰撞体。移动物件用原刚体。
5. 现成包缺少匹配的可进式日式木楼、龙族角色、可乘云舟和晶洞连续地壳。保留原建筑的外观与可交互结构，保留角色和动画。连续地形、矿道断面、水体、风动草海、独特地标与机关仍由游戏生成。不要用不匹配的建筑外壳替换可走楼梯。
6. 使用 `node tests/collection.mjs` 核对渲染，再运行 `STRATA=1 node tests/journey.mjs` 复验贯通。新增模型须同步核对碰撞、相机与旧存档。

## 复现

源码交付 ZIP 已含预制的 GLB。Git 不重复托管大包。首次从 Git 构建需 Python 3.10+ 和可访问上述 GitHub Releases 的网络，或把已生成的 GLB 放入 public。缺少子集时自动获取并缓存到 `~/.cache/windstars/`。制作机已有两个索引 ZIP 时运行以下命令即可离线重建子集。

```sh
python3 tools/scenery.py /path/to/verified-zips
npm run build
```

交付包从本地载入所有模型。Android 运行时不联网下载素材。内容包只引用已有核心类型，不执行脚本，也不导入外部模型。

## 0.3.2 风车花坡与辉晶洞

本轮沿用本地已核验的十五种预制资源。林门和浮岛悬挂 Vine1，分岔路取 RockPath Round Wide 沿坡贴地，混用 CommonTree、Pine、Fern、Bush Common Flowers 和 Flower 3 Group。额外树干用原有的 Rapier 圆柱碰撞。原始素材及其许可证保持不变。

已入库植被缺少可以按单瓣染色、随脚步和冲击波变形的近景花，因而补做两种弯茎花，与现有草地共用风场。风车保留历史地块、转轴和机关，重新制作贴合原塔锥度的石基、窗扇、悬廊、瓦檐和弧面帆布。矿口和河床需同时匹配旧地图的留洞、固定坡度、存档高度与碰撞，使用自绘截面。地表遮蔽图按现有实例与障碍物构建，只用于地表。没有接入待核授权的音乐或模型。

河流复拍后将原有外圈金属镶边止于河岸，避免装饰悬浮在新水面上。补做桥头暖灯芯与灯帽、沿河柱箍和发光石纹。矿口上层北端延伸到 Z 为 -56 米的原地表切口边界，下层轨道保持原来的 1:2 坡度。

## 资源使用核对

交接索引 17622de 中明确可用的两个 CC0 glTF 包共 244 个模型文件，当前场景库用了 15 款。按独立模型名统计，包含两个远景树变体。一款可被重复实例化，不能用这个比例估算画面覆盖或工作量。与 c56c25f 相比，本轮没有增加这两个原包的模型种类。

| 来源 | APK 中使用 / 包内总数 | 优先试装的库存 |
| --- | --- | --- |
| 自然 | 11 / 68 | Flower_4_Group、Grass_Wispy_Tall、Mushroom_Common、TwistedTree_2、RockPath_Round_Thin |
| 村庄 | 4 / 176 | Roof_Modular_RoundTiles、WindowShutters_Thin_Flat_Open、Balcony_Cross_Straight、Prop_Support、Prop_Vine4 |

目前的主要缺口是村庄构件。先对单栋建筑试装屋面、窗扇和木支撑，加工纹理与比例，沿用屋内门洞、楼梯、铰链和既有碰撞。完成同机位复拍再推广。交接索引和两份模型 ZIP 内没有找到独立地形高度图。交接资源汇总包的内容是代码、参数、参考图和文档。音乐条目在索引标为未取得文件，候选音效待审，沿用工程音频。

[逐项清单](../checks/visuals/scenery.csv) 由签名 APK 中 assets/scenery.glb 的节点对照原始包生成。使用以下命令可重查。第二个参数指向已有的资源缓存，程序不会下载文件。

```sh
git show origin/handoff/ai-resources:assets/CODEX_RESOURCE_INDEX.json > /tmp/windstars-index.json
python3 tools/scenery-inventory.py /tmp/windstars-index.json /tmp/ws-art WindStars-review.apk /tmp/scenery.csv
```
