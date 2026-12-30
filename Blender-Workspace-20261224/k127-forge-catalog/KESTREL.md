# 云环逐隼 · 金隼工坊模板

## 直接打开

在私有交付包中打开 `Example/Default/WindStars-Kestrel.blend`。用 Blender 4.3.2 的时间轴查看原采样轨迹。51 帧从云环中央穿过，103 帧向外转弯。用视图层 01 看原版，02 看远模研究稿。原版游戏在远处隐藏金隼，工坊没有改变这个规则。审阅图 `Example/Preview.png` 由该工程单线程 CPU 渲染。

`Example/Pair/WindStars-Kestrel.blend` 有两个场景。场景切换到 approach 或 bank 后，选中金隼按数字键盘句点即可聚焦。两场景共享动作、两份网格和一份材质。需要单独改一份时先使其数据独立。自行编辑请另存，批量入口始终从已核验的原始输入构建。

| 场景 | 帧 | 侧倾修正 | 用途 |
| --- | ---: | ---: | --- |
| cross | 51 | 0° | 原版穿环默认值 |
| approach | 16 | 0° | 原滑入姿态 |
| bank | 103 | +8° | 原转向姿态叠加可选侧倾 |

在大纲视图选中“飞行轨迹”可编辑原动作的 144 个位置及四元数采样。选择“侧倾修正”可围绕本地负 Y 轴调整。游戏为 Y 向上，Blender 以米为单位，映射为 (X, −Z, Y)。以原云环的中心作为局部原点，保留游戏坐标参考。轨迹时长沿用 2.4 秒、每秒 60 个采样，起止为原实测采样点。原金隼是刚体滑翔，无骨骼拍翼动作。帧间使用线性插值，原版回调在游戏里按实际时间计算曲线。

## 离线批量生成

私有包含只读的 `inputs/WindStars-Kestrel-Source.zip` 和本类工具。解压外层包后在新目录运行以下命令。内层 ZIP 保持原样。环境为 Linux Bash、Python 3.11 以上、Blender 4.3.2，均需在 PATH 中。默认模式直接读取原生生成且核对过摘要的 194 面几何和轨迹。无需安装 Node 或完整游戏。

```bash
python3 -I -B tools/catalog.py list kestrel
python3 -I -B tools/catalog.py verify --source inputs kestrel
python3 -I -B tools/catalog.py build --mode blender --source inputs --batch review-first kestrel
python3 -I -B tools/catalog.py build --mode blender --source inputs --batch review-pair --kestrel-variants tools/kestrel-example.json kestrel
```

复制 `tools/kestrel-example.json` 后调整 variants，每批 1 至 4 个条目。每项只接受 id、frame、bankDeltaDeg。id 首字符为小写字母，总长 1 至 20，可用小写字母、数字和连字符，不能重名。frame 是 1 至 144 的整数，bankDeltaDeg 是 −12 至 +12 的有限角度。正角绕原局部 +Z 轴。不能增加碰撞、灯、落点、正式注册或发布字段。

在 `review-jobs/review-pair/kestrel/` 取工程、`Export/` 近远 GLB 和 `Recipes/` 单项配方。单项配方可直接传给下次的 `--kestrel-variants`。命令以 0 退出且批次根目录存在 `receipt.json` 时才算成功。批次号须以 review- 开头且不可复用。取消参数覆盖并使用新批次号即可回退。

## 用原函数校验

在拥有原 G04 依赖的环境中，使用 Node 24、Three.js 0.180.0 和 TypeScript 5.9.3。将 WS_FORGE 指向已有依赖的工坊根目录。脚本会校验 8 个依赖文件的内容。它调用 M04 原绘制函数和飞行回调，用内存中的对象收集金隼几何，跳过游戏、注册和地图装配。Three.js 的 GLTFLoader 还会解析实际 GLB，逐项核对几何与姿态。

```bash
export WS_FORGE="$HOME/WindStars-G04"
python3 -I -B tools/catalog.py build --mode native --source inputs --batch review-original kestrel
python3 -I -B tools/catalog.py build --mode native --source inputs --batch review-varied --kestrel-variants tools/kestrel-example.json kestrel
python3 -I -B tools/catalog.py build --mode blender --source inputs --batch review-restored kestrel
python3 -I -B tools/kestrel-check.py --source inputs review-original review-varied review-restored
```

末行只读这三批的生成结果，并在预检阶段试验错误版本、重复 ID、覆盖、发布和越界参数。默认两份 GLB 与回退输出逐字节一致。Blender 工程按独立重开后的内容校验。

## 文件内容与差异

- 原金隼翼展 2.708 米。近景有 194 个三角面，坐标、原始法线、线性顶点色和发光权重的四组 float32 字节与游戏记录完全一致。远模只去掉两只微小眼片的 40 个三角面，保留其他全部原三角形及包围盒。
- 原材质 `m04d/indigo-enamel` 使用双面着色。Blender 使用漫反射加发光节点，发光项为原色 × 权重 × (0.49 + 0.78 × Ember)，Ember 默认 0。视口实体模式预览顶点色，材质预览可编辑发光。不同渲染器的照明和色彩管理可能影响观感。
- GLB 从实际重开的 Blender 网格读取 float32 数据，原始法线保存在 WS_SourceNormal。每份 GLB 含当前帧的局部姿态和单档网格。通用查看器使用双面粗糙材质、COLOR_0 和自定义 _FIRE，通常不解析游戏的动态发光。完整关键帧保存在 .blend。手改网格不会自动登记到 Studio。
- [云环逐隼补丁](https://github.com/rrfdth2-sys/WindStars/blob/3e3a3cbfe775e255db6a07cf15bcccc152d05ec1/checks/m04-aerie-20261230/aerie.patch)的绘制代码和配方通过原 checked.json 校验。[M04-D](https://github.com/rrfdth2-sys/WindStars/blob/683f1c690c483c527c76e582a3dc45e1e5fa5dec/src/preview/m04-d/art.ts) 提供原绘制函数。[原生记录](https://github.com/rrfdth2-sys/WindStars/blob/3e3a3cbfe775e255db6a07cf15bcccc152d05ec1/checks/m04-aerie-20261230/native.json)提供四组摘要和 144 个参考矩阵。输入包仅在私有交付中提供，GitHub 只保留工具和[脱敏记录](checks/catalog-kestrel.json)。
- 成果供内部美术审阅。工坊候选目录已实际导出。生产 Studio 的 scene-plan、正式入库、真实游戏和手机均未验证，未获得发布许可。
