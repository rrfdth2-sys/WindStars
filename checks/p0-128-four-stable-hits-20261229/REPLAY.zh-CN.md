# 复现和撤回

## 验证范围

[原版清单](origin.json)锁定 857 个源文件、101 个网页文件。[运行记录](evidence.json)列出本次程序、入口片段和 Rapier 0.17.3 绑定摘要。[反向检查](reversal.json)核对两处原有文件在内存中正向应用、反向还原后的摘要。新增的独立模块只在测试宿主中安装。使用原项目编译选项加载三个模块，339 个根文件，[TypeScript 检查](typecheck.md)没有诊断。未写入 Four 目录。

- [host.mjs](host.mjs) 读取前次已核对的网格生成器、单段卸载器和成员检查器。仅在内存中向批量登记、注销和异常恢复边界增加回调。原生可见对象和索引均由旧夹具核查。用于这次受控试点的世界适配器只转交实际使用的三个查询和固定步调用。没有全局方法替换，未重跑上一轮的测试主机。主程序仍有其他裸引用、求解区缓存和接触回调未接入，不能把本次代次验证推广到任意旧句柄。
- [sword.mjs](sword.mjs) 执行原 `SwordAssist.supported`、补丁后的 `Physics.swordFloor` 和干地条件下的原 `Adventure.plantSite`。胶囊随检测点受控定位。CSV 中 f、r、i 分别为顺序、逆序和交错，owner 0 是水平面，1 是斜面，dx32 单位为 1/32 米。归档 A91 是原全驻留对照。原斜面法线阈值不变，等距改选可承载平面是明确的玩法取舍。一个碰撞体内部多三角面的返回顺序仍由 Rapier 决定。
- [ownership.mjs](ownership.mjs) 从首个原生三角形产生探针，自由选择最近实体。每组都实时比较逻辑 ID、距离和法线，不发布原地图坐标。CSV 中是首次命中的逻辑 ID 摘要、命中数值及四次代次。使用 [classify.py](classify.py) 读原始构件名单独立核对[所属角色](roles.csv)，保留常驻横撑的反例。实测槽位误指路径只用于诊断，未对失效对象执行写入。
- [play.mjs](play.mjs) 使用真实车辆查询表达式、实心过滤器、站台落脚、八段转乘净空以及实际 RailCart。刹车输入为受控直线、固定车体包络和真实障碍，没有安装新轨道。S43 使用原状态机配合受控锁、见证和实际重叠读数。井台只提取原门锁及平台判定，使用受控端口和空的固定接缝清单。没有模拟真实井道行程、现场钢轨或操作界面。
- [walk.mjs](walk.mjs) 和 [cost.mjs](cost.mjs) 使用原角色控制器参数及原 `Physics.move` 主体，给定速度和位置。外部地形流送、外围地图约束、水体、载具运输、预览边界和 DEV 分支不参与此小场景。蕨桥位置由原网格实际射线定位，进入前先恢复。受控速度和位置不能作为键鼠或触屏通关证明。

## 计时和失败用例

[逐步表](timing.csv) 的 wallUs 是每步外层墙钟微秒，threadUs 是系统返回的线程时间差，过短的采样常为 0。总线程 CPU 采用各窗口首尾差值，见 [timing.json](timing.json)。P50 取中位数，P95 取最近秩。计入每段首步的真实成员变动和桥面放置。每轮预热 12 次支撑和扫掠，实际查询统计按窗口差计算，排除预热。只计通过适配器的查询，原生角色控制器内部遍历不在其内。裸 Rapier 每步一次索引更新，另含定位和变更刷新，完整游戏还有延迟更新策略。这里的推进率不代表渲染 FPS。

开发过程中发现平台和齐平三角面分别返回 0.2500000596046448 和 0.25 米。初版误授支撑，保留拒绝断言，增加了仅用于否决动态体和传感器的单精度保护带，最多 1 毫米。初版夹具的玩家位于空车检测范围，触发了正确的保护回退。普通同距测试将玩家移出车体，专门的召回测试再将玩家放入。初始障碍若已在停车探测内，原车从零速立即制动，无法测试行驶后停车。正式对照将两版障碍放在相同、稍远的位置，仍要求先行驶、零速刹停且不得越界。胶囊位置按引擎实际单精度坐标逐项相等检查。开发试跑未混入最终 ABBA。

## 离线复核

在本目录执行 `python3 -B verify.py` 可核对归档摘要、原始判定、代次、故障和统计。若同级存在上次原始 CSV，则同时回算原 17/64。无需游戏资产。脚本要求标准 Python 3.10 或以上。

## 受权私有环境重放

D 为本目录，E 为同级 `p0-128-four-native-stream-20261229`，A 为干净 Four 的 coach，WEB 为同一版本 web 目录，Z 为新建的空私有输出目录。全部使用绝对路径。本次用 Linux、Node 24.24.0 和原本地依赖，选择可用的 CPU 7。命令只产出检查和独立结果。

```sh
set -eu
umask 077
python3 -B "$E/origin.py" "$A" "$WEB"
python3 -B "$D/patch.py" "$A" "$Z"
cmp "$D/candidate.patch" "$Z/candidate.patch"
cd "$A"
git apply --check "$D/candidate.patch"
taskset -c 7 nice -n 14 ionice -c 3 node --v8-pool-size=1 "$D/type.cjs"
taskset -c 7 nice -n 14 ionice -c 3 node --v8-pool-size=1 "$D/lab.mjs" "$WEB/v01f/return-closed.json" "$Z"
python3 -B "$D/classify.py" "$WEB/v01f/return-closed.json" "$Z/physical.csv" > "$Z/roles.csv"
cmp "$D/roles.csv" "$Z/roles.csv"
python3 -B "$D/verify.py" "$Z"
```

所有改动仅在独立归档中，停止运行宿主即可撤回。若在单独的干净副本上审查补丁，先使用 `git apply --check`，撤回前用 `git apply -R --check` 核对。未提交完整包、场景、用户数据、依赖或凭据。
