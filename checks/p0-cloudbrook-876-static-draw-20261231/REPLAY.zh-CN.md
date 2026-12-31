# CloudBrook 固定钢轨绘制复核

本目录是独立的测量工具。产品、实机测试包和原 Three 源文件都没有改动。移除测量入口即可撤销。请勿将试件放入正式构建。

## 仅读公开证据

在本目录执行以下命令，Python 需要 3.11 或更高版本。

```bash
sha256sum -c SHA256SUMS
python3 -B verify.py
```

`verify.py` 按 `source-order.json` 的每个原始绘制序号、源槽位重建相邻组，不依赖试件的批次选择结果。跳号、不同来源、材质改变、首个活动件和 16 件上限都会断组。再次与 `same-frame.json` 逐项比对，检查 A1/B/A2 输入顺序摘要、Float32 摘要、数量、视角、通道、主场景所含阴影开销以及关闭回执。公开摘要只能检查记录的内部一致性。需要重算对象与材质身份时使用私有记录和原始输入。

- `stations.csv` 按输入顺序列原步数、累计原查询计数、角色位置、落地、双挡架与画质。位置来自空白测试档，没有用户数据。
- `passes.csv` 的 `main` 单列主不透明和透明场景的合计，已扣除 `shadow`，`mirror` 单列倒影。`grade` 是最终调色。没有倒影通道的点记零。`owners.csv` 按首个命名祖先归属，`other` 合并其余对象。前三种精确组合按父节点、几何体、材质引用、投影、受影和图层统计，未假定同组合皆为静态。
- `source-order.json` 每条是机位、通道和原始 [序号, 槽位] 列表。只列该根对象出现的四个通道，带上所有非目标槽位以复算断组。
- `same-frame.json` 每项为一次原 render。原 `main` 调用包含阴影，通道拆分见上表。n 是调用分发入口数，包含 14 个最后没有绘制的入口。draw 的四项为提交、三角面、线和点。counts 的七项为已核固定件、组成多件批的成员、批次数、节省提交、数组容量总和、未识别和挂起数。runs 从左到右是通道、区段、断面、分发起始序号、原始槽位序列。f32 是两侧的矩阵字节摘要。逐项身份断言在 `witness.mjs` 内执行。
- bench 每项为一次原路、试件、原路的顺序对照，每侧分别记录线程 CPU 和墙钟微秒。只测试每个固定机位已完成排序的命令分发。每通道先预热一组三次，再取九组。分位数为最近秩，九次的 P95 就是最大一次。配对差为 B 减去同组两次原路的平均数。短窗口的线程计时出现大量 0 和约 4 ms 跳变，不作精确 CPU 推断。
- `preflight.csv` 为两次独立进程的初筛，观察到非目标对象次序或 ID 变化，且初版宿主未原样恢复统计包装。仅保留以解释来源与故障，不能据此验收。之后使用同一帧捕获，按原实例属性描述符恢复包装，并允许原阴影传入空场景。未改变游戏计时或步长。最初日志变量错误和宿主时戳舍入导致的失败也一并保留在私有记录。
- `lease.json` 是实际独占锁检查结果。退出码 73 代表资源在用，浏览器没有启动。

## 私有输入与隔离运行

配套 550da8e 的 876 份原始源码和离线依赖 ZIP 为 100,073,354 字节，SHA-256 为 `f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3`。先按该包说明在独立 Linux x86-64 目录恢复，或者复用已经核对的相同基线。使用 Node 24.24.0，Three r180 和原绑定。57 项有效配置、101 项 Web 清单和观测构建的固定摘要在 [pins.json](pins.json)。原版启动器校验的命令如下。

```bash
# S 指当前检查目录，J 为原离线恢复位置下的 build，O 为同位置的 base
# H 是独立新目录，均使用绝对路径
set -eu
umask 077
mkdir -p "$H"
C="$S/../p0-cloudbrook-876-collision-catalog-20261231"
HOST="$S/../p0-mobile-present-20261230/env.mjs"
LISTS="$S/../p0-render-870-20261231/lists.mjs"
(cd "$J/CloudBrook-Private" && node play.mjs --verify)
python3 -B "$C/build.py" "$O" "$J" "$H" census
cd "$S"
nice -n 9 taskset -c 7 node --v8-pool-size=1 census.mjs "$H/census" "$J/node_modules/three" "$H/witness.json" "$HOST" "$LISTS" witness
```

宿主只给出原启动器相同的未安装响应。引导、菜单、画质、碰撞、相机、触控处理和动画使用原应用入口，输入来自脚本。观察构建复用旧检查目录中的只读观测层，所有对象返回原引用，不加载旧碰撞试件。Three 只取原剔除、排序、矩阵生成、阴影选择、实例数量和统计路径，命令尾端由只计数宿主接收。夹具模拟支持 1,024 个顶点 uniform 向量，以检查选择路径，不代表任何设备的能力。

新运行的逐项断言会在输出前自行执行。重复进程时无需假定 UUID、全局对象序号、独立时钟或帧耗时相同。复算封存的脱敏记录可用下列命令，RAW 为私有补充包的 raw 目录，OUT 为新目录。公开文件与私有文件的对应由 `pins.json` 给出。

```bash
python3 -B "$S/reduce.py" "$RAW" "$OUT"
for f in stations.csv owners.csv passes.csv preflight.csv pins.json source-order.json same-frame.json lease.json
do
  cmp "$S/$f" "$OUT/$f"
done
```

独立故障夹具不访问原始地图。它使用真实 Three 类，按相同的槽位数量创建合成组，单独改变材质、摄影机、几何状态及调用上下文。23 项中两个材质变化反例会原样记录为失败，不能只以脚本退出码判定安全。

```bash
node "$S/contracts.mjs" "$J/node_modules/three" "$H/guards.json"
cmp "$S/contracts.json" "$H/guards.json"
```

## 尚未运行的实绘

`once.py`、`probe.mjs` 和 `raster.mjs` 只供隔离审查。若后续获准实绘，先核原包及独占条件，用全新目录执行 `python3 -B once.py "$J/brook/coach" "$BIN" "$J/CloudBrook-Private" "$H/web"`。BIN 为清单指定的云端 Chromium。仅尝试一次非阻塞锁，使用原 play.mjs 的 high 入口、临时档和原 101 个联网隔离资源。脚本拟取 800 × 400、倍率 1、原 1536² 阴影和 768 × 480 倒影。倒影先独立比较三次，主画面及最终调色复用最后一张原路倒影，因此倒影任何差异都不能凭主画面抵消。关闭前核函数恢复。脚本尚未在实绘中验证，不能把预设、脚本语法检查或文件摘要视为实际像素记录。
