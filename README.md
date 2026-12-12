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
