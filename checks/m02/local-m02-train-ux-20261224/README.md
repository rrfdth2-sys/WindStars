# 银岭召车展示 · R20 独立 Web

## 01 构建入口

本目录只交付针对本地 R20 源码的精确补丁、测试和脱敏回执。分支取自铁路候选 `8ae43c35dff1f7892139c4096bf613ee5a48edcb`，其上游含 `fde824701558c054ab932d8bfecad3a937d587ed`。原仓该树没有本机复用的矿车展示和面板模块，构建脚本也早于本机 R20 接入。对照本机根目录及 src、src/cartography、tools、studio/forge、tests 直属的 607 个源快照文件，578 个 Git blob 相同，15 个不同，另有 14 个本地独有。故不替换该树的运行源码，也不把独立快照当作历史提交。

本地先核对 `01-files.json` 的 before SHA-256 和原有 `m02-yard-mine-preview.local.ts`、`m02-yard-panel.local.ts`。在对应 R20 隔离副本执行 `git apply --check 01-r20-yard.patch` 后应用。使用已核验、封闭接收端且启用静态上下车、座位、安全重载的原 R20 全图 Web 配置，分别在不设置展示开关及显式 `VITE_WS_PRIVATE_YARD_PRESENTATION=0` 时调用 `tools/m02-unified-web.mjs`，各用新的独立输出目录。随后执行 `node tests/m02-r20-summon-build.local.mjs ON_WEB OFF_WEB`。

`01-build-ab.json` 记录两份编译产物的入口依赖链、库存哈希、特征及差值。关闭时精确复现既有 93 文件清单，开启时启用原车身、门、轮组、配套面板和回读。未改变车辆、碰撞及调度逻辑。此阶段只验构建。实机、浏览器画面、性能和签发均未运行。不包含模型文件、构建产物、存档或私有输入。回退可在重建前设置上述关闭开关或在对应副本反向应用补丁。
