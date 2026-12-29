# 风梢草 · Studio 仅待审预览

此工具在原星图工坊 V2 的独立开发入口加载一项 E10-B 技术候选。两份 G04 森林小径底图只读。可以使用原工坊的地形采样、预制组、视口、文件选择与下载能力，在已核对的锚点增减草簇、保存、下载和重开。每一株均无碰撞。该入口只用于审阅，不能发布或试走。

| 工程 | 种子 | 最多放置 | 满载三角面 |
| --- | --- | --- | --- |
| 林间缓坡 | 4101 | 4 株 | 620 |
| 林缘草地 | 4307 | 6 株 | 930 |

## 打开私有包

1. 将小包解压到新的私有目录。保留原有 Studio、Four Web 资源和依赖。包内不含完整游戏或宿主源码。进入解压目录，用 `sha256sum -c SHA256SUMS` 核对文件。包内如有 `Preview`，可先看两张真实视口截图。
2. 在已有的 Linux 开发环境设置两个绝对路径。请使用已授权的只读副本与原依赖，参考版本为 Node 24、Python 3.12。不要把解压目录或缓存放在源码树或运行时目录内。
   - `WS_STUDIO` 指向原 Studio 工作树 `7af70d50a5335db3a90c691e0fb26a9b685c16b4`，含 studio.html、studio/forge、src 和已安装的 Vite、Three.js、TypeScript。
   - `WS_WEB` 指向 Four `63de75b59f15aaf1cebbc80daa60313360e010ab` 原 web 资源目录，需有 scenery.glb、pavilion.glb、pavilion-far.glb、liora.glb、strokes.ktx2 和 basis 目录的两份转码器文件。预检根据 Tools/candidate-pins.json 逐项核对。
3. 在解压目录运行以下命令。第一条 Node 命令只做文件和入口检查。第二条命令启动本机回环开发服务，终端打印完整网址。

```sh
export WS_REVIEW_KIT="$PWD/Candidate"
export WS_JOB="$(mktemp -d)"
node Tools/candidate-static.mjs
python3 -B Tools/candidate-session.py serve
```

4. 用独立浏览器配置打开终端中的 127.0.0.1 地址，保留 `/studio.html?v2=1&pending=1`。在顶栏主动勾选「仅待审预览」。载入期间全部旧版入口停用，预检失败时不应继续。
5. 新建林径，或点「导入待审工程」选择 `Projects/4101.start.review.json` 或 `Projects/4307.start.review.json`。点击「从候选快照载入」或「导入已登记的 GLB」并选择 `Candidate/From-E10B.glb`。用「放置一株」「撤回一株」调整数量，也可一次放满。使用「聚焦草簇」「隐藏候选」检查落地和原林径。
6. 「保存草稿」使用单独的浏览器键，包含版本指纹、工程与种子。切换前先保存。相同本机端口和同一配置下，可选择对应样板再点「载入草稿」。取消勾选会清掉当前未保存的摆放。
7. 跨浏览器请用「下载待审工程」。在全新配置勾选后导入下载的 `windstars-4101.review.json` 或 `windstars-4307.review.json`，系统会重新解析候选、重新编译底图和校验挂点。请用右侧 ID、指纹和数量核对内容。包内同种子的满载文件仅在图形验收通过后收录。
8. 结束时关闭专用预览页，在启动终端按 Ctrl+C 退出服务，释放共享渲染锁。回退时保留所需的下载文件即可。原 Studio 与正式数据从未安装本扩展。

仅供受信本机开发环境，不配置公网转发。Linux 启动器独占 `/tmp/windstars-render-serial.lock`，默认排队 1200 秒，可用 `WS_LOCK_LIMIT_SECONDS` 控制。其他重型浏览器、内存或磁盘不足均会暂停。只有外层已经持有同一把锁时才由外层传入 `WS_RENDER_SERIAL_HELD=1`，平时留空。

## 身份与准入

- ID 为 `ws-review:wind-grass:Grass_Windswept_01`。E10-B 版本指纹为 `5f580405207d26ac1eb83ce5784c721f59d4f9f628d298a20f32f473615f56d5`。
- GLB 字节 SHA-256 为 `a14dfcfd1793ee3d2571b6e439898254e930d0b09b245e50d0fabc3967189a3a`。该摘要与 E10-B 版本指纹用途不同。重开同时绑定几何、归一化模型和纹理摘要。候选源于 Quaternius 的 CC0 Stylized Nature MegaKit 中 Grass_Common_Short，保留原贴图。WindStars 已在 Blender 单独编辑草叶并经 E10-B 技术登记。授权原文见 Candidate/License_Standard.txt。
- 私有包使用已核对的登记快照，registered.json 中相对文件名描述原索引，包内只提供经该索引导出的单份 GLB。源码验收可查询两个原始独立候选库及登记历史。遇到宿主、模型、版本或底图不符应停止使用并重新核验。
- 待审文件使用 `windstars.studio.review.1` 和 `review-only`，且 `runtimeApproved` 固定为 false。允许的摆放为已测挂点序列的前若干项，没有任意场景合并、改 ID 或碰撞开关。正式 V2、运行时登记和发布链继续拒绝该候选。
- 位于 Checks 的 contract 只覆盖原生编译与数据合约，boundaries 记录正式 CLI 与运行时拒绝结果，snapshot 记录篡改反例，projection 仅记录离线 Three.js 解码与视锥投影。只有独立 studio 图形回执同时存在时，才表示完成真实页面、图像差分和浏览器冷重开验收。图形验证不代表美术批准、正式游戏试走、真机性能或 Android 测试。

## 从源码复验

仅在已有全套私有原件的开发树使用。沿用 README.md 和 GRASS.md 中的 WS_FOUR、WS_FIELD、WS_STUDIO、WS_WEB、WS_E10、WS_GRASS 和 WS_CHROMIUM。WS_GRASS 指向已完成回传、含两套独立索引和 Blender 验收结果的旧目录，须与版本固定表吻合。WS_JOB 使用全新的绝对路径。每次图形验收使用新的 gui-数字编号，避免覆盖。生产拒绝测试在 WS_JOB 私有目录下运行。

```sh
unset WS_REVIEW_KIT
node tools/candidate-contract.mjs
node tools/candidate-boundaries.mjs
python3 -B tools/candidate-package.py stage
node tools/candidate-snapshot-check.mjs
node tools/candidate-geometry.mjs
WS_REVIEW_KIT="$WS_JOB/Candidate" node tools/candidate-static.mjs
export WS_TEST_RUN=gui-01
python3 -B tools/candidate-session.py check
```

若共享渲染资源不可用，且未运行图形验收，可先用 `python3 -B tools/candidate-package.py preflight` 生成单独标记 HOLD 的预检包。此模式只提供两个未放置的输入工程，不打包任何满载工程或图像。

正式收录图形结果前先确认图形回执通过并检查两张原图。执行 `python3 -B tools/candidate-package.py pack` 时要求存在私有 delivery 目录且目标 ZIP 尚未创建。工具逐字节对照实际浏览器下载、冷重开复下载和原 CLI 拒绝的输入，按白名单打包，再回读全部文件。私有快照、工程、模型和图片不进入 Git。
