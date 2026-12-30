# 双庭院批量配方 · 离线审阅

## 先打开工程

私有包解压后，用 Blender 4.3.2 打开 `Example/WindStars-127K-Four-Courtyards.blend`。这份文件已打包贴图，可直接编辑，无需原游戏、Node 或外部素材库。它展示下面的改宽示例。用 Scene 切换花篱庭院和驿车庭院，两案占同一块地，不要叠放。每个场景的 View Layer 01 用于近景，02 用于远景检查。亭阁的远档供手动审阅，树木的运行时切换仍由原工坊决定。

| 场景 | 种子 | 密度 | 默认步道宽 | 示例步道宽 | 道具与植物实例 | 近景三角面 | 远景三角面 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 花篱庭院 | 4713 | 0.625 | 3.15 m | 3.00 m | 10 | 65,957 | 23,926 |
| 驿车庭院 | 4707 | 0.875 | 3.10 m | 3.15 m | 14 | 68,772 | 29,824 |

两案共享 8 个模型，保留原近远网格、7 张内嵌贴图、23 个可编辑材质（含 9 个原版备份）。游戏每米对应 Blender 每米，游戏 (X,Y,Z) 转成 (X,−Z,Y)。修改前另存。需要只改一件时，先在 Object → Relations → Make Single User 分离网格。批量重建以配方为准，Blender 手工网格编辑不会自动回写工坊。

`Example/Recipes/` 有一个 batch、两份原生 `*.recipe.json` 和两份 `*.project.json`。后两类分别供 G04 的 scene-plan 和编辑器使用。相同文本嵌入 .blend 的 Text Editor。正式图形入库尚未验收。

## 从原包恢复默认值

在新的独立可写目录解压工具，保留原压缩包的文件名和原始字节。勿在游戏目录中操作。以下命令使用 Linux Bash、Python 3.11 以上、Blender 4.3.2，均离线运行。私有包已含所需的 `court-source/`。仅使用 GitHub 工具时将 `WS_COURT_TOOLS` 设为 152ebe9 中 `Blender-Workspace-20261224/k127-courtyard/tools` 的绝对路径。

```bash
KITS="$HOME/WindStars-Kits"
python3 -I -B tools/catalog.py list court
python3 -I -B tools/catalog.py verify --source "$KITS" court
python3 -I -B tools/catalog.py build --source "$KITS" --mode blender --batch review-yard-back court
```

`KITS` 指向原 `WindStars-127K-Four-Courtyards-Editable.zip` 所在目录。原包 SHA-256 为 `e6e0389c2819cf751809bfc531f1b9e429e9bcb01776202ae507d8c8f607ccf9`。原包与脚本做摘要核对，无独立数字签名。此模式只读原包的几何、材质、归档摆放和配方，用原 G04 组装函数重新建立场景和视图层。无需 Web、Node、原工坊宿主或完整世界。没有重新测地，不接受改动参数。

在 `review-jobs/review-yard-back/court/` 取 .blend 和 `Recipes/`。每次都换新的 `review-` 批次号。命令以 0 退出且上一级有 `receipt.json` 才算成功。失败时保留日志和已有输出，无自动覆盖。回退时不传 `--court-variants`，在新目录恢复默认值。

## 修改两案并调用原工坊

原生批处理还需要已授权 G04 源及现有依赖、Node 24、Four 的原 ZIP 和该版 Web 资源。变量均指向已有文件或目录的绝对路径，示意路径须按本机更换。原工坊源为 `7af70d50a5335db3a90c691e0fb26a9b685c16b4`，Four 为 `63de75b59f15aaf1cebbc80daa60313360e010ab`。检查 208 份工坊输入、原归档和三份 Web 模型，只读取既有输入。

```bash
export WS_FORGE="$HOME/WindStars-G04"
export WS_ARCHIVE="$KITS/WindStars-R8-63-127K-Four-World-Web-Private.zip"
export WS_WEB="$HOME/WindStars-Four/web"
python3 -I -B tools/catalog.py build --source "$KITS" --mode native --batch review-yard-base court
python3 -I -B tools/catalog.py build --source "$KITS" --mode native --batch review-yard-width --court-variants tools/court-example.json court
```

编辑 `tools/court-example.json` 的副本，将命令中的参数文件换成副本路径。保持两案名称、顺序、原点、标题及候选素材表不变。每案允许修改以下字段。

| 字段 | 边界 | 含义 |
| --- | --- | --- |
| seed | 0 至 4294967295 的整数 | 两案使用不同种子 |
| density | 0.5 至 1 | 按原规则决定每组实例数 |
| width | 2.8 至 3.5 米 | 铺装宽度 |
| margin | 0.6 至 1.2 米 | 生成物离道路等构件的附加余量 |

参数范围仅是第一道检查。编译仍需满足原有坡度、承托、道路净空、素材来源、实例预算与手改保护。只允许落到原包实际登记的六个 CC0 模型和私有亭阁。允许的种子未必都通过。现场曾在第一案尝试 3.35 米，触发原 `CROSS_SLOPE` 警告，整批中止。遇到此类情况查看 `court/compose.log`，调整副本并改用新批次，勿跳过原检查。

## 复核这份步道示例

已有上述三个不同批次时，下面的比对只读结果，不再建模。两案各有 17 份铺装网格顶点发生变化。道路中线、铺装拓扑和材质、地形、亭阁、道具与植被不变。采样的最小道具或植被到路缘距离分别约 1.465 米和 2.044 米。原版的 5 份 JSON 可逐字节恢复。Blender 存盘会带元数据，回退按独立重开后的网格、实例变换、颜色、材质和贴图检查，不要求 .blend 文件逐字节相等。

```bash
python3 -I -B tools/court-compare.py --source "$KITS" review-yard-base review-yard-width review-yard-back
python3 -I -B tools/court-guards.py --source "$KITS" --existing review-yard-width
```

比对命令专用于随附的步道参数。自定义批次查各自的 `receipt.json`。归档证据在 [checks/catalog-court.json](checks/catalog-court.json)。检查包括原生 validate、generate、scene-plan、复用预制组、测地、独立重开和顶点及节点参数的内存修改与撤销。首次回退检查发现旧文件的绝对路径，已仅修复归档读取函数并完成回退验证。比对工具还比对该函数之外的 Python 语法树，所以原生与回退记录中的工具摘要有区别。

## 使用边界

原包 Quaternius Medieval Village 和 Nature 许可见 `Licenses/`，仅适用于原登记的 CC0 素材。亭阁、地表、组合工程和原项目数据为私有审阅资料。相机和太阳灯仅供 Blender 审阅，未增加游戏灯光或碰撞。场景保留原碰撞意图。原生状态仍为 `NEEDS_GAME`，美术审核和正式入库为 HOLD。图形 Studio、实际游戏试走及手机未测试。没有改地图、注册表、联锁、轨道、挡架、存档或签发文件。
