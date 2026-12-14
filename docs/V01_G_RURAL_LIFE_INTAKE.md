# V01-G 农业与生活设施接收 · 2026-12-14

独立原件 WindStars_V01G_RuralLife.zip，2,385,421 B，SHA-256 `620f135b59fa9f922b4c76920ef5b67434751158947838cda4a83866a3bc5f8e`。原始压缩包、源码、参数、证据和许可证保留在私有 Library，未上传原始资产／密钥／用户存档。包内 LICENSE_AND_PROVENANCE.md 声明程序生成原创 CC0-1.0、无第三方来源；声明保留，接入仍须逐项核对。B24 与 M01 保持原分支和测试边界。

独立复验：221 份文件 CRC、路径安全、非符号链接正常；114 个 GLB 2.0 容器以及所有三角形索引不越界；12 张共享 PNG，134 个相对纹理引用均在档案内解析。7,376 是多 LOD + COL 档内三角面总和，不是运行时预算。未修改原包，`PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -v` 8/8 通过。26 个资产家族、38 个候选模型变体，114 不是正式合格资产数量。实际游戏／Android 均 NOT RUN，未开准入。

## 可复现的未覆盖缺陷
在原包根目录调用 `from windstars_rural import generate_asset`。连续向同一临时输出目录生成 `{"asset_type":"farm_plot","seed":101,"hydrology_pos":[1,2,3]}` 和 `{"asset_type":"farm_plot","seed":101,"hydrology_pos":[4,5,6]}`。两次都得到 `ws_v01g_farm_plot_w320x240x22_mat_s101_e27b6acc`，且都写同名 anchors 文件；水文元数据先为 [1,2,3]，后被 [4,5,6] 覆盖。旧自动化未覆盖跨场景实例重用。

下一门禁：资产定义不携带场景水文位置；场景 placer 以稳定 instanceId 各自建立机具锚和水端口，检查同形多实例、重跑、顺序、删除或移动单实例、碰撞层不重复注册、跨 E09/E10-B/V01-B 形状和材质去重。重用现有 Forge 离线增量管线，不再另建工坊。后续门/闸独立活动节点的实体同步、井轮与吊桶链、灌溉槽承托、LOD/移动预算、溪风村真实地形落地和通行均 HOLD/NOT RUN；不批量准入。农业阶段只有数据接口，未开发玩法。
