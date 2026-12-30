# 铜矿东壁工坊批处理

## 先打开一份可编辑工程

私有交付包解压后，在 Blender 4.3.2 中打开 `Examples/WindStars-Copper-Wall.blend`。无需宿主、原 ZIP 或联网即可查看和编辑两个新变体。原矿壁 20693 与 20717 的旧工程仍留在原包。

1. 顶栏的 Scene 选择 20694 或 20718。两个场景占用同一个壁面锚点。请分开查看。
2. 在 View Layer 切换 01 近景、02 远景。仅 01 默认参与渲染。两档均可在 Asset Browser 的 Current File 中找到。03 是来自原地层的 335 面岩壁，锁定选择，仅作参考。
3. 先另存副本。改共享网格会同步影响所有实例。只改一个部件时，先将网格设为单用户。晶体颜色可从 Object Color 调整。保留 Lamina 和 mineralLift 两个逐角属性。两档共用原材质，改动后需分别检查贴壁、木排架和矿灯净空。
4. `Examples/GLB` 含四份对应导出。每份只含单个种子的一个档位，所有部件已带世界变换。不要再次套用锚点。原岩面、相机和审阅灯均未导出。原始 XYZ 米对应 Blender 的 X、−Z、Y 米。

| 种子 | 密度 | 晶簇 | 近景三角面 | 远景三角面 | 来源 |
| ---: | ---: | ---: | ---: | ---: | --- |
| 20693 | 0.76 | 5 | 1556 | 256 | 原包 amber |
| 20717 | 1.00 | 7 | 1642 | 256 | 原包 jade |
| 20694 | 0.88 | 6 | 1596 | 256 | 私有包 sun |
| 20718 | 0.64 | 4 | 1508 | 256 | 私有包 moss |

## 从原包回退

用 Linux、Python 3.11 以上和 Blender 4.3.2，在游戏工程与发布目录以外的可写文件夹内运行。首次生成时请把 KITS 指向保留原文件名的 `WindStars-M04B-Copper-Wall-Editable.zip` 所在目录。工具不下载依赖。包内 upstream 提供六份固定版本的原工具。只用 GitHub 代码时，把 `WS_COPPER_TOOLS` 指向 085bc6c 的 `Blender-Workspace-20261224/k127-copper-wall/tools` 绝对路径。

```bash
KITS="$HOME/WindStars-Kits"
python3 -I -B tools/catalog.py list copper
python3 -I -B tools/catalog.py verify --source "$KITS" copper
python3 -I -B tools/catalog.py build --source "$KITS" --mode blender --batch review-wall-c copper
```

该模式从原包的网格与材质库读取数据，根据已测装配重新创建场景。回执中的 `originalForgeCompiled` 为 false。仅允许原始参数。

在 `review-jobs/review-wall-c/copper/` 查收 `WindStars-Copper-Wall.blend`、`GLB/` 和 `Recipes/`。仅批次根目录存在 `receipt.json` 且命令成功退出才算通过。每次使用新的 `review-` 批次名，失败时保留原日志。请勿将其整个工作目录提交到 Git。

`Recipes/*.project.json` 是原 G04 的 L-1 区域测绘，`*.g04.json` 用于 scene-plan，`*.recipe.json` 是 M04-B 装配输入，`seeds.json` 可用于重新生成。只打开 project 不会显示整套矿壁。手工编辑不会自动反写配方、宿主或地图。

## 用统一入口生成新种子

改参数需要原生重测岩面。请沿用已有授权环境，Node 24 与原依赖必须在位。下表变量均为绝对路径。

| 变量 | 已有输入 |
| --- | --- |
| WS_FOUR | 63de75b 的 Four/coach 源快照，含已安装依赖 |
| WS_STUDIO | 7af70d5 版本的工坊源码根目录，使用其编译器 |
| WS_FIELD | field-habitat-v1/districts.json |
| WS_WEB | 同版 Four 的 Web 目录，核对三份原文件的来源摘要 |
| WS_MINE_TEMPLATE | 原 WindStars-M04B-Dry-Mine.blend 文件 |

```bash
python3 -I -B tools/catalog.py build --source "$KITS" --mode native --batch review-wall-a copper
python3 -I -B tools/catalog.py build --source "$KITS" --mode native --batch review-wall-b --copper-variants tools/copper-example.json copper
```

复制[示例参数](tools/copper-example.json)后再修改。保留 schema。每批 1 到 4 项，每项仅允许 name、seed、density。名称为 2 到 24 位小写字母、数字或短横线，首位为小写字母，不能与工作目录重名。不同变体使用不同名称和不同整数种子，种子范围 1 到 2147483647。密度范围 0.58 到 1.10。输入范围合法仍需通过真实岩面、支撑和净空验证。失败时换一组参数和批次名。上表四组已实测。

去掉 `--copper-variants` 并更换批次名即可恢复默认参数。也可遵循上一节，直接从原 ZIP 离线重建。若已按上方批次名完成 a、b、c，使用以下第一行复核。只完成 c 则用第二行。

```bash
python3 -I -B tools/copper-test.py --source "$KITS"
python3 -I -B tools/copper-test.py --source "$KITS" --replay-only
```

## 看预览和复核

`Preview/` 为两个新种子的离线静帧。另做的[离线对照](checks/catalog-copper-views.json)使用同一相机和照明，隐藏参照岩面，分别渲染原网格与导回的 GLB。四组轮廓交并比最低 0.9999984。每像素 32 次采样下，最高平均线性 RGB 差为 0.007315，最大单通道平均偏差低于 0.000105。对照不代表游戏着色器或设备帧率。

只想检查随包样例的两份场景和四个细节层时，在包根目录执行第一行。第二行用于已在本机运行 review-wall-b 的开发环境，会启动单线程 CPU 对照，写入全新的 review-wall-color 目录。首批无需重复执行。

```bash
blender -b --factory-startup --disable-autoexec --offline-mode -t 1 --python-exit-code 52 --python tools/copper-examples.py
blender -b --factory-startup --disable-autoexec --offline-mode -t 1 --python-exit-code 52 --python tools/copper-views.py -- review-wall-b review-wall-color
```

## 导出与验收边界

原始 11 米、25 米细节阈值与 84、161、239 三阶 Ramp 保留在场景记录里，GLB 不安装自动切换器或游戏着色器。Blender 工程保留原材质。通用 GLB 以线性 COLOR_0 与对象色再现基色，用内嵌 16 位 PNG 和 KHR_materials_emissive_strength 表达矿物自发光。自定义浮点属性 `_LAMINA_LIFT` 的 RGB 和第四分量依次保留逐角原色与亮度，第四分量不表示透明度。普通读取器忽略扩展时高亮可能不同。

[原生默认](checks/catalog-copper-default.json)、[改参](checks/catalog-copper-changed.json)、[无宿主回退](checks/catalog-copper-back.json)三批均独立重开。导出前检查父层锚点、求值后的世界坐标与装配。每档从磁盘重开后再次导出、比对原字节并导回 Blender。四个默认 GLB 在回退后完全恢复。复现范围为本次锁定的工具和平台，.blend 自带保存元数据，按结构与可编辑性核验。[33 项拦截](checks/catalog-copper-guards.json)含错误地层和模板，纯离线复核跳过这两项。

原包 SHA-256 为 `139fe6c2bd623793006f45902b1b8ec74507a46ed77834ca39729aeab0b0f9cd`。没有独立数字签名。项目内部的 Lamina、V2 矿灯、晶簇和木排架只用于私有审阅。两件待审外部模型未使用。工坊使用真实 M04-B、G04 命令及两套编译器。没有调用图形 Studio、注册资产或更改正式地图。人工美术和正式准入仍为 HOLD。游戏试走、真机测试为 NOT RUN。没有新增碰撞、实时点光或轨道，无 APK。
