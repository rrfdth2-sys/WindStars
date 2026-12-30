# WindStars 工坊候选目录

这是供授权开发环境使用的离线入口。七组作品使用私有输入包，附带一份风梢草预检记录。索引不含角色、地图、存档、图像、模型或字体。用它选择已有配方无需下载新素材，也无需打开 Studio。正式图形入库仍为 HOLD。

## 溪风涧 · 芦汀见鹿

[鹿模板说明](STAG.md)含饮水、抬首、近远档及原生复核方法。在鹿的私有包根目录执行 `python3 -I -B tools/catalog.py build --source inputs --mode blender --batch review-creek stag`。选择姿态时加入 `--stag-variants tools/stag-example.json` 并使用新的批次号。候选包只携带本种类所需的文件。

## 云环逐隼

[金隼模板指南](KESTREL.md)说明原滑翔、近远两档、侧倾控制、GLB 回退及来源。在私有工具包目录执行 `python3 -I -B tools/catalog.py build --source inputs --mode blender --batch review-flight kestrel`。其他独立配方包可继续指定原 ID 运行。

## 双庭院批次

[双庭院操作说明](COURT.md)含私有示例、原生批量改宽与归档恢复。使用 `python3 -I -B tools/catalog.py build --source "$KITS" --mode blender --batch review-yard-back court`，只读原双庭院 ZIP。原工具放在私有包的 `court-source/`，也可用 `WS_COURT_TOOLS` 指向 152ebe9 中的原工具目录。参数变化另需原 G04、Four Web 及其原 ZIP。

## 铜矿壁批次

[铜矿壁使用指南](COPPER.md)含原包回退、新种子、材质导出和验收命令。将原 085bc6c 中 k127-copper-wall/tools 的绝对路径设为 `WS_COPPER_TOOLS`，或使用私有交付包中的 upstream 目录。保留原 `WindStars-M04B-Copper-Wall-Editable.zip`。使用 `python3 -I -B tools/catalog.py build --source "$KITS" --mode blender --batch review-cu copper` 重建 20693、20717 两种子。设置 Four、Studio 源、原 Web、地层和矿洞模板路径后，可在 native 模式增加 `--copper-variants tools/copper-example.json` 重测新组合。原编译器在命令行运行，图形 Studio 未启动。

## 风梢草批次

先读[风梢草操作说明](GRASS.md)。私有包的 `Examples/4101/` 可直接打开双档工程，其他三个种子用于调整密度和对照。重建原配方时只需要原风梢草 ZIP 和锁定版本的 Blender。改种子、株数或尺度时需要原工坊重新测地。

## 第一次使用

把本工具解压到单独的可写目录。在该目录打开终端。把下方 `KITS` 改为原压缩包所在目录。保留原文件名和 ZIP，不要解开重打。原包分开放时，可在同一命令重复写 `--source "另一个目录"`，同一个包只能命中一次。

以下命令用 Linux Bash、Python 3.11 以上标准库。查看目录无需原包。核验时可只列出已有 ID，省略 ID 则查八包。

```bash
KITS="$HOME/WindStars-Kits"
python3 -I -B tools/catalog.py list
python3 -I -B tools/catalog.py verify --source "$KITS" pine east
```

## 松岭与东坡双配方

安装过 Blender 4.3.2 的离线环境可执行以下命令。程序按顺序在后台运行，每次一个 Blender 进程、一个线程，禁用内嵌自动执行。构建时只提取所选小型脚本和必要输入，这两份配方随包的 .blend 与 GLB 只用于核对。

```bash
python3 -I -B tools/catalog.py build --source "$KITS" --mode blender --batch review-001 pine east
```

单选时保留 `pine` 或 `east`，每次换一个新的 `review-` 开头的批次号。批次号后缀只能用小写字母、数字和中划线，首位为小写字母或数字，最长 30 个字符。不指定或重复 ID 会被拒绝。不能传入发布目录、任意脚本或覆盖开关。

在 `review-jobs/review-001/` 查收结果。整批只有在 `receipt.json` 写出且命令退出码为 0 时才算通过。每个 ID 各有独立工作目录和日志。失败后原目录留作排查，使用新批次号重试。不要合并不同坐标空间的 GLB。修改前将 .blend 另存，手工改形不会反写旧配方。

| ID | 可编辑文件或配方 | 细节与依赖 |
| --- | --- | --- |
| pine | `pine/Study/WindStars-Pine-South.blend` | 松岭南站双灯和单灯两种设计，各有近远档。GLB 使用原站牌局部坐标，只选一份。 |
| east | `east/Study/WindStars-East-Walk.blend` | 银岭站外和东坡北弯在同一工程。每档 GLB 已包含两个位置，使用游戏世界坐标，禁止重复应用挂点。 |
| stag | `stag/WindStars-Stag.blend` 与 `stag/Recipes/batch.json` | 近景 626 三角形，原远景 250 三角形固定饮水。颈首 114 帧。重跑原绘制函数及 GLTFLoader 需 G04 的已有 Node 依赖。 |
| kestrel | `kestrel/WindStars-Kestrel.blend` 与 `kestrel/Recipes/batch.json` | 原版 194 面，远模研究稿 154 面，144 个原滑翔姿态。原绘制函数读回需 G04 已有 Node 依赖。 |
| court | `court/WindStars-127K-Four-Courtyards.blend`、`court/Recipes/batch.json` | 花篱与驿车两案。近远两层，有些道具共用。原 G04 的 scene-plan 读取各自的 recipe，编辑器导入 project。新建需原 G04 宿主和 Four Web。 |
| copper | `copper/WindStars-Copper-Wall.blend`、`copper/Recipes/seeds.json` | 琥珀与青玉两案，各有近远层。原 M04-B 读取 recipe，原 scene-plan 读取 g04。重建还需地层和原壁面模板。两件待审外部模型未启用。 |
| grass | `grass/Edit/WindStars-Grass-种子.blend` | 原包单株 155 面。统一入口保留近景并另生成每株 80 面的远景，两档共享原材质。默认 4101 和 4307，示例 4102 和 4119。E10-B 单件候选未获正式准入。 |
| preflight | 原包 `Checks/HOLD.json` | 同一草样的 Studio 预检材料，无 Blender 工程，无正式导入证明。 |

七类场景、道具或动物均已接入重建入口。配套预检附件只核对摘要，不会启动。完整包名、编译源、版本、原生配方、许可文件、工程路径和交付回执位置见 [catalog.json](tools/catalog.json)。其中 variants 的第二列分别是种子、pine 的灯数、east 的杆高参数（米）或 kestrel、stag 的采样帧。

## 松岭与东坡原生编译

有原授权开发环境时，用 `native` 替换 `blender`。这个模式先调用包内原脚本，使用原 Four 的 M02 编译器和参数层重建。程序逐字节比较所有生成的 Forge 输入，验证通过后才会在新进程构建 Blender、重开和导出。任何不匹配均停止，不能退回随包几何绕过检查。两种模式都不调用浏览器。

请沿用原开发环境变量，设置为已有文件或目录的绝对路径。两份原包内 `tools/*-pins.json` 固定了所需文件。Node 24 和原项目已安装的依赖清单、锁文件必须匹配。脚本不安装依赖。

| 变量 | 已有输入 |
| --- | --- |
| WS_FOUR | 63de75b 的 Four/coach 目录，含 studio、src 和已装依赖 |
| WS_FIELD | 对应的 field-habitat-v1/districts.json |
| WS_R4 | 4cfd6b5 的 src/preview/m03-surface-style.local.ts |
| WS_CJK | 可选，已安装的 NotoSansCJK-Bold.ttc，使用原包字图生成时的字体版本 |
| WS_WEB | 仅 east 需要。同版 Web 的 scenery.glb 和 v01f 数据所在根目录 |
| WS_TRAIL | 仅 east 需要。4330c3a 的 src/cartography/m03-silver-trailhead.local.ts |
| WS_M03 | 仅 east 需要。048d112 的 checks/m03-return-127k-20261228 |
| WS_K | 仅 east 需要。1f0e4b2 的 checks/k-four-transfer-20261229 |

```bash
python3 -I -B tools/catalog.py build --source "$KITS" --mode native --batch review-core pine east
```

## 许可、版本与边界

所有压缩包及产物仅供内部开发审阅。庭院六件登记道具及植物和风梢草源模型附有 Quaternius CC0 许可，适用范围限于相应原件。项目亭阁、地表、矿道、路线、站牌、组合工程仍按私有资料处理。风梢草的 E10-B 版本指纹、几何摘要和可导出 GLB 摘要分别核对，不得相互替代。

原包没有提供独立数字签名。目录使用回读过的 GitHub 交付记录固定包的 SHA-256，再核验 ZIP 成员、许可文本和原生数据。请从可信分支或原私有交付读取工具。摘要依赖可信的清单，不能证明作者身份。若原包改变，应重新核查来源，勿编辑锁值跳过检查。

核验结果不授予游戏发布、正式 Studio 入库或联锁通行权限。新增轨道、碰撞、点光源为零。原 G、B25、main、develop、PR 1–6 与双挡架保持冻结，无 APK。新构件的正式试走、真机测试未执行，美术与准入仍待审核。

## 松岭与东坡的历史记录

下面三份回执来自 cb61095，保留旧目录摘要。风梢草版本新增了独立回执及[测试说明](GRASS.md)，未重复执行本节两个配方。

[原包审计](checks/catalog-audit.json)覆盖五个资产包和一个预检包。[双配方原工坊重建](checks/catalog-native.json)记录了 15 份原编译结果的逐字节核验及 6 个 GLB 的摘要。[拒绝测试](checks/catalog-rejections.json)记录了 17 项拦截。新工程的 Blender 文件本身带保存元数据，不要求与旧 .blend 的二进制内容相同。核验采用独立重开后的部件、材质、层级、接地、坐标和导出内容。

需要复核拦截时，在上方 `review-core` 成功后执行以下命令。保持原授权输入环境时包含错误地层检查，未设置原宿主时跳过这一项。工具仅使用刚创建的批次作只读对照。

```bash
python3 -I -B tools/test-catalog.py --source "$KITS" --existing review-core
```
