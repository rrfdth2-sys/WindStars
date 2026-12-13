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
