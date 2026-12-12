# F02 测试报告
日期：2026-12-12
参考基线见 BASELINE.txt。环境：Node.js 22.16.0，TypeScript 5.8.3（本地已有编译器）；Node 内置 test runner。运行 `npm test`，严格 TypeScript 编译 PASS。

| 测试组 | 数量 | 最终实际结果 |
|---|---:|---|
| F02-01 NPC | 7 | PASS 7/7 |
| F02-02 探索 | 13 | PASS 13/13 |
| F02-03 摄影 | 9 | PASS 9/9 |
| F02-04 提示、标记、快照 | 8 | PASS 8/8 |
| 合计 | 37 | PASS 37/37 |

另行执行 F01 原源码类型兼容检查（PASS，exit 0），以及从已编译 F01 `dist/dialogue.js` 运行两名 NPC 的校验、开始、查看、选择（PASS，action 为 null）。可选复现：`node tests/f01-compat.mjs /path/to/built/F01`。不计入 37 项单测。

## 首轮失败及修复
首轮 35 PASS / 2 FAIL，见 first-run-output.txt：`reject wrong region, layer, floor and invalid coordinate` 与 `nearby hint, different layer and range rejected`。原因是 F02 初版误用普通 ID 正则检查层级，拒绝原工程合法的 L+1。修复 F02 的层级校验为原 `src/core/protocol.ts` 的完整 LAYERS 枚举。未修改原工程或放宽测试断言。额外加固稀疏坐标/ID 数组校验。修复后重新编译、全量运行，37 PASS / 0 FAIL。

关键覆盖：对话分支和过期选择；1000 次重复发现；范围边界、跨层/跨区域；显式收集和读档后防重；卸载目录保留旧记录；摄影进入/退出状态恢复、非法参数与构图辅助；标记去重/上限；快照校验及序列化往返。

## 尚未执行
- TypeScript 5.9.3 精确版本复测：NOT RUN（当前仅有 5.8.3）。
- 当前主工程合并、构建、渲染、真实地图可达性/遮挡、摄影 UI/按键：NOT RUN（无完整工程工作树，尚未集成）。
- 原游戏存档导入/导出、跨页面/跨设备 sidecar 事务：NOT RUN（宿主尚未接入）。
- Android 真机、性能、手柄/触控：NOT RUN。
- F01 第一阶段运行验收：不属于本次测试，未重跑。

F02 纯模块通过，不等于游戏端验收通过。未发现已复现的原游戏缺陷，也不据此断言原游戏不存在缺陷。
