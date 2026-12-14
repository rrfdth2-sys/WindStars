# M01-A2 启动审查：聊天源归档与配置门禁

从用户直接发来的 Claude 中途交接取回 10 个完整源码段（9 个 TS + 1 个 JSON），按聊天正文确定原文及换行长度，不执行外部 shell。私有源快照 SHA-256 `932227ec38387d847f49b0d810200485816d2baadf6411ee81dcec308454c080`，其中原始 `physics/config.ts` 为 `58f176c87360800e3d42335e68830c64651779631b02bb1b364397822536c71f`。该归档是聊天源码的忠实恢复，不代表收到 Claude 可构建 ZIP、完成的原生宿主或完整验收。

- 与精确 Transit A 原包组合做 TypeScript 基线：`physics/sim-motion.ts` 使用了 A 原件未导出的 `MotionModel`，全包 **FAIL**，不是已集成产物。不能把缺失接口补 types 假装真的有运行逻辑。
- 独立配置补丁拒绝缺失/额外字段、类型与数值错误、无效步长、畸形轮缘参数以及不受保护的 monitor-only 模式，无副作用。局部 TypeScript PASS；Node 13/13。派生 `physics/config.ts` SHA-256 `ef4a8c153879f9d36c2cd9d525237b2321a3802af51a00ec11eea32f0c9ede07`。这一步只修审查器；只有候选宿主真正接线时才可由它决定拒绝启动。
- 源文件中的空车 600kg、满载 1600kg、轨距 0.9m、车宽 1.0m 及制动参数均为未校准的候选。不能覆盖实际通过过 A/P v2 测试的 280kg、1.00m 轨头内距/1.06m 中心距、相同轨距下的 2.40m × 1.24m 动态车。候选数值在简化模型中通过 6%/12% 验证，不代表真实车体通过；满载验证拒绝直接套用 22% 步行坡度。
- 原 B2 4m 实体换装名义直行可过；扰动时抬升/卡住，见 [P 留存负例](https://github.com/rrfdth2-sys/WindStars/blob/302760c15efe5c29caed06f69c105a627ea20819/docs/M01P_B2_SINGLE_STRAIGHT_SWAP.md)，B2 动态准入 HOLD。不能让 A2 虚拟轨约束掩盖真实支撑缺口。
- 下一项是使已验证的真实接触继续作为唯一承托/挡块接触来源，在 A2 数学上仅审查力和安全状态。不修改正式交通/游戏引擎/存档。实际 A2/Rapier 实车、弯道、斜井、升降与 Android 仍 **NOT RUN**。

复跑：在只读原件的临时副本中应用 `studio/forge/partner-a2/m01-a2-config-shape.patch`（`patch -p1`），把同目录的 `m01-a2-config-shape.test.mjs` 放到临时工程根；使用 Node 24 运行 `node --test m01-a2-config-shape.test.mjs`。[实际记录](../checks/m01-rail/a2-config-shape-tests.txt)。
