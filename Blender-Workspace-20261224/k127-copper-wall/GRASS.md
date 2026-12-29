# WindStars　风梢草的 Blender 回传与工坊复用

这是一件非碰撞的开发候选，采用原 CC0 短草。原作者为 Quaternius，局部顶点改动由 WindStars 本次送审工具完成。该衍生稿未获美术或游戏准入。

## 直接使用私有包

1. 打开 Edit 下的单株 Blender 文件，先另存再编辑。根部和六个草尖各有一个顶点组。保留对象原点与网格名。当前版本在 Blender 编辑模式用脚本执行局部弯折和六点位移，随后从另存的网格直接读取顶点再导出。两次 GLB 逐字节相同。这是脚本实测，未安排人工美术签核。
2. Review 下各有一个独立的 Blender 工程，已打包贴图。当前样板的 4101 号为 4 株，4307 号为 6 株。每份共享一套草叶网格和原材质。地面是 G04 森林小径的局部测绘三角面，保留原色供检查。相机、环境光与太阳光仅用于审阅。原顶点色在根部接近黑色，通用材质下根部偏暗。
3. Forge 目录内的 Grass-Windswept-E10B.zip 是可交给原版 E10-B 的单件素材包。仅导入新的开发候选工作区。主包中另含原模型、原许可、Blender 导出、按 ID 从候选库回读的 GLB、参数、校验回执与工具。单独收录的 review-only.json 记录放置与支撑，供本工具核验。不得当作正式 Studio 工程发布。
4. 当前候选 ID 为 `ws-review:wind-grass:Grass_Windswept_01`。用 E10-B 的实际指纹、几何摘要和 ID 一起锁定版本。更换网格会生成新指纹。此工具只用全新候选库，不会覆盖已有同名版本或自动批准。

## 局部网格编辑后再生成

在既有授权环境设置以下绝对路径。私有包使用 Tools 子目录作为命令工作目录，仓库使用本文同级目录。无需下载新模型。

| 变量 | 取值 |
| --- | --- |
| WS_FOUR | 63de75b59f15aaf1cebbc80daa60313360e010ab 对应 Four/coach 快照，含既有 Vite、Three 和 Rapier 等依赖 |
| WS_E10 | 原版 E10-B 源目录，已验 27233de691835c4131bd32ef6d3c21218dd9d98c 的本地副本。七项相关文件和 f2d695ef7d68a0428661fa8247d57e0a26652a4d 相同 |
| WS_NATURE | 已有 WindStars_Quaternius_Nature_CC0_glTF.zip 授权原包，程序核对原仓库清单、四个文件哈希和 CC0 正文 |
| WS_GRASS | 新的独立私有任务目录，其父目录已存在 |
| WS_GRASS_EDIT | 可选，已另存的单株 .blend 绝对路径。省略时复现本次顶点编辑 |
| WS_GRASS_VARIANTS | 可选，使用 Forge/variants.json 的副本调整两套种子、数量和尺度。默认参数见 tools/grass-variants.json |
| WS_GRASS_ZIP | 可选，新的私有 .zip 输出路径。默认保存在任务目录 |
| WS_NODE、WS_BLENDER | 可选，默认 node 和 blender。实测云端 Node 24、Blender 4.3.2、Python 3.12 |

```sh
python3 -B tools/grass.py all --stills
```

可省去 --stills。该入口运行低线程命令行，不启动 Chromium 或正式游戏。需保留 Python 断言。Blender 离线运行且禁用文件脚本。分步入口依次为 source、edit、reopen、register、review、verify、package。使用新目录重新生成，避免混合两次编辑。

- 另存的单株文件仅接受同名网格的顶点位置变化。保持 153 个顶点、155 个三角形、索引顺序、UV、顶点色和 0.36 米及以下的根部原位。不接收额外网格、形态键和新增材质输入。只读取网格顶点，仍用原贴图和材质。单点最大位移限 0.30 米，面法线与原件点积须大于 0.90。
- 两项名称顺序为 brook、glade。seed 必须不同且为 1 至 2147483646 的整数，count 为 2 至 7，scale 为 0.45 至 0.77。仍需通过真实地形、道路净距、水体、邻近物体、根部触地与埋深检查。无法放足时停止，保留原林径。按原规则将游戏米 (X,Y,Z) 映射为 Blender 米 (X,−Z,Y)。
- 用原 E10-B 增量导入、精确 ID 查询、溯源及 GLB 导出，再调用 Four 的 G04 forest_trail、makePrefab、placePrefab。在隔离内存草稿中装配，重新运行原生预制组计算并比对所有落点。在新 Blender 进程里按实际三角地形检查每株 9 片独立草叶的根部。
- 正式准入保持 HOLD。Four 正式目录仍拒绝该候选，未改审核记录，未将其写入可发布地图。要让标准 Studio 工程直接保存并重载候选模型，仍需隔离的候选解析器和工程内的版本绑定，或完成原有正式审核。Studio 图形导入面板、正式游戏试走、Windows 与 Android 真机均为 NOT RUN。
