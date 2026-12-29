# P0-128 · 在 127K Four 完整世界上分项验证

基准为 [私有 Four 版本](https://github.com/rrfdth2-sys/WindStars/commit/63de75b59f15aaf1cebbc80daa60313360e010ab)。所有试验都直接从这一个基准出发，默认关闭，不能把不同试验的数字相加。没有更新正式地图、存档格式、线路、主干、签发包或 PR。

| 试验 | 单独使用的差异 | 已复核 | 决策 |
|---|---|---|---|
| 128A，同步安装封闭回程 | [install.patch](install.patch) | 首次读取前建树 35 次 → 1 次 | 安装 CPU P95 和内存未改善，HOLD |
| 128B，固定支件组合 | [fixed.patch](fixed.patch) | [几何与视觉输入](FIXED.zh-CN.md)相同，少 1,862 个碰撞体 | [步行与停车后尾时上升](COURSE.zh-CN.md)，HOLD |
| 128C，潮汐矿车只读运动状态 | [signal.patch](signal.patch) | [原生短程](PAIRED.zh-CN.md)步行、乘降和跨区查询减少 21.30%、21.14%、27.26% | [跨井抵站及乘降](UPPER.zh-CN.md)动作一致。长程整步 P95 上升，整体 HOLD |
| 128D，按原顺序读取远件句柄 | [handles.patch](handles.patch) | [独立试验](HANDLES.zh-CN.md)中建树启停的每步 CPU 从 2.59 到 1.32 毫秒 | 三条路线墙钟均延长，HOLD |

[运动接口及回退](MOTION.zh-CN.md) · [原生耗时与故障复核](PAIRED.zh-CN.md)

[候选网页入口和乘降](ENTRY.zh-CN.md) · [远处静态物件启停计数](SWITCHES.zh-CN.md) · [循环分段计时](LOOP-TIME.zh-CN.md) · [长程和下站选站](UPPER.zh-CN.md)

下文仅说明安装试验。各个收据里的 A、B、D、E、F 是测试组标识，A 代表原版，B、D、E、F 依次为 128A、128B、128C、128D。

## P0-128A · Four 固定回程结构

**结论**　封闭回程结构安装时少做 34 次完整索引刷新。仅此项得到验证，保留独立开关。此轮没有改变游戏运行中每步的索引刷新逻辑。行驶和整局加载收益待实测。

## 基准和回滚

基准为 Four `63de75b59f15aaf1cebbc80daa60313360e010ab`。857 项源码摘要、40 项原构建设置、101 项网页和 17 项运行文件均已校验。原版重建与交付网页逐字节一致。两版均通过类型检查、30 项存储检查、6 个拒绝样例和原启动器完整性检查。候选保留全部 70 项静态资源及原 17 个运行文件，只替换启动器内清单摘要。

在隔离源码 `coach/` 内执行 `git apply --check --no-index <path>/install.patch` 后应用补丁，在该副本的同级 `flags.json` 新增 `"VITE_WS_PRIVATE_P0_RETURN_128A": "1"`。严格保留 127 和 127K 两项。撤除此设置即可恢复逐组更新。完全回滚时另执行 `git apply --reverse --no-index <path>/install.patch`，对照 `install-source.json`。正反应用均已逐字节验收。无需存档迁移。禁止把这些私有输入、用户档、构建和浏览器目录带入提交。

## 代码范围

仅限校验过 SHA 的焊接回程及 lap 路径。在同步安装 35 组时保留所有创建顺序、标签、几何、材质和碰撞，最后在首次接缝查询前发布一次。地形切口和其他调用仍逐组更新。带场景子节点监听、替换过安装器或未开启私有选项时回退。隔离的故障测试在第 4 段中止，释放控制权前已发布前 177 个碰撞体，未返回可用路线。未改任何车轮、制动、升降、道岔、开闭或恢复逻辑。未触碰已 HOLD 的 Forge 简化和全树缓存。正式 G、B25、Android、双挡架和 0–5.8 m 禁接区无改动，新增轨道 0 m。

## 原生证据

每臂 8 次独立 Node 24.24.0 进程，交错执行，低优先级单核运行。表内为中位数 / P95，P95 按最近秩取本组最大值。共享机负载会波动。CPU 为执行线程 CPU 时间，另列实际经过时间。

| 固定结构安装指标 | Four A | 单项 B |
|---|---:|---:|
| 索引刷新次数 | 35 | 1 |
| 更新索引的 CPU 毫秒 | 63.14 / 74.48 | 7.25 / 17.10 |
| 更新索引的经过毫秒 | 86.15 / 94.15 | 10.67 / 25.76 |
| 安装总 CPU 毫秒 | 410.01 / 479.77 | 329.55 / 496.55 |
| 安装经过毫秒 | 605.02 / 668.54 | 517.83 / 646.13 |
| 进程峰值 RSS MiB | 329.07 / 343.01 | 341.61 / 344.80 |

索引本身的 CPU 中位数减少约 88.5%。安装总 CPU 尾时与峰值内存中位数上升，均不声称改善。没有模拟步或绘制，求解时间、帧率和完整世界总量在这组测试中不适用。

每次均为同一真实 Rapier 0.17.3 世界中的 6,439 / 6,439 个总计和启用碰撞，79,908 个三角面、6,439 个渲染网格。首个射线查询前已全部建立。29 个接缝、464 项轨头探测、29 个缺失配对反例、22 个内部封闭件和 87 组承托复查一致。1,276 次法线射线和 1,856 次间隙射线均保留。逐对象物理、视觉输入及安全读数摘要一致。此处仅验证回程安装，不代表整局截图或实际乘降。

## 复验

使用授权的 Four 私有输入，参考本提交的 `install-native.json` 逐项核对。构建在私有空目录内进行。依赖版本、地形、植被及构建观察器摘要由 `build.py` 强制校验。

```sh
python3 -B build.py "$A" "$A" "$P/inputs" "$PUB" "$REF" "$ENTRY" "$P/webA"
python3 -B build.py "$A" "$B" "$P/inputs" "$PUB" "$REF" "$ENTRY" "$P/webB"
# 每次单独启动。按收据顺序取 A 或 B，并为各臂分别编号 0..7
node --v8-pool-size=1 mount.mjs "$A" "$P/webA" "$P/inputs" "$P/mountA0.json" stock
node --v8-pool-size=1 mount.mjs "$B" "$P/webB" "$P/inputs" "$P/mountB0.json" stock
for test in listener off intercept failure
do
  node --v8-pool-size=1 mount.mjs "$B" "$P/webB" "$P/inputs" "$P/mountB-$test.json" "$test"
done
python3 -B audit.py "$P"
```

`REF` 中的 `observe.mjs` 及 `walk.css` 均取 Four 既有重建链。初次建目录需采用干净的新路径。构建脚本仅硬链接相同文件，避免重复大目录，所有输入应放在同一卷中，生成目录按只读对待。
