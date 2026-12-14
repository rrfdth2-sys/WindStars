# V01-B 07 · 双屋檐梁饰面修复（DEV，局部验收）

**问题与边界**　[B06](https://github.com/rrfdth2-sys/WindStars/commit/b3a7c9adb187d4b1cd7f41d30805ea7a9176c2c5) 私有 S101 双户局部避草后，两户实景中仍可看到外墙抹面和深色檐梁闪条。F02 真实宿主双户试验延续，无新增正式素材、地图、存档或运行时入口。

**施工**　D→B：[饰面适配](../../studio/forge/rustic-finish.ts) 在 DEV 挂载前，对已核实来源、哈希及四面外墙合同的两种 S101 可见网格执行。保留直梁与立柱，仅按梁底真实高度截短重叠的外饰面并插值纹理坐标，剔除完全被连续梁面覆盖的重复端盖面。每户减 16 三角形。无深度偏置、绘制次序技巧或资产覆写，材料包围盒不变，原碰撞、支撑和地形合同不变。缺面、拓扑不符等拒绝挂载；未宣称能处理任意资产。

- [独立几何](eaves-geometry.json)：两屋 8 面共 32 个截面，原 24 处与梁重合，修后 32 处均不重叠、不漏缝。缺一侧、梁顶偏差 2 mm、重复施工，共 6 个负例均拒绝。使用项目 Chromium，重跑回执逐字节相同；另一次默认系统 Chromium 预检退出 127，不计为通过。
- [旧宿主](eaves-before.json) / [修后宿主](eaves-after.json)：同一套键鼠和触屏试走，从原图 (240,132) 经湿版主路、支路及环路连续进入两户再回原图。修后 5,664 个 60Hz 物理步，276.145 m，两次跨界，0 起飞/腾空/自动攀爬/强制改位。地基 1,286 样点、76 碰撞体不变，门口有人时阻止闭合，两房独立试验会话冷启位置误差 0.002 / 0.000 mm（报告精度），均能再次开门出屋。非真实玩家生产存档迁移。
- [檐梁画面](eaves-screen.json)：每户近远两档，每档用实际滚轮在中位前后 14 / 28 cm 取 5 帧，全部保留。两组 20 对，匹配相机位置偏差 ≤ 5.591 mm。测量投影梁中心线上距左端 4%–28% 和 72%–96% 两区，避开中间角色。相邻亮度差 >24 的边：单层近/远 213/138，阁楼近/远 63/58，修后四组均 0。记录为 472/3,100 → 0/3,103（每侧像素采样长度随实际投影改变）。修后最大亮度跳变 3.715。四个标称角度实景人工核查未见原共面条纹；这不是全建筑、全机型或实时帧率证明。PNG 原图只存私有验收包。
- [预检负例](eaves-hold.json)：低视差、远景被前景花草遮挡，或旧版单点恰未出现共面抖动，均不能得出改善结论。未剪裁图像、额外去植被或换绘制参数。恢复正常远景俯仰角后，改用连续邻近相机距离全帧判定，不将前面未通过的样本混入。每帧要求修后 >24 跳边为零、最大 <12、平均 <4，每组要求上述跳边数、平均差都低于控制组，成对相机误差 ≤50 mm。像素诊断仅针对本次局部纹理，不替代几何和人工验收。

**复验**　沿用 [B05](joint.md) 的 F02 底图、Node 24.24.0、项目依赖、私有缓存、CHROMIUM (158.0.8127.0)；图像核验使用 Python + Pillow。控制目录从 B06 SHA 展开，同一 public、依赖和私有缓存，**仅覆盖控制目录的 tests/v01b-joint.mjs 为本版驱动，不替换运行时代码**。服务只绑定 127.0.0.1。以下输出路径须为空：

```sh
node_modules/.bin/tsc --noEmit
node tests/v01b-eave-check.mjs
export V01_EAVES=1
export EVIDENCE="$PWD/.studio-build/b-proofs/replay07"
(cd "$B06_CONTROL" && V01_CONTROL=B06 V01_OUT="$EVIDENCE/before" node tests/v01b-joint.mjs)
V01_OUT="$EVIDENCE/after" node tests/v01b-joint.mjs
python3 -B tools/v01b_screen.py "$EVIDENCE/before" "$EVIDENCE/after"
node_modules/.bin/vite build --base=./ --outDir .studio-build/new07
node tests/v01b-guards.mjs "$F02_OUTPUT" .studio-build/new07
```

**边界与回退**　[默认三入口复验](eaves-guards.json)，F02 原构建 20 文件/18,435,611 B 对照无差异。授权及整体美术、前缘任意站位恢复（原 60.003 mm 反例）、磨坊和联合版验收仍 HOLD。F03 桥、家具、水动力、Android、APK 本批 NOT RUN。后续联测从 B06 仅取 studio/forge/rustic-{probe,finish}.ts 开发变更；回退到 B06 或不启用试验入口，无数据库迁移。
