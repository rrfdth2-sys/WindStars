# 复验方法

## 只复算数值

在此目录以 Python 3.12 执行 `python3 -B audit.py`。保留断言，HOLD 是性能判定。可单独执行 `contact.py`、`timing.py`、`index.py` 和 `negatives.py`。后者只在内存中的数据副本上注入错误。

- [几何数据](geometry.json)给出四枚锁销的坐标和每组首个轨头对应盒的中心。B 的中心下移 32.5 毫米，顶面仍在原位。visible 只数实例批次，单臂组的 192 件原独立网格不在批次中。
- [A 接触](support-A.csv)和[B 接触](support-B.csv)的 section 顺序为斜井直行、西端直行、东端直行、东端存车、东端回直、西端存车、西端回直。hand 为左右轨，halfStep 从 0 开始，偶数是分段中心，奇数是接缝。纵向米数为 0.004 加 (halfStep + 1) × 4.992 ÷ (2 × n)。tread 和 ray 是米乘一千万取整，normal 是与轨面上方向点积的绝对值乘一千万。射线只查中心。斜井圆柱轮另记次数及最大误差。
- 计时 CSV 以微秒存储。cpu 是线程用户加系统时间，sim 是实际墙钟，两者均包围原 simulate 调用。world、solve、rail、index 和 pre 相互包含，不相加。每步仍为 1/60 秒、一次求解。分位数用最近秩。6 步统计从每段起点连续分块，尾部不足 6 步只计入单步统计。该统计不含绘制。
- [原生记录](native.json)中 actor 涵盖逐步位置、动作、速度大小、接地、健康、层级和时钟。props 是 18 个道具的姿态、速度和休眠等摘要。storage 是模拟存储摘要。mixedHUD 混合站场界面、控制器和含原生句柄的现场状态，A/B 有差异，未用作等价证明。

## 私有重建

BASE69 是已验证的 69 ON 私有工作目录，STAGE69 是对应离线暂存根。CHECKS57 是原 57 统一检查目录，REC 是原恢复资料，SEED 是合成种子，DRIVERS 是原计时目录，只使用校验过的 1-grass-A1/yard.mjs 和 host.ts。该驱动由原 main.ts 组装固定步进及采集流程，使用真实地图、Three、Rapier 和控制器，模拟 DOM、存储与键盘。应用源码没有 70、73、74 候选行为。

使用 Linux、Node 24.24.0、Rapier 0.17.3 和已有依赖。路径均用绝对路径，NEW 应在与 BASE69 相同的文件系统内且位于输入目录之外。构建只复制要修改的文件，其他只读引用，不得原地编辑。分开运行各项，勿并行启动浏览器。

```bash
set -euo pipefail
umask 077
mkdir "$NEW"
node build.mjs "$CHECKS57" "$BASE69" "$REC" "$NEW/on" on
node build.mjs "$CHECKS57" "$BASE69" "$REC" "$NEW/off" off
python3 -B stage.py "$STAGE69" "$NEW/on" "$NEW/release"
node "$STAGE69/WindStars-R8-69/play.mjs" --verify
node "$NEW/release/WindStars-R8-75/play.mjs" --verify
for arm in A B; do
  work="$BASE69"
  if [[ $arm = B ]]; then work="$NEW/on"; fi
  taskset -c 6-7 node native.mjs "$arm" survey "$CHECKS57" "$DRIVERS" "$work" "$REC" "$SEED" "$NEW/verify-$arm"
done
taskset -c 6-7 bash abba.sh "$CHECKS57" "$DRIVERS" "$BASE69" "$NEW/on" "$REC" "$SEED" "$NEW/abba" | tee "$NEW/order.txt"
mkdir "$NEW/review"
python3 -B export.py geometry "$NEW" "$BASE69" "$NEW/review"
python3 -B export.py native "$NEW" "$BASE69" "$NEW/review"
cp "$NEW/order.txt" contact.py timing.py index.py negatives.py "$NEW/review/"
python3 -B "$NEW/review/contact.py" > "$NEW/review/contact.json"
python3 -B "$NEW/review/timing.py" > "$NEW/review/timing.json"
python3 -B "$NEW/review/index.py" "$NEW" > "$NEW/review/index.json"
python3 -B "$NEW/review/negatives.py"
```

如 CPU 编号不同，改用本机两个可用核心并注明。CHROME 指向离线 Chromium 158.0.8127.0。启动器创建独立配置，使用各自包内的诊断计数检查。在设备空闲、有足够内存时，按需串行复跑。

```bash
node entry.mjs B1 "$NEW/release/WindStars-R8-75" "$NEW/single-B1" "$CHROME"
node entry.mjs A1 "$STAGE69/WindStars-R8-69" "$NEW/single-A1" "$CHROME"
python3 -B export.py entry "$NEW" "$BASE69" "$NEW/review"
```

观察器通过原键盘监听器输入 Q 和 W，不改游戏时钟。重跑请使用新的隔离目录。完整回退使用原 69 或执行上面的 off 构建。只关开关不保证产物逐字节相同。完整游戏、资源与玩家档不得随这些记录提交。
