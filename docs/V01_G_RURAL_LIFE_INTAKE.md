# V01-G 农业与生活设施接收 · 2026-12-14

独立原件 WindStars_V01G_RuralLife.zip，2,385,421 B，SHA-256 `620f135b59fa9f922b4c76920ef5b67434751158947838cda4a83866a3bc5f8e`。原始压缩包、源码、参数、证据和许可证保留在私有 Library，未上传原始资产／密钥／用户存档。包内 LICENSE_AND_PROVENANCE.md 声明程序生成原创 CC0-1.0、无第三方来源；声明保留，接入仍须逐项核对。B24 与 M01 保持原分支和测试边界。

独立复验：221 份文件 CRC、路径安全、非符号链接正常；114 个 GLB 2.0 容器以及所有三角形索引不越界；12 张共享 PNG，134 个相对纹理引用均在档案内解析。7,376 是多 LOD + COL 档内三角面总和，不是运行时预算。未修改原包，`PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -v` 8/8 通过。26 个资产家族、38 个候选模型变体，114 不是正式合格资产数量。实际游戏／Android 均 NOT RUN，未开准入。

## 可复现的未覆盖缺陷
在原包根目录调用 `from windstars_rural import generate_asset`。连续向同一临时输出目录生成 `{"asset_type":"farm_plot","seed":101,"hydrology_pos":[1,2,3]}` 和 `{"asset_type":"farm_plot","seed":101,"hydrology_pos":[4,5,6]}`。两次都得到 `ws_v01g_farm_plot_w320x240x22_mat_s101_e27b6acc`，且都写同名 anchors 文件；水文元数据先为 [1,2,3]，后被 [4,5,6] 覆盖。旧自动化未覆盖跨场景实例重用。

下一门禁：资产定义不携带场景水文位置；场景 placer 以稳定 instanceId 各自建立机具锚和水端口，检查同形多实例、重跑、顺序、删除或移动单实例、碰撞层不重复注册、跨 E09/E10-B/V01-B 形状和材质去重。重用现有 Forge 离线增量管线，不再另建工坊。后续门/闸独立活动节点的实体同步、井轮与吊桶链、灌溉槽承托、LOD/移动预算、溪风村真实地形落地和通行均 HOLD/NOT RUN；不批量准入。农业阶段只有数据接口，未开发玩法。

## V01-G.1 · 仅离线实例身份修复，未准入

恢复点：接收提交 `2ce93264a4f2f89248cad53876c5029351f59a6a`，宿主 `9f32f9c7f71ad661cac8a64403fdf3426cf46636`。未修改正式注册表、地形、存档、APK、M01 或 F 线。恢复时在此分支检出并准备 B24 原依赖、Python numpy/Pillow/jsonschema，提供首节 SHA 匹配的私有 ZIP。

```sh
npm run --silent forge -- rural-stage "$V01G_ZIP" studio/examples/rural-pair.json pair
python3 -I -B tests/forge-rural.py "$V01G_ZIP"
```

* 在 Forge 原 CLI 走独立候选路径，不调用生产注册。按字节长度和 SHA-256 固定原始包后，临时加载原生成器与原 PNG。只传回规格化模型参数，不由实例控制模型路径。模型键为适配合同、原件指纹和几何签名的完整摘要；上游短 ID 仅用于回查。公共纹理、GLB 各按 SHA-256 唯一存储，保持相对 URI。移除 GLB 内场景专属元数据，保留机件局部节点；视觉端口只从中性的模型清单读取一次。COL 不可同时注册交互。
* 输入用 `district/slot` 显式实例 ID，端口用 `district/slot/localId`。位置和水文参考位置均为世界米制 XYZ，+Y 向上、+Z 向南，yawDeg 按 +Y 旋转，姿态锚点和轴单独变换。可选 terrain_height 必须与 position.y 一致；未绑定水源与显式 [0,0,0] 不同。不把参考坐标当作已验证的真实 W11 流量或管线。
* 输出限于 `.studio-build/v01g/`：objects、textures、recipes、batches/审核名/摘要.json。仅最后一项是本批有效快照，按摘要恢复或切回旧快照；无全局 latest、无删除。端口或顺序变化不重复生产模型；缓存被修改即拒绝。本批有误则不提交新快照，其他审核快照保持原样。
* [独立回执](../checks/v01g/pair.json)：8 正例、17 负例。两笔同规格农田仅生成一次，水文绑定各自保持 [1,2,3]、[4,5,6]；第二次、逆序均零生成且原文件 mtime 不变。移动、移除、解绑一个实例不改另一个；更改坡度只重建一个模型。重复、跨区、未限定 ID，非法输入，替换原件、损坏碰撞或贴图均被拒。
* 案例 LOD0/1 同为 108 三角形且字节相同，故复用同一 GLB，不计作减面。原许可文件是内部 CC0 声明而非 E10-B 要求的完整来源证据，禁止自动准入。其余跨库形材去重、活动碰撞、地形与宿主、真机验证仍待后续。此示例坐标仅复现实例问题，不是村庄选址。
