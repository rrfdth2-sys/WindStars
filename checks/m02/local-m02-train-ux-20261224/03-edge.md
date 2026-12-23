## 03 Windows Edge 离线复验入口

本阶段只跑了 **预检**。已读回 02 的完整包清单、实际索引依赖链、同包原生回执、固定地形和当前 v2 存档解析器。用本机合成起点通过存档解析，反向给入关闭展示的回执会被拒绝。未启动 Edge，也没有读取任何已有浏览器配置或玩家存档。真实画面、触屏、全图共同挂载、性能、Android 均为 **NOT RUN**。

按 01、02、03 顺序在匹配的 R20 独立副本应用补丁。以下示例在该副本根目录运行，依赖使用本机已有锁定版本。每个编译输出目录及同名回执必须原先不存在。保留原件，只向候选目录中的新位置写入。默认开启、显式 0 关闭。

```powershell
$inputs = (Resolve-Path '../../inputs').Path
$env:GOMAXPROCS = '1'
$env:UV_THREADPOOL_SIZE = '1'
$env:NODE_OPTIONS = '--v8-pool-size=1'
$env:WS_PRIVATE_C03_MODEL = Join-Path $inputs 'liora.glb'
$env:WS_RECOVERY_SEALED_FORGE = '1'
$env:WS_M02_UNIFIED_YARD_OPTIN = '1'
$env:WS_M02_UNIFIED_YARD_DOCK_OPTIN = '1'
$env:WS_M02_UNIFIED_YARD_BENCH_OPTIN = '1'
$env:WS_M02_UNIFIED_YARD_SEAT_OPTIN = '1'
$env:WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN = '1'
$env:WS_M02_YARD_SAFE_RELOAD_OPTIN = '1'
$env:VITE_WS_PRIVATE_FULL_PERF = '1'
$env:VITE_WS_PRIVATE_YARD_PRESENTATION = $null
$web = 'evidence/replay-web'
$native = 'evidence/replay-native.json'
node tools/m02-unified-web.mjs (Join-Path $inputs 'field-habitat-v1') (Join-Path $inputs 'return.json') (Join-Path $inputs 'shaft.json') (Join-Path $inputs 'flora.json') $web
node tests/m02-r20-summon-native.local.mjs $web $native
node tests/m02-r20-summon-edge.local.mjs $web $native
```

确认 P0 已释放设备后，在最后一条命令末尾增加 `--edge` 才会使用独立的无头 Edge 实例和临时配置。页面走本机启动器相同的离线 `https://appassets.androidplatform.net/index.html` 地址。只响应已核验的候选文件。不会复用旧用户目录。脚本将检查封闭端、完整 Forge、既有车号、触屏按钮、召车、踏板、退储和制动，回执与截图仅存放到新建的本地 `evidence/edge-r20-*`。截图需要人工审图，功能测试不代表美术验收。不得上传生成的私有内容。
