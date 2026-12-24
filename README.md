# WindStars

> **S6 单矿试样 · 仅供审图与独立试走**：[工程、操作、验证与正式晋升阻断](docs/S6_ECHO_STUDY.md)。原版 932 个可落脚测试点中有 233 个在试样里被新岩壁/布景占用，不可覆盖原地图。本次不发布 APK；下文为历史基线。

> **V0.4.0 Build 11**：[集成验收、测试边界与恢复位置](docs/V040_FINAL_HANDOFF.md)。本文中的历史版本说明不作为本版发布步骤。

风与群星之境·开放世界

## 0.4.0 Build 11 · 整合测试版

[安装和存档保护、重建与发行门禁](docs/V040_RELEASE.md) · [工坊 V2 / E09 与 AI 使用](docs/V040_STUDIO.md) · [水体、人物与勘测接口](docs/V040_WATER.md) · [实测记录](checks/v040)

本分支是等待确认的独立候选，不是正式主分支。Android 是独立测试包，不卸载旧应用。以下旧版说明仅作历史参考。

## 0.3.5 · 听云缆车修正

[安装、实测与操作](docs/S2X_CABLE_B10.md) · [建筑净空复现](checks/s2x/cable-clearance.txt) · [车门和牵引回归](checks/s2x/cable-interlock.txt)

古镇索道新泊位避开原建筑，实体滑门随车站互锁，运行带加减速与牵引装置。体验 APK 与原版、0.3.4 Build 9 并装；试新版前先导出存档，不卸载旧版。

## C03 · 角色运动独立测试分支

[全图探索 R23.5 独立体验包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/e9a1fc167ecb3621f00f4dfc9150029174dca748/WindStars-Explore-R23.5.apk) · [全图绕飞演示 · 18 秒](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/1149a1e1dab44237331a7f7c00329ecf25f9b476/WindStars-Explore-R23.5-tour.mp4) · [操作、实录与复测](checks/c03-liyue-r23/README.md) · [风之翼改前改后](checks/c03-liyue-r23/flight-detail.jpg) · [四处起飞视角](checks/c03-liyue-r23/framing-r23p5.jpg) · [矿厅贴顶飞行](checks/c03-liyue-r23/mine-r23p5.jpg)

本分支的 R23.5 从风语草原进入 B24 五层世界。可直接往返地下与空岛，或通过右上角「试验」选择 16 个起点。试验包有单独的应用标识和存档，不会替换正式版。

[动作与物理参数、安装和复验](docs/C03.md) · [18 组游戏原帧对比](checks/c03/compare.md) · [动作测试记录](checks/c03/complete.txt)

基线为下方 S2-X 0.3.4 Build 9 及其缆车修复。C03 体验版可并存，存档独立。请保留旧版。

## 0.3.4 · S2-X 五层连通与立体交通

[安装、玩法、复验及限制](docs/S2X_RELEASE.md) · [连续五层实测](checks/s2x/grand-tour.txt) · [可选朝露西庭数据包](updates/windstars.aurora-garden-0.3.4.wind.json) · [交付文件校验](checks/s2x/SHA256SUMS.txt)

从银月门走进辉晶洞，向东可进矿道环线、蕨林斜井和青铜矿梯。沉星阶道有不下水的密殿干路，悬瀑下另有可潜泳的琉璃暗河。古镇索道、凌霄升降台和三站云舟打通山地与天空；不需要飞行。新增四线九站均可往返与召回。

**原应用请保留，先导出存档。** 本次签名体验包使用独立包名，可与原版并存，不继承原应用数据。原包名套件尚未签名，不能直接安装。以下历史说明中“同签覆盖”不适用于该体验包。

## 历史版本 0.3.2 · 风车花坡与月脉浅河

承接七站基座 88113ee 和五层探索 c56c25f 的首轮画质与矿道升级。核心为 Android 版本码 7 或静态 Web 版，保留世界 ID、存档格式 2 和内容协议 1。安装前在旧版本设置导出存档，使用同签名 APK 覆盖安装。无需卸载或清空数据。Web 版沿用同源地址。浏览器和 APK 不共享本地存储，跨设备用手动导出和导入。

- 风车花坡、湖岸植被和新矿洞为核心内置。沿银月门北行，穿过月拱下坡后，左手是辉晶洞的浅河与木桥。手机初次启动默认低画质，设置中切换到高画质可查看平面反射、近岸折射和后期。
- 地表从流灯古镇沿南侧灯路到听风楼，交互开门，屋内右侧楼梯可登二层。
- 银月门前按 F 或点菱形，向北沿铜轨下到辉晶洞窟，穿过沉钟遗迹到夜镜地湖。靠近石幕按住 Shift 或屏幕的潜水键，穿过后放开上浮。沿北岸上行到星泉密殿。原路向南可返回地表。
- 星落山巅向东可走听云栈道。飞到北侧云栈渡口，向北过桥或向东登上云舟。在甲板中部按 F 或点菱形启航，对岸可召回。途中保存会记在较近的安全码头。
- M 或小地图打开五层星图。顶部显示角色所在层及海拔，选中按钮表示正在浏览的层，点“当前”复位。新增永久地点靠近并落地解锁。红点标出所在位置。
- 可选更新包为 [月脉双庭](updates/windstars.moon-spire-0.3.1.wind.json)。在设置 → 世界扩展与存档 → 导入内容包中选择原始 .wind.json 并确认。重载后在 L0 前往归帆馆、L+2 前往银霄台。卸载该扩展即可退回永久地图。旧核心请先升级，新包不包含引擎。

[全图资源与授权](docs/SCENERY.md) · [本轮验收](checks/visuals.md) · [五层基线记录](checks/strata.md)

## 构建

在 Node.js 22 或 24 中运行以下命令。Vite 开发及构建前自动生成角色、动作和建筑，复制与锁定版 Three.js 一致的 Basis 转码器。交付源码 ZIP 含预制场景模型。Git 首次构建由 Python 3.10+ 自动读取两个固定版本的 GitHub Release，详见资源说明。

```sh
npm ci
npm run build
npm run audit:models
npm run dev -- --host 127.0.0.1 --port 3100
```

- [开发进度](DEVELOPMENT_PROGRESS.md) 记录当前分支、已测内容和继续开发的位置。
- [协作约定](AGENTS.md)、[完整任务](docs/V03_MASTER_TASK.md) 与 [路线](docs/ROADMAP.md) 是当前规范。旧任务中的技术与操作说明见 [V0.2 指南](docs/V02_GUIDE.md)。
- 本轮开发分支为 feature/s2x-connected-network，基于 Build 8 独立接续。main 仅用于审核后的稳定版本。构建产物、密钥、设备存档和依赖目录不纳入版本控制。
- 使用静态服务器加载 dist。Android 包装见 [交接入口](START_HERE.md)，构建默认使用临时签名。
- 第三方组件见 [许可说明](public/licenses/NOTICE.txt)。checks 为本轮记录，verification 为 V0.2 原始记录。

## 独立内容包

参见 [安装、恢复存档与分发指南](docs/UPDATES.md)。下载 .wind.json 文件，在游戏齿轮中的「世界扩展与存档」主动导入。基座 dist 不包含示范包，在 updates 目录单独提供。云岭驿站和云渡星台可以同时启用。

```sh
npm run packs
npm run test:protocol
npm run test:storage
npm run test:remote
npm run test:world
npm run test:update
npm run test:offline
```

## V0.3 S2 循星之旅

直接进入游戏即可探索，七站路线不依赖扩展包。按 M 或点小地图查看提示，追踪橙色菱形。第一次抵达每站会补满龙翼。可按自己的顺序探索，天弦星庭到访后可从地图传送。

1. 从风语草原向东北到流灯古镇，在青瓦茶棚西侧的空地降落。
2. 沿湖向西到银月门，在门前按 F 或点菱形交互，穿过石廊到幽蓝花径。走出石廊再起飞。
3. 向东北到海拔 40 米的渡风台，再向东飞向星落山巅。途中可落地恢复龙翼。
4. 从山巅向北飞，先升到约 105 米，在云栈渡口落地。沿悬桥北行便是天弦星庭。

按 R 或点翼形按钮起飞和收翼。飞行时空格上升，Shift 俯冲，手机按住升降按钮。P 或相机按钮进入摄影，构图线只在取景时显示，保存照片不包含网格。

### 运行与回归

- Android 测试包需要 Android 8 或以上和支持 WebGL 2 的系统 WebView。升级前在设置中导出存档。保留同包名同证书的旧安装即可覆盖升级。签名不匹配时先备份，卸载会清空应用数据。
- 本地预览运行 `npm run build` 和 `npm run preview -- --host 127.0.0.1`。静态部署上传 dist 内全部文件，保留目录结构并开启 HTTPS。浏览器直接打开 file:// 无法可靠加载模块。扩展包单独分发。
- Chromium 可执行文件默认 /usr/bin/chromium，可用 CHROMIUM 指定。执行下列测试前先构建并运行 `npm run packs`。脚本自行启动临时 Vite 服务。

```sh
FAST=1 npm test
MOBILE=1 FAST=1 npm test
npm run test:traversal
node tests/presentation.mjs
node tests/route.mjs
node tests/journey.mjs
node tests/scenery.mjs
npm run test:update
```

本轮证据见 [S2 验收记录](checks/s2.md)。下一个恢复点见 [开发进度](DEVELOPMENT_PROGRESS.md)。

## 静态部署与离线运行

发行包中的 Web ZIP 解压根目录已含 index.html 与 sw.js，可直接部署到 HTTPS 静态站点。完整包请上传 dist 目录的内容。服务器需按原文件名和目录提供 glb、ktx2 与 wasm，不要把缺失资源重写到首页。只给带内容散列的 assets 路径使用长期缓存，保持 index.html、sw.js 和预制模型可重新校验。保留同一来源和部署路径便于继承浏览器存档。仓库附有 netlify.toml。

本地在项目根目录执行 `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist`，打开 http://127.0.0.1:8080/ 。首次联网加载后等待缓存完成，再断网重开。手机使用 APK 时核心资源直接来自包内文件。修改核心渲染需重新构建并重新签名，内容扩展仍导入 .wind.json。

安卓包名为 art.windstars.realm。发行签名不随源码分发，自建测试签名无法覆盖已发布的客户端。不要为了更换签名而在未备份时卸载。更新兼容和测量方法参见 [0.3.2 验收记录](checks/visuals.md)。
