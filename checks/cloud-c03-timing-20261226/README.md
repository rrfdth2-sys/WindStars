# C03 · 固定步输入与实击诊断

接续 [3ad40a2](https://github.com/rrfdth2-sys/WindStars/commit/3ad40a218a1bf1841aa4b461dd1887a3fc82de2e)。这是修复前的独立快照。结论为 **HOLD**。只归档测试、源码指纹和脱敏原始回执。完整世界直接使用 R8 原角色、65 骨、28 段动作、三项铁路服务和原 Rapier 碰撞。原生测试模拟指针并经原入口回调进入每秒 60 步的控制器。没有改动地图、AI、攻击判定、存档、安装包或 AR2。

- [原实击](air-before.json) 复现 10/12，2,700 步。与 [c8c6189 回执](../cloud-c03-control-20261226/air-final.json) 除驱动指纹外逐字段相同。四向实扣为 196、241、241、99。
- [同世界短对照](world-before.json) 为 6/10。出生地沿 0° 落击时，练习目标回到初始高度，下方已空出 5.741419 米。与角色高差 4.779160 米，超过 2.2 米。−90° 上挑射线在 0.316148 米碰到固定方形碰撞体，未抬升目标。反挑超高，回旋时目标已在背后且超高。在原有大星庭圆台，同一输入和练习对象相对起点四向均实扣 241。原 95 血金属敌人并非练习对象，受击后仍随地面运动。上挑接追斩扣 88，两击未中，第 87 步角色受击，未触发落击。
- [原取消测试](release-before.json) 为 24/25。[分段短移](walk-before.json) 为 9/10。半径 0.54 经整形为 0.412407，第 8 步开始减速，第 27 步已恢复正常目标速度。第 38 步移动 0.391800 米，另制动 32 步后为 0.420296 米。原 0.5 米门槛保留。完整世界独立 36 步预热后的结果为 0.420327 米。
- [预输入边界](windows-before.json) 为 42/53。第二击第 9 步和第三击第 11 步已收下松手，但保留时间比下一合法步分别短 0.333333、5 毫秒。按每击最早已接收的时点连按，四击只扣 43 点。
- [起步与蓄力](onset-before.json) 为 8/24。第 7 步起步、反向或制动时，蓄力减速第 8 步已生效，出剑姿态却到第 16、19、21 步才开始。第 26 步计量已满一档，光效仍可能熄灭。锁定中的攻击另作负对照。

## 重放

按[触摸分支说明](../cloud-c03-touch-20261226/README.md#复跑与撤回)从干净 R8 和私有恢复目录 REC 建立已叠加九份前置差分与 CSS 的副本 BEFORE 和同一合成输入 SEED。以下命令均在分支根目录执行。每项预期退出 1，需逐项核对失败内容。原实击还需在独立临时目录叠加只读观察器。运行目录和所有输入都由本地提供。

```sh
S="$PWD/tests/c03-world-motion"
U="$PWD/tests/c03-timing"
W="$REC/c03-composite-r8-on"
node "$S/release-input.mjs" "$BEFORE" "$W/liora.glb"
for mode in walk windows onset world
do
  node "$U/replay.mjs" "$mode" "$BEFORE" "$REC" "$SEED"
done
H=$(mktemp -d)
cp -a tests "$H/"
git -C "$H" apply "$PWD/checks/cloud-c03-control-20261226/observe-air.patch"
node "$H/tests/c03-world-motion/yard.mjs" "$BEFORE" "$W" "$REC/field-habitat-v1/districts.json" "$REC/flora.json" "$SEED" field
```

世界脚本只取标准输出中 `C03_REPORT ` 后的 JSON。其余脚本直接输出 JSON。未跑设备或签发。
