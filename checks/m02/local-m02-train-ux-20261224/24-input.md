# M02 第 24 阶段 · C03 输入交接

只接入 dfe7baa6e86bb6b177f7e0fa3bfe7477a5e0033d 的 input-ownership.patch 所含五处输入逻辑。原 R8 整文件哈希与当前主入口不同，五组上下文在 P0 第 14 阶段和 M02 整合后唯一匹配。24-input.patch 对应第 23 阶段之后的 src/main.ts。使用前先 git apply --check，回退则先以 git apply -R --check 检查。未替换入口整文件，未新增开关。

在独立 M02 根目录用 node checks/m02/local-m02-train-ux-20261224/24-input.mjs --verify 对现有结果做只读对照。真实按键和指针处理逻辑、原 StandardPad、内存模拟事件。乘坐时 14 个步行键无泄漏，驾驶键优先，松开非持有人指针不再清除跳跃或奔跑。手柄起身后保持不动时 36 步中的残留步行输入从 36 次变为 0 次，回中后恢复。摄影导航按键与起身后技能按键正常。详见 24-input.json。

此处测试输入指令，不计角色实际位移。未运行独立 R8 构建器或移植其他角色候选，未修改存档和物理。原 C03 完整世界仍 HOLD，Web 实际触控与 Android 未运行。
