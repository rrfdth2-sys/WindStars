# 溪崖岔口灯石 · 入口验收

本次复验用 Windows 单线程串行编译两个独立来源。两组都走统一生产 Web 入口，复用预览宿主的离线地址 `https://appassets.androidplatform.net/index.html`。已验证资源清单和原生输入方案。真实浏览器、WebView2 壳、双指与摇杆事件、截图、全图运行成本、动态列车、安卓实机均为 **NOT RUN**。性能专项运行期间请保留单浏览器时段给该专项。

| 对照组 | 关闭 | 开启 | 净增 | 新模块 | 原生计划 |
|---|---:|---:|---:|---:|---:|
| Windows 恢复快照 | 27,947,490 B | 27,953,423 B | 5,933 B | 5,653 B | 665 步，15.344277 m |
| 公开源码复验 | 25,808,250 B | 25,814,178 B | 5,928 B | 5,653 B | 355 步，15.321531 m |

原始明细见 `verification.windows.json` 和 `verification.public.json`。各自 93 → 94 个文件，灯石模块 0 → 1，同一来源内借用资源指纹一致。Windows 恢复快照使用已有角色和只读观察器。公开源码使用 `public-replay.json` 的 390 个文件，补齐经 Git 核实的 vite.config.ts、两个 u01 构建模块、既有交接回执和井口触控脚本，再应用本次构建器改动和两个测试。公开版本没有本机观察器，读取统一车场原有的只读坐标。两版的角色和摇杆处理不同，请分别对照。运行中 Vite 提示原有大块超过 500 kB，Rapier 提示旧初始化参数。

## 本机操作

在有既有固定输入和锁定依赖的独立工作副本执行。默认从 `../../inputs` 只读，也可用环境变量 `M03_INPUTS` 指定。每次构建和截图使用未占用的新标签。缓存和资源只进入本目录下已排除的 `private/`。构建器的验证开关限于这次检查，避免向共享 node_modules 写临时配置。公开构建器只在该开关下统一 Windows 清单分隔符。

```sh
node tests/m03-creekwind-web-build.local.mjs --preflight
node tests/m03-creekwind-web-build.local.mjs --build trial1
node tests/m03-creekwind-web-build.local.mjs --verify trial1
node tests/m03-creekwind-fork-web.local.mjs --plan trial1 day
node tests/m03-creekwind-fork-web.local.mjs --plan trial1 dusk
```

仅在性能专项释放浏览器时段后串行执行以下命令。已验证本机产物的现有标签为 `b1`，复用时先执行 `--verify b1`。脚本使用单个无头浏览器和隔离上下文。所有资源走本地拦截，合成旧存档从原有土路起步。不要上传私有构建目录、模型、原始截图或用户存档。

```sh
node tests/m03-creekwind-fork-web.local.mjs --run trial1 day review1
node tests/m03-creekwind-fork-web.local.mjs --run trial1 dusk review1
```

复核沿途接近、岔口、双指近景、西径、折返、回到起点六个机位。两组都须保留原存档键，真实触点到达，转身与步道视线通畅。开启组还须核实 3 处地形支承、无新增物理对象、近景可见、灯座和层石无空隙、铜边不闪烁、图案和旧地标不会互相遮挡。脚本的自动通过仍需人眼审图。失败时保留对应目录和 HOLD 回执。清除显式启用变量并重编即可回到默认关闭状态。
