# 风梢草批量制作与回退

**看模型**　解开私有交付包，双击 `Examples/4101/WindStars-Grass-4101.blend`。可编辑文件和内嵌贴图不依赖原宿主。默认显示近景。先另存副本，再修改网格或材质。

**复建**　已有 `WindStars-Forge-Grass-Editable.zip` 时，使用下方第一个命令重建原来的 4 株和 6 株。调整种子、株数或尺度需要原工坊重新测地。交付包不重复包含原素材库或游戏工程。

## 四个可直接比较的工程

私有包中的每个种子有独立的 `Examples/种子/` 目录，含一份双档 Blender 工程和两份 GLB。GitHub 仅有工具与脱敏记录。

| 配方 | 种子 | 株数 | 尺度基准 | 近景三角面 | 远景三角面 |
| --- | ---: | ---: | ---: | ---: | ---: |
| brook 默认 | 4101 | 4 | 0.58 | 620 | 320 |
| glade 默认 | 4307 | 6 | 0.67 | 930 | 480 |
| brook 调参 | 4102 | 2 | 0.56 | 310 | 160 |
| glade 调参 | 4119 | 3 | 0.56 | 465 | 240 |

- 在大纲中关闭集合 01 的显示器与相机开关，开启 04 即查看远景。两档位置相同，避免同时显示。02 是锁定选择的地表参考。03 只提供审阅相机。如果禁用了加载文件界面，可选草丛按小键盘句点聚焦。
- 同档网格由所有植株共用，改一株会同步到同档其他植株。要只改一株，先将其网格转为单用户。两档共用一份材质。改变网格后需自行同步另一档和复核接地。手动修改不会写回原包、工坊或自动获得新版本登记。
- 每份 GLB 只含选定档位的植株。游戏与 glTF 均以米为单位，Blender 的 XYZ 对应游戏的 X、−Z、Y。摆放已经写进节点变换，导入时不要再叠加位置或旋转。文件没有添加运行时 LOD 切换器。
- `Preview/` 的两张图片来自相同机位的 CPU 离线渲染，便于对照叶尖。预览照明没有保存在工程或 GLB 内。

## 只用原包恢复默认值

在原宿主和游戏项目之外的可写目录解包。以下命令在 Linux、Python 3.11 以上和 Blender 4.3.2 运行，要求 PATH 可找到对应可执行文件。每次使用新的批次名，不覆盖已有文件。把 KITS 设为存放原 ZIP 的目录。

```bash
KITS="$HOME/WindStars-Kits"
python3 -I -B tools/catalog.py verify --source "$KITS" grass
python3 -I -B tools/catalog.py build --source "$KITS" --mode blender --batch review-grass-c grass
```

在 `review-jobs/review-grass-c/grass/Edit/` 打开结果。只有命令退出码为 0 且批次根目录存在 `receipt.json` 才表示全部通过。失败的作业保留日志。更换批次名后重试。

此模式以原包中两份已验证的测绘记录为依据，不进行新的地形编译。回执中 `originalForgeCompiled` 为 false。可另加 `--grass-preview` 生成两处的近远景图片，每次单线程运行。交付时无需再跑所有历史配方。

## 在原工坊改参

先将下表三个环境变量指向授权原件。要求 Node 24 和 Four 原有依赖。工具只读取固定版本，不下载或安装。

| 变量 | 绝对路径 |
| --- | --- |
| WS_FOUR | 63de75b 的 Four/coach 目录 |
| WS_E10 | 27233de 的 E10-B 源码根目录 |
| WS_NATURE | 已有的 WindStars_Quaternius_Nature_CC0_glTF.zip |

```bash
python3 -I -B tools/catalog.py build --source "$KITS" --mode native --batch review-grass-a --grass-preview grass
python3 -I -B tools/catalog.py build --source "$KITS" --mode native --batch review-grass-b --grass-variants tools/grass-example.json grass
```

新建一份 [双条目参数](tools/grass-example.json) 的副本。保留顺序和名称 brook、glade，再将命令中的示例文件换为副本路径。种子为 1 至 2147483646 的不同整数，株数为 2 至 7 的整数，尺度基准为 0.45 至 0.77。原配方按种子为每株加少量尺度变化，受实际坡度、接地及避让约束。范围内也可能找不到合适位置，此时保留失败日志，换参数和批次名，不会补虚拟地面。

原 E10-B 只写入临时审阅索引。原 G04 编译 forest_trail 宿主，以真实 prefab 接口在独立审阅层摆放并复算。正式编译器依然拒绝未审核 ID。双档输出不会写回宿主。

**回退**　在一个新批次中去掉 `--grass-variants`，或使用上面的纯 Blender 命令。a、b、c 三批都生成后，在工具根目录运行下列命令，核对改参、回退和边界拦截。若只完成 c，改用第二行。已存在的原工程不会被测试脚本修改。

```bash
python3 -I -B tools/grass-test.py --source "$KITS"
python3 -I -B tools/grass-test.py --source "$KITS" --guard-only --original review-grass-c
```

## 证据与边界

[默认](checks/catalog-grass-default.json)、[调参](checks/catalog-grass-varied.json)、[回退](checks/catalog-grass-back.json)批次均在独立进程重开、二次导出并实际重新导入。四份默认 GLB 在回退后逐字节恢复。[拦截测试](checks/catalog-grass-guards.json)覆盖重复 ID、覆盖请求、版本、错误来源、越界参数和发布开关等。已设置原宿主变量时额外校验错误 Nature 源，合计 27 项。仅比较同一锁定环境中的 GLB 字节，.blend 带保存元数据。

原 Quaternius Grass_Common_Short 源文件与贴图使用 CC0 1.0。许可正文在私有包的 `Source-CC0/License_Standard.txt` 及工程文本中。原包 SHA-256 为 `cc5867728a9c6e69a396021acf87a3455d9cad6348317283db93293984280f89`。没有额外数字签名。索引固定了来源、E10-B 技术指纹、导出网格和贴图摘要。近景使用原候选，远景是未登记的审阅衍生网格。组合工程与地表信息限内部审阅。

近景每株 155 面，远景 80 面，保留 9 个叶簇、22 个根部顶点和原贴图。八向投影交并比最低 0.87022、平均 0.92134，仅比较轮廓。每档对实测表面检查每簇根部。没有新增碰撞、实时光源、轨道或游戏逻辑。美术与正式 Studio 入库仍为 HOLD，实际游戏和真机测试为 NOT RUN。
