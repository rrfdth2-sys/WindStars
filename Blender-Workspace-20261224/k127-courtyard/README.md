# WindStars · 127K Four · 可编辑 G04 村庄庭院

同一套原生配方生成花篱和驿车两份独立设计。既有工坊负责生成、校验、复用预制组与导入导出。Blender 保存两套场景、两档细节、可编辑材质、原始坐标、实际可见地表和步道。这里仅分发参数化工具和脱敏回执。私有交付包内的直接使用方法见 [GUIDE.md](GUIDE.md)。

| 输入或约束 | 本次核对 |
|---|---|
| 127K Four | `63de75b59f15aaf1cebbc80daa60313360e010ab` 对应的私有 Web 包。三份同源 glTF 为 pavilion、pavilion-far、scenery。 |
| 原工坊 | 云端已有 `7af70d50a5335db3a90c691e0fb26a9b685c16b4` 宿主。独立核对 208 项输入。Four Web 包不含编辑器源码。 |
| 12 月 24 日对照 | `088a9354f4f7632decec0664436c6e36489f220b`。原 G04 样例、配方生成器和登记数据一致。编译器有差别，原样例的编译结果已复核。 |
| 资源范围 | 只读已有项目和本地已授权包。私有亭阁与已登记的 CC0 素材。无下载、模型替换或角色改动。 |
| 坐标 | 一单位一米。游戏 X、Y、Z 依次映射为 Blender X、Z、负 Y。矩阵采用同一基变换。 |
| 评审边界 | `ART_REVIEW` 与 `NEEDS_GAME` 保留。无发布授权。新增轨道 0 米。 |

## 从空目录批量生成

在具备已授权原件的隔离环境运行。需要 Python 3.11 或更高版本、Node 和宿主原有依赖、可用的单个无头 Chromium，以及带 glTF、NumPy、Cycles 的 Blender。本次使用 Node 24、Chromium 158 和 Blender 4.3.2。不要在用户正在使用的浏览器配置中测试。程序为 Studio 单独创建临时配置。Linux 下检测到已有 Chromium 或内存不足时会停止入口验证。

以下变量应指向现有路径。不要把凭据、用户存档、原工程或输出物放入 Git。命令从本目录运行，输出父目录需已存在，作业目录和目标包名必须尚未使用。

```sh
export WS_FORGE=/path/to/authorized/forge-host
export WS_ARCHIVE=/path/to/authorized/Four-Web-Private.zip
export WS_WEB=/path/to/authorized/Four-Web/web
export WS_CHROMIUM=/path/to/existing/chromium
export WS_BLENDER=/path/to/existing/blender
python3 -B tools/batch.py --job /private/jobs/g04-01 \
  --output /private/delivery/g04-01.zip --stills
```

省略 `--stills` 可跳过两张 CPU 静帧，重开和原工坊验证仍会运行。默认配置为 `tools/batch.json`。在私有目录复制参数表后用 `--config /private/config.json` 指定。正常模式遇到已存在的作业目录会停止。对于已通过检查的独立作业，`--package-only` 只复核与打包，仍要求新的目标文件名。不要将它用于跳过失败的检查。

### 参数与复用

- 只使用原 `village_courtyard` 和已批准的 G04 调色板。每批 1 至 4 份独立工程，名称为小写字母开头的 2 至 24 位小写字母、数字或短横线。标题为 1 至 26 个字符。
- 该工具将 `density` 限在 0.5 至 1，`width` 为 2.8 至 3.5 米，`margin` 为 0.6 至 1.2 米。`seed` 为非负 32 位整数。使用原工坊校验、碰撞和净空规则。扩大参数范围或更换材质须另行验证。
- 每份项目分别选取同一个通过地形采样的邻近点，使用原模板前缀。不要把两个变体合入同一区域。现场景为宿主地表上生成的局部候选。未执行地形笔刷或改写 Four 地图。
- `Forge/*.project.json` 为 Studio V2 下载件，含可复用预制组。`Forge/*.recipe.json` 是原生场景参数。单独重建可在隔离宿主使用 `node tools/forge.mjs scene-plan - /private/flower-court.recipe.json review-flower`。原工坊会生成隔离候选，区域与对应工程一致。额外预制组由 `compose.mjs` 添加，包含登记实例。
- 生成的 .blend 可以脱离宿主编辑。手工网格编辑不会自动转成新的工坊资源或参数。亭阁远模仅供美术检查。原游戏的动态风、亮度后处理与设备性能需要在游戏环境检查。

## 核验方法与已知差异

1. `sources.py` 对比整包、包内选中原件、已展开原件、原宿主源码和依赖锁摘要。不会解包完整游戏。未传入场景文件、贴图、存档或许可证以外的额外素材。
2. `survey.mjs` 和 `compose.mjs` 只读附近地表，调用原生生成器、登记表、编译器、预制组和重复放置接口。保护人工修改。密度决定实例总量，模型组合与落点仍由原构造规则决定。
3. `native-cli.mjs` 与 `review.mjs` 分别执行 validate、generate 和独立 scene-plan。三个入口及 Studio V2 下载后的编译结果必须给出同一份区域摘要。使用编辑器导出按钮只下载工程，未运行发行用的 export 或 pack。
4. `capture.mjs` 在隔离试用数据中执行原地形、基础设施、实例与碰撞构造器。比较地面、步道路面射线、亭阁底座、实例颜色和树木切换边界。仅捕获本地可见三角面。真实场景建造器和碰撞世界的检查不包含完整游戏试走。
5. `studio-check.mjs` 打开原 `studio.html?v2=1`，校验三份模型响应、界面导入、保存、下载、重编译及浏览器错误。仅允许本机服务和页面内部资源。
6. `courtyard.py` 和 `pigments.py` 保留共享网格、锚点、图像、贴图槽、恢复用材质和静帧叶色节点。单线程保存后由另一进程重开。比对实际视图层求值、存盘变换、工坊坐标、原三角形和浮点颜色。近远亭阁共用源顶点池。远模有 19,741 个未引用源顶点，完整池与用到的索引极值相差约 7.5 厘米。用面片引用的顶点比对可见网格，另验完整池，未放宽误差阈值。
7. `batch.py` 以白名单打包，重新读取全部成员，验证 CRC、逐字节内容及许可文件。脚本不会提交或上传任何文件。

## 验收记录

| 记录 | 作用 |
|---|---|
| [forge.json](checks/forge.json) | 原件、宿主、原样例、参数变体与预制组复用 |
| [runtime.json](checks/runtime.json) | 原生 Studio 文件往返、真实几何、碰撞采样与实例切换 |
| [blender.json](checks/blender.json) | 独立重开、内嵌贴图、面数、坐标误差与索引基准 |
| [delivery.json](checks/delivery.json) | 交付包摘要、两种原生配方复建和一键更改密度的独立测试 |

未在 Windows Blender 5.3 或 Android 上运行。未进行完整游戏试走、真机帧率测量或美术签核。主线、正式地图、G、B25、既有 PR 和归档轨双挡架均保持原状。
