# S5-A 离线可行性小样（开发审阅，不可安装）

从仓库根目录运行：

```sh
python3 -B design/s5/check.py
node design/s5/legacy.mjs
npm run test:protocol
```

- Python 3.10+ 标准库；Node 24 可直接加载仓库中原有的协议 1 TypeScript 模块。无需下载或连接任何服务。小样仅写自己系统临时目录中可自动清理的合成 SQLite；不访问配置、个人存档、安卓设备或运行资产。不要把这里的 SQLite、JSON、`s5.spike` ABI 或命令当成可安装的协议 2。
- `spike.py` 验证固定根对下级 manifest 和数据清单的全覆盖，证明有界块校验/复用及单库 generation journal；试验光标是两个确认阶段，正常完成前上一代仍 active。断点源通过内存半仿真响应提供，SHA-256 以实际合成字节计算；没有真实 CDN、CORS 或 HTTP 实例。对 V2 内容可信根只是测试注入，不模拟签名；实际 P-256、容器和 GPU 挂载仍须另行实现。
- `check.py` 以确定性合成字节跑计划、缺块、校验/续传、溢出、SQLite WAL 进程中断和回退等对照；`legacy.mjs` 则真正运行 `src/core/protocol.ts` 未改的代码和仓库中的五份原版更新。所有 PASS/NOT RUN 见本目录 checks.txt。
- `contract.ts` 和 `jade-gate.proposal.json` 是完整设计的类型/示意输入；六类字段的哈希/ID 为图例，**不是小样的素材、闭包、试玩场景或审批证据**。不能从样例生成生产包。真实兼容的发版方案见 [S5-A 总设计](../../docs/S5_A_ARCHITECTURE.md)。
- 安全和性能边界：本地模拟序列化、闭包重述和 SQLite 结果不代表 IndexedDB 的事务时序、WebView 原生权限、真机帧率、抗署名篡改或实际水/洞的接缝可走。除合成试验加实际 V1 解析器之外，其余为设计、NOT RUN。
