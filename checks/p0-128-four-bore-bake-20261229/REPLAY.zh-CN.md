# 北段主隧道试点的复现与撤回

## 边界与依据

原始游戏为 [Four](origin.json)。差异只作用于回程网格创建、统一安装准备和独立的离线网格读取模块。原 M02 工程检查路径可单独替换四片右墙或检修站台，本次不改该路径。仅在通过摘要核对的统一回程段使用可选表。A 进程直接加载干净源码。B 进程由 [host.mjs](host.mjs) 在 Vite SSR 加载时将 [changes.json](changes.json) 和 [bore-shell128.ts](bore-shell128.ts) 放到三个模块的内存视图中。两版均断言实际覆盖模块数量，A 为 0，B 为 3。两侧为比较都读取私有预烘焙数据，只有 B 把它传入原准备入口。原目录没有写入修改。

- [bake.py](bake.py)以 30 段已核验焊接回程源中的北段第一原始批次为边界。仅处理连续且拥有完全相同反向封口的侧墙及拱顶。块内不混用材质或用途。选择不跨端挡、特殊净空修正件或检修区。脱敏的 [bake.json](bake.json)保留角色数量、每块面数与私有数据摘要。预烘焙文件的原始坐标与三角网格只在本地生成。
- [audit.mjs](audit.mjs)用真实 Rapier 空间索引枚举核实注册表。目标段挂载前 Physics 构造器创建 8 件基础实体，挂载后另登记 1 个原车体。初次开发清点紧跟登记，未包含刚添加的车体。正式流程先在两版发布这件测试车体的索引，再要求全索引与注册数严格相等。此举只在夹具初始化执行一次。行走时原地形流送再加入 9 件。独立的完整回程试验则使用无其他游戏物件的世界，直接调用 prepareUnifiedReturn、mountUnifiedReturnClosed 和原车轮见证。全程不调用解除挡件的授权流程。
- [gameplay.mjs](gameplay.mjs)使用原 Physics、SwordAssist、RailCart、compileFixedRailLane 和 railFrame。角色起点由真实轨床向下射线定位，用受控速度输入连续行走。侧墙接触、检修平台和车辆各自使用独立起点。这些定位只为限制试验长度。封闭线路使用实际轨道数据与动力控制，未创建运营线路或授权。车辆查询从原 m02-world-ride 提取原过滤器、包络、位姿、步进扫掠、重叠、车壳同步及站台检测，适配器返回被挡实体与可行距离供 RailCart 使用。每次推进另做前后轴、双侧 4 个原生轨头检测，乘员胶囊由 tickSeatedRail 推进。原 UI 事件、任务状态、运营许可和跨井流程没有进入此夹具。
- 退离和迟到障碍采用实际原生碰撞。额外障碍在隔离试验中加入，由独立的原生查询刷新让新障碍当步生效。这些故障样例和整条回程安装均在计时窗口结束后执行。A0/B0 各保留结果，B1/A1 只做时序反转的计时及同行走、行车断言。
- [lab.mjs](lab.mjs)按 20 步站稳、64 步步行、112 步载人运动推进，每腿执行 196 步，计入后 176 步。每腿计时模拟 2.933333 秒，含预热共模拟 3.266667 秒。start 和 end 是程序阶段时间戳，覆盖加载和受控切换。wallMs 是两个定长窗口的实际墙钟之和。各窗口主线程 CPU 使用首尾差，短步的系统线程时间可能量化到 0。CSV 墙钟 P50 取中位数，P95 取最近秩。worldUs 包含步内的索引更新，indexUs 还覆盖同步车壳产生的更新，两项不能相加。显式全局查询计数不含角色控制器内部原生遍历。云端低优先级固定逻辑核 7，窗口一分负载 0.41 至 0.90，非独占。无渲染吞吐量结论。

## 独立检查

本目录运行 `python3 -B verify.py`，只依赖 Python 3.10 或以上。脚本检查归档文件、程序摘要、选择集、退回旧路径、原生计数、支承与制动、原始采样及 ABBA 结果。三处源码模块按工程 tsconfig 执行内存类型检查，见 [typecheck.md](typecheck.md)。[反向摘要](reversal.json)与源文件及补丁文件匹配。

## 受权私有工作区重放

D 为本目录，E 为同级 p0-128-four-native-stream-20261229，FOUR 指向含原 coach 和已安装依赖的 Four，BUILT 为相同版本的私有 Web 构建收据目录，INPUTS 为同一版地形与植物编译输入，Z 为全新私有空目录。使用绝对路径。相同历史构建输入的准备方法见[早期安装试验](../p0-128-four-20261229/README.zh-CN.md)。本次使用 Node 24.24.0、Rapier 0.17.3 及 TypeScript 5.9.3，复核环境需使用同版本。

```sh
set -eu
umask 077
A="$FOUR/coach"
WEB="$BUILT/runner/web"
DATA="$WEB/v01f/return-closed.json"
python3 -B "$E/origin.py" "$A" "$WEB"
python3 -B "$D/bake.py" "$DATA" "$Z"
python3 -B "$D/bounds.py" "$DATA" "$Z"
python3 -B "$D/patch.py" "$A" "$Z"
cmp "$D/candidate.patch" "$Z/candidate.patch"
cmp "$D/reversal.json" "$Z/reversal.json"
cd "$A"
git apply --check "$D/candidate.patch"
taskset -c 7 nice -n 14 ionice -c 3 node --v8-pool-size=1 "$D/type.cjs"
for tag in A0 B0 B1 A1
do
  taskset -c 7 nice -n 14 ionice -c 3 node --v8-pool-size=1 "$D/lab.mjs" "$FOUR" "$BUILT" "$INPUTS" "$Z" "$tag"
done
python3 -B "$D/verify.py" "$Z"
```

默认关闭。结束实验进程即回到干净加载路径。即便在单独审阅副本应用差异，未传入经过验证的私有烘焙数据仍使用完整原件。撤回审阅副本中的差异前先做 `git apply -R --check`。不将私有烘焙数据、构建目录、完整源码、地图、存档或凭据放入 Git。
