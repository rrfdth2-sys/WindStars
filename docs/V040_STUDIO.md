# 星图工坊 V2：两条路径共用一个编译器

目标：在本地完成一份可审计的区域修改。工程输入、游戏核心和协议 1 内容不可互相替代。所有示例均在项目根目录执行。安装 Node 24（或 22.18+）、Python 3.10+ 后执行 `npm ci` 和 `npm run assets`。游戏试走需给 `CHROMIUM` 指定本机 Chromium 可执行文件；普通设备可设置 `WS_BROWSER_SANDBOX=1`。Windows/macOS 的浏览器路径与 Linux 不同。

## 1. 人工或 AI 修改

- `npm run studio` 启动本机开发服务，访问终端打印地址下的 `/studio.html?v2=1`，在“设计”加载工程。先保存副本，再选择区域、调整笔刷或道路、检查光源和模型、撤销/重做、查看检查结果及“试走”。只有开发版读取标签页内的临时几何。
- CLI 和浏览器入口共用 `studio/forge/compile.ts`、区域验证、道路采样、E09 目录以及运行时地形数据。示例 `jade-valley.json` 有 77 个实例；下面的增量使它变成 83 个。输出文件需为新路径，不覆盖现有工程。
- CLI 的 `assets` 按中文标签等数据查询；`select` 在指定种子和预算下只选已审核资源。详见 [E09](E09_ASSETS.md)。使用未审核的素材、引擎代码或任意 URL 不是内容修改。

```sh
npm run forge -- inspect
npm run forge -- validate
npm run forge -- edit studio/examples/jade-valley.json studio/examples/jade-edit.json edited.json
npm run forge -- diff studio/examples/jade-valley.json edited.json
npm run forge -- produce edited.json studio/examples/jade-tour.json review-folder
```

**produce** 与旧三参数 `export 工程 线路 新目录` 相同：在新目录重新试走该线路，核对物理、存档和引擎指纹，附上 E09 按需开发子集、未用素材记录和未测区域。仅作为审阅输入，不能用子集替换发行的全局场景。复跑请换目录。不要把此目录作为发行验收凭证。

## 2. 发布前门禁

下列命令缺省使用原示范工程、线路与 `.studio-build/`；要切到刚编辑的工程，给每条命令显式指定同一工程与同一输出目录。多区工程必须给每个区执行一次 `trial 工程 线路 输出目录`。工程、地形、资源、引擎或线路有变化即重跑，不能沿用仓库内旧记录。

```sh
npm run forge -- generate
npm run forge -- trial
npm run forge -- export
npm run forge -- build
npm run forge -- pack
```

- `generate [工程] [目录]` 输出 SVG、编译区域和静态检查。静态通过不代表游戏已运行。
- `trial [工程] [线路] [目录]` 用隔离会话在 Chromium 运行真实游戏，记录实走、乘坐、召回、地面采样、存读档和实际引擎指纹；不占正式档位。
- `export [工程] [目录]`（最多两个参数）只读取并复核全区票据，生成审核过的核心输入。没有正确票据、线路变化、地形不一致或未完成交通双向试乘会失败。
- `build [工程] [目录]` 在相同门禁后独立构建静态 Web，在输出目录下新建 `core-…`，不污染正式 dist。正确产物需通过 `node tests/forge-production.mjs <core-目录> <已核验内容包>`。可用 `python3 tools/forge-web-zip.py <core-目录> <新文件.zip>` 制作离线版，再用 `python3 tests/forge-launcher.py <新文件.zip>` 验证。
- `pack [配置] [目录]` 仅接受原协议 1 的已注册驿站或天空观景台，缺省示例是单独的望灯台数据包。它不是栖灯谷本体，不能包含脚本或任意几何。

## 3. 图形与测试范围

浏览器里不带片段的根地址是正常游戏；审核过的示范核心才识别固定片段 `#showcase=jade-valley`。试走与普通存档隔离。不要双击 file:// 页面。测试的 64 个地面命中不能推出所有地面或全机型都正确；过桥/屋檐遮挡、未采样网格和真机画质需单独复核。

门禁回归：`npm run test:forge`、`node tests/production.mjs`、`node tests/v040-forge.mjs`、`node tests/forge-editor.mjs`；generate 和 trial 后再运行 `node tests/forge-export.mjs`。不同项目不要共用同一输出目录。真实体验以正式 WebGL 和真机测试为准。

## 4. E09 选材与稳定 ID

编辑器与 AI 使用同一个资源表。用 `node tools/e09-assets.mjs query '{"text":"木箱","approvedOnly":true}'` 查已审核 ID。在工程的 `objects[].model`、模型要素及模板 `models` 中，可使用旧名或稳定 ID，如 `qtn:village:Prop_Crate`。生成时归一为已支持的核心名，工程原件不改。例：

```json
{"id":"grove","kind":"forest","at":[122,8,206,"L0"],"radius":17,"count":12,"assetQuery":{"text":"阔叶树","sourcePack":"nature","category":"植被","maxBytes":24000000}}
```

`assetQuery` 和 `models` 二选一。前者仅供散布类模板，不能改变白名单；可筛选 text/category/tags/sourcePack/terrain/style/area/maxBytes/maxMaterials。模板本身的 seed、budget 控制复现和三角面。无合规结果或预算为零时不要强制补满。结构模板用于生成既有驿站等构件，若要布置其周边实例，另添散布模板。

`node tests/v040-assets.mjs` 对照浏览器与命令行的精确区域 SHA。亲自检查资源包：`node tests/e09-pack.mjs .studio-build/districts.json`，再运行 `node tests/e09-runtime.mjs .studio-build/districts.json` 核对材质、LOD、实际放置与物理。发行只用已适配的核心场景；不要把素材候选库、开发子集或 editor 复制到 public。
