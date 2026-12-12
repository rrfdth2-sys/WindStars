# WindStars
风与群星之境·开放世界

## V0.3 集成入口

在 Node.js 22 或 24 中运行以下命令。Vite 开发及构建前自动生成角色、动作和建筑，复制与锁定版 Three.js 一致的 Basis 转码器。源码包含美术生成器和 KTX2 成品，无需额外下载模型。

```sh
npm ci
npm run build
npm run audit:models
npm run dev -- --host 127.0.0.1 --port 3100
```

- [开发进度](DEVELOPMENT_PROGRESS.md) 记录当前分支、已测内容和继续开发的位置。
- [协作约定](AGENTS.md)、[完整任务](docs/V03_MASTER_TASK.md) 与 [路线](docs/ROADMAP.md) 是当前规范。旧任务中的技术与操作说明见 [V0.2 指南](docs/V02_GUIDE.md)。
- 开发分支以 develop 为基线。main 仅用于审核后的稳定版本。构建产物、密钥、设备存档和依赖目录不纳入版本控制。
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
