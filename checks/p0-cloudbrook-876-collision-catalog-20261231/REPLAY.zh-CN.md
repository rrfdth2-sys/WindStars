# 876 原生碰撞清点与内嵌件试验复核

本目录只提供独立实验。原版没有试验开关。新入口只存在于离线测试构建，未植入预览包。B 的内部开关由进程在导入入口前指定，A 不设置。不要把实验加载到日常游玩或签发入口。

## 不需私有文件的回读

```bash
sha256sum -c SHA256SUMS
python3 -B gate.py
```

脚本按逐回调计时重算全部分位数及 A/B/A 对比，核查四个分组表、627 个刚体、两站点总量和 772 条包容记录。时间采用最近秩，线程 CPU 与进程峰值 RSS 由 Node 读取。游戏启动内部的警告不作失败判断，资源缺失、摘要漂移、掩码回退、挡架丢失或轨迹不符会终止实验。

## 私有输入复核

基线采用 550da8e 配套的 CloudBrook 原始私有离线包，100,073,354 字节，SHA-256 为 `f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3`。此次补充包只含实验、原始证据、锁定清单及两份源文件的可逆差异。无需覆盖任何基线文件。使用已恢复的 Linux x86-64 离线输入，Python 3.11 或更高版本，Node 24.24.0 与原始锁定依赖。Rapier 0.17.3 使用 ES 入口。若尚无已验输入，在独立目录按原包说明运行一次 `python3 -B "$BASE/rebuild-brook.py" "$REC"`。BASE 为含 rebuild-brook.py 的目录。REC 为新的恢复位置。以下目录都用绝对路径。

```bash
set -eu
umask 077
O=$REC/base
J=$REC/build
# S 为本目录或补充包的 scripts 目录
# H 为不存在的新工作目录
# HOST 为固定的 env.mjs
mkdir -p "$H/log2" "$H/proof" "$H/out"
cd "$S"
python3 -B build.py "$O" "$J" "$H" census
python3 -B build.py "$O" "$J" "$H" census-inner
export NODE_PATH="$J/node_modules" UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
run876() {
  nice -n 9 taskset -c 7 node --v8-pool-size=1 --max-old-space-size=3200 "$@"
}
run876 native.mjs "$H/census" "$H/log2" "$H/log2/run.json" Z "$HOST"
run876 witness.mjs "$H/census" "$H/proof" "$H/log2/run.json" Z "$HOST"
node guard.mjs "$H/log2" "$J" "$H/out/faults.json"
python3 -B analyze.py "$H" "$J/CloudBrook-Private/web" "$H/out"
for id in A1 B A2
do
  run876 aba.mjs "$H/census-inner" "$H/log2/run.json" "$H/$id.json" "$id" "$HOST"
done
cp gate.py "$H/out/"
python3 -B "$H/out/gate.py" "$H"
```

本次 CPU 编号 7，在同一安静核心串行执行有利于复核。宿主上仍存在并发负载。实际清点和隔离影子世界使用 nice 12，三次计时使用 nice 9。不同机器可映射至可用核，记录实际设置。固定宿主为 [env.mjs](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)，SHA-256 为 `c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086`。私有补充包内附相同宿主。私有 raw 目录也可直接代替 H 供 analyze.py 和 gate.py 复算，输出使用新的空目录。

## 证据口径

- `overlay.mjs` 按 TypeScript 调用位置记录原返回值，保留创建实例的对象身份。对 Physics.box、disc 和 shell 取最外层生成点。按真实 ColliderSet、RigidBodySet 的对象同一性排除已移除或其他世界的对象，检查结果必须等于原生长度。命中表只记录能映射到碰撞体的正向单返回值及角色控制器碰撞。没有命中不能证明无用。
- `tally.mjs` 在选定回调的最后一次求解内、临时掩码生效后采样。完整索引前仅记录每个出现回调的首个局部休眠恢复窗口。其余完整刷新只可由原计数器核对。逐帧表的空格表示当次未直接取样。第一轮观察器把传送回调当作六步，实际为七次，已改为单独核对菜单点击引发的一次求解和后续六步。
- `shadow.mjs` 在第七回调快照外复制查询形状，去除角色本身、保留其他运动物体的当时世界位姿，恢复冷区，保留已收起的五个栏杆为禁用语义。通过第二个 Physics 流送原地形与障碍，地块去重。该世界不会运动，也不写入正在观察的游戏。地表分类按真实形状 AABB 水平中心处的地形射线和整个形状的高度范围计算，不是地图楼层 ID。洞口或无命中单列。运动学、动态、未启用和直接流送的成员单列在探测外。
- 首次命中取每件至多两个上表面样点和四个侧面样点。剑技检验采用 0.03 米上移、0.34 米向下、法线 y 大于 0.77，次选物非固定时剔除。站立净空沿用半高 0.545 米、半径 0.289 米的胶囊，步行采用 0.56 和 0.30 米，皮肤 0.012 米。镜头用 0.14 米球和 0.014 米偏移。比较首命中和仅排除该件的第二次查询。列 floor 为剑技支撑，noFloor 为失去该类支撑，headroom 为站立净空，down 为步行向下先碰此件。support、block、camera 表示排除后无次命中或比原命中远 4 厘米以上。4 厘米仅用于报告，不参与游戏。dual 为同一位置支撑和剑技均变，anyEffect 是四种影响的并集。几何反例不证明玩家已走到该处。
- `inner.mjs` 的补丁只在编译观察器中装入。检查原端段装配、相同四元数、尺寸、单元、球形包络和实际 Float32 余量。每块垫板保留，跨格件也保留，未知清单不省略。通过 WeakSet 只允许该次受检注册表使用缩短后的数量。原门禁未改。回退方式是移除该实验目录，原应用没有依赖它。
- `guard.mjs` 使用实际垫板和螺栓的浮点几何。在独立世界逐个做外部射线与内部重叠反例。不能用这些反例代替实际关卡、载具、联锁和跨层长途。
