# P0-128 · 回程分区复核及回退

## 公开证据

在本目录执行 `python3 -B check.py` 可复核 [原生结果](summary.json) 的计时、调用量和分类合计。无需私有世界即可重算表内指标。完整模拟和 SHA 比对需有授权的 Four 原始目录。

- [owners.csv](owners.csv) 给出 79 个创建模块、调用者、物理类型和形状组合。每种组合列出总件数、原始成员留存数、原始成员启用、当前启用、纳入求解分区、求解时临时关闭、求解时仍启用。原始成员指首次安装完成、启用分区之前记录的身份。启用状态均由同一 Rapier 世界直接读取。
- [roles.csv](roles.csv) 将最大的焊接回程组按原载荷的 96 个角色拆分。固定模型采用原 Float32 坐标减参考点的生成顺序，核对实际平移和安装顺序。SHA 固定为 `33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868`。未公开网格、顶点、原始堆栈、地图文件或用户档。
- [timings.csv](timings.csv) 的 thread 为当前线程的用户与系统 CPU 时间之和，其他时长为嵌套的经过时间，均为微秒，不能相加。以取整后的中位数及最近秩 P95 报告。build 仅用于完整更新发生时的原生调用区间，外围启用位切换计入整步。maskWrites 为临时开关，residentWrites 为持久休眠集合的写入增量，完整查询树重建包含在后者中。masked 是二者合计屏蔽的件数，不可从步间启用数再扣一次。
- [summary.json](summary.json) 含四局状态摘要、原始结果 SHA、控制与候选故障对照摘要、各阶段的逐项结果。数据来源是原生 Vite 模块加载与相同的模拟步抽取。原始入口和资产清单、上一轮工具与主机均在运行前重新核实。独立普查、故障用例和候选计时互不混算。

## 补丁

[候选差异](candidate.patch) 只涉及三个文件，针对干净 Four。挂载时按经验证的焊接来源隔离原生成器的静态成员。原有求解分区执行静态成员休眠和同一步唤醒。原有几何保护层覆盖原生查询、对象读取、全树更新和未知情况的恢复。原生主机通过内存替换验证 [changes.json](changes.json)，对应差异已经 [正向应用并反向还原](reversal.json)。TypeScript 5.9.3 共加载 339 个项目根文件，确认三个替换模块均编入，零诊断。

只在独立源码副本的 coach 根目录执行 `git apply --check --whitespace=error /path/to/candidate.patch`，随后按需使用 `git apply /path/to/candidate.patch`。仅在保留原 Four 全部选项的私有构建中把 `VITE_WS_PRIVATE_P0_STATIC_128` 设为 `"1"`。移除该开关并重新构建即停止跨步休眠，完全回退可执行 `git apply -R /path/to/candidate.patch`。生产源码和原私包未应用补丁。单独关闭开关已在分区级测试，完整关闭版生产运行未测。

## 私有环境复现

需要已有的 P 目录，包含原 Four、输入、webA、nA-walk6 和 Y 指向的 spawn-idle 工作目录中的原版 r3 主机及结果。L 为 [ce6086ec 的原生工具](https://github.com/rrfdth2-sys/WindStars/tree/ce6086ec6d53c1ebe3cc816f04604ca18d37642a/checks/p0-128-four-20261229)，F 为 [249fab6f 的主机生成器](https://github.com/rrfdth2-sys/WindStars/tree/249fab6f610b40566beb57f3845f8d5bdc1acf6f/checks/p0-128-four-idle-20261229)。仅复用 F 的 A 原版生成路径，不带入车场候选。D 指向本目录的独立验证副本，Z 为空的私有结果目录。以下命令会写入该副本的结果表。Node 24.24.0、Rapier 0.17.3。云端测试使用 CPU 8，其他主机按实际亲和性设置。

```sh
set -eu
cd "$D"
python3 -B patch.py "$P/Four/coach"
python3 -B reversal.py "$P/Four/coach" "$Z"
(cd "$P/Four/coach" && node "$D/type.cjs")
for pair in map:census test2:probe A1:A B1:B B2:B A2:A ref:baseline
do
  nice -n 16 ionice -c 3 taskset -c 8 python3 -B run.py "$L" "$F" "$P" "$Y" "$Z/${pair%:*}" "${pair#*:}"
done
python3 -B owners.py "$Z" "$P" .
python3 -B check.py "$Z"
(cd "$P/Four/coach" && node "$D/native-cases.mjs" "$Z/native-cases.json")
cmp native-cases.json "$Z/native-cases.json"
```

各次 `run.py` 的末尾加 `verify` 可只比对已生成的主机字节。已对一份普查、两份玩法对照和四份 ABBA 主机执行此检查。首个诊断脚本因局部标识符与原入口冲突，在运行前解析失败，隔离作用域后使用 test2，未将失败启动计入样本。
