# 开发验收 · V0.3

记录以 checks 的脚本输出为准，早期 S0 原型不代表正式扩展。云端 Linux、Node 24、Playwright Chromium、WebGL2 SwiftShader，独立安卓设备测试未运行。

| 门槛 | 状态 | 证据与限制 |
|---|---|---|
| A01 | PASS | npm ci --offline --ignore-scripts、build、smoke，checks/s0.txt 和 import.txt。 |
| A02 | PASS | tests/world.mjs、world.txt。基座无示范驿站，触屏导入后传送至门外，开门，WASD 上楼取信，三地点和两星光均在。 |
| A03 | PASS | protocol.txt 和 remote.txt 覆盖非法路径、未知文件、摘要、依赖、冲突、协议和版本检查、签名、实际 Range 请求。未对外发布。 |
| A04 | PASS | journal.txt 的事务中断、断网、启动失败与数据截断，以及 upgrade.txt 的实际游戏内版本回滚。未模拟设备文件系统整体损坏。 |
| A05 | PASS | saves.txt 和 world.txt。迁移前原文备份、编号映射、损坏保护、重启二楼、缺包安全返回、再次安装不重复奖励。 |
| A06 | PASS | offline.txt、journal.txt 和 upgrade.txt。已缓存生产版本的浏览器实际断网安装、重启、卸载。安卓系统文件选择和私有存储待真机复测。 |
| A07–A17 | NOT RUN | 后续阶段独立验收。安卓编译、签名核验和楼梯断言仅为部分证据，不能推定整项通过。 |

## 复现

见 UPDATES.md。真实操作以虚拟触屏与键鼠事件驱动，动作模拟按 60 Hz 物理步推进。运行 tests/world.mjs 生成 v03-shots/inn-*.png。完整离线生产启动测试不启用开发调试入口。软件渲染速度不代表目标设备；旧 V0.2 记录仍在 verification 中。
