# C03 · R8-69 跑动与起落

**保留 D，F 仅供美术检查，暂不合入。** 原 69 使用 R20，已在独立副本接入 [D 美术基线](https://github.com/rrfdth2-sys/WindStars/commit/a19ea4ae877b9905ca404e7cfecbafed2573d068)。[F 动作候选](https://github.com/rrfdth2-sys/WindStars/commit/777790d000775312366733f84614427d29933073) 减少了跑动和起跳相交，仍有两处局部退步。地表第 164 步落地由 3 个相交发面变为 4 个，平地第 100 步起跳由 43 个变为 45 个。两处都保留在记录里。三轮到此停止。

## 同帧对照

| 完整地表真实入口 | 姿态数 | D 相交姿态 | F 相交姿态 | D → F 累计相交发面 |
|---|---:|---:|---:|---:|
| 原地和起步 | 8 | 0 | 0 | 0 → 0 |
| 跑步 | 8 | 3 | 0 | 38 → 0 |
| 起跳 | 4 | 3 | 0 | 77 → 0 |
| 空中和下落 | 16 | 0 | 0 | 0 → 0 |
| 落地 | 3 | 1 | 1 | 3 → 4 |
| 合计 | 39 | 7 | 1 | 118 → 4 |

[D 实景](world-D69.json) 和 [F 实景](world-F69.json) 使用相同入口、种子、时钟和键鼠输入。两版各有 39 个姿态、11 张主画布 PNG。位置、动作、动作年龄、接地状态、场景绘制读数逐帧相同。原地第 32 步和下落第 124、136、155 步的 PNG 摘要完全相同。第 56 步取景展示跑动轮廓，两版这一帧均未相交。第 48 步的接触点用下方独立侧视图检查。

![风语草原原地、跑动、起跳、下落和落地逐对比较](map.jpg)

[逐步接触记录](world-pair.json) 显示只有原 mane 与 tips 两骨的矩阵有差异，最大相对偏角 10.25 度。中画质下角色每帧实测 3 次提交，共 507,606 面。两版所测全场峰值相同，均为 4,381 次提交、5,350,007 面。没有硬件耗时结论。受检下层发束与袖臂的接触减少，不能推及全部衣物、所有视角、追击或乘降。

![独立侧视图，包含落地残留](detail.jpg)

上图使用 [AR2 已有的角色视图](../../tests/c03-r8/seat-view.mjs)，逐位回放四对实际上传矩阵，固定方向和比例，按同一胸骨位置平移取景。仅用于观察轮廓。独立视图没有地表和投影，角色为 2 次绘制、338,404 面。可核对 [8 份上传与镜头记录](detail.json) 及 [两张对照图与来源摘要](sheets.json)。只存 JPEG 对照图和校验信息，原始 PNG、矩阵、私有模型和完整构建不入库。

[回退实测](rollback.json) 在新目录仅复制一份动作文本，实际逆用补丁恢复 D，再正用恢复 F，两次重算 849 项摘要均匹配。代回原 69 两份文本后摘要匹配原清单。最后再次回读原 69 源文件及 100 项 Web，未改动。只需检查已提交的证据时，从仓库根目录运行 `node tests/c03-ar3/verify.mjs`。该脚本无需私有资产或安装依赖，校验回执与图片之间的对应关系。

## 独立 D 基线

[69 的固定提交](https://github.com/rrfdth2-sys/WindStars/commit/f9ce431b961a466cb44cfa655973a391966fcc55) 封存了源清单与构建步骤。实际私有 on/coach 的 849 项按原路径、空字节、文件内容、空字节重新计算，结果为 `87aa5631…6c82f`。100 项生产 Web 的清单哈希为 `809381db…e592a`。原模型是 `c2b450c4…a4588`，动作文件是 `41f261e1…bcfb9`，均与 [AR2 D](../c03-r8-20261226/source-D.json) 不同。

- [源回执与可逆清单](source-D69.json) 仅接入 D 的 actions.ts、powerGrip.ts 和私有 GLB。原有 847 项逐字节相同，恢复这两份文本后重新计算 849 项摘要通过。皮肤、逆绑定、索引、所有动画压缩流、材质和纹理均保留。原作顶点 91,612、三角面 169,202、65 个关节、28 段动画、一个图元和一个材质。
- 69 已有预输入等待与蓄力步法修复。保留 game.ts、motion.ts、beats.ts 和原输入处理。69 前三击缓冲分别为 225、233、245 毫秒，AR2 为 259、266.8、266.8 毫秒。本次使用 69 的值，未引入 AR2 的剑光辅助或旧控制器。动作速度、伤害、技能、物理、地图、存档、双挡架均无改动。历史四击 106 仅引用 [AR2 的记录](../c03-r8-20261226/README.md)，本次没有重跑。
- [构建回执](build-D69.json) 使用原 34 项开关、TypeScript 和原 M02 构建器。原构建器只接受 R20，保留其原输出和回执。沿用 AR2 的做法另建独立 review，只替换已核验的角色衍生件。69 项非角色静态资源、地图来源和启动器运行库不变。桌面启动器仅重钉内容摘要。原包保持不变。
- [完整地表入口与绘制记录](world-D69.json) 从空白临时资料经 play.mjs 的 openWorld 启动，使用中画质、滚轮、W 和空格。Chrome 的系统启动脚本缺少二进制，改用原 C03 测试目录的 Chromium。SwiftShader、可控显示时间，39 份实际上传矩阵、11 张主画布原帧。骨骼和动作来自真实模型。镜头缩放与动作使用原输入，未绕过游戏控制器。
- 首次末尾断言错误地沿用无阴影角色视图的两次绘制，退出 1。中画质启用阴影，模型投影，描边不投影。完整记录写入后，用 [读回脚本](../../tests/c03-ar3/read.mjs) 独立核验实际两组提交为 2 + 1 次，共 507,606 面。保留首次失败，未修改画质、游戏或截图。标签仅为输入标记，动作以记录中的 anim 为准。控制时刻不代表硬件帧率。实际手感与设备均 NOT RUN。

## 私有复现及回退

使用 Node 24、已锁定的 Three r180、Vite、TypeScript、Blender 4.3.2 及可用的 Chromium。在仓库根目录运行。WORK69 是 69 的 on 目录，AR2_D 是旧私有 D 目录，REC 是原恢复输入，PACK 是 69 的原启动目录，GEO 是原 AR2 的 base 和 crest 蒙皮诊断目录。OUT 须为单独的新私有父目录。只共享已有依赖，源码写为独立文件，所有目标拒绝覆盖。

```sh
set -eu
umask 077
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
F=forge/c03-ar3
T=tests/c03-ar3
node "$F/stage.mjs" "$WORK69" "$AR2_D" "$OUT/D" D
node "$F/build.mjs" "$OUT/D" "$REC" "$PACK"
node "$T/world.mjs" "$OUT/D" "$OUT/D69"
blender -b -t 1 --factory-startup --python-exit-code 3 -P tests/c03-r8/overlap.py -- "$GEO/base" "$GEO/crest" "$OUT/world-D.json" "$OUT/D69"
node "$T/inspect.mjs" "$OUT/D69" "$OUT/world-D.json" "$OUT/D/build.json"
```

关闭临时测试后原包可直接启动。恢复原 69 用完整原包和原 849 项清单。original-web 已含动作改动，不作回退包。保留 D 用独立的 D/review。仅授权私有检查，不发布、合并、签名或建 APK。新轨 0 米。

## F 的改动与边界

[已接入 D 的 69 基线](https://github.com/rrfdth2-sys/WindStars/commit/a19ea4ae877b9905ca404e7cfecbafed2573d068) 保留。D 到 F 仅 [actions.ts 差分](../../forge/c03-ar3/stride-on-D.patch) 一处文件。原有 848 项逐字节相同。沿用同一个 D 模型，不重烘焙。运行时沿用现有发根阻尼，跑步增加一次正弦和限幅，起跳使用原先导腿符号，落地轻调抬起与侧偏。没有增加碰撞计算、骨骼、纹理、灯光、关键帧、动画时钟或资源加载。下落未稳定复现相交，保留 air 及 fall 的原参数。前一动作的阻尼可以短时间带入下一动作。

- [可编辑参数](../../forge/c03-ar3/stride.json) 由 [配方](../../forge/c03-ar3/pose.mjs) 限定在原 D 动作摘要上。拒绝重复应用和越界参数。[源回执](source-F69.json)、[构建回执](build-F69.json) 和 [保护性测试](guards.json) 覆盖逐项回读、正反向补丁、暂停与归零、10 至 120 Hz 调用。Web 相对 D 增加 112 字节。该测试没有测量硬件帧率。
- [平地双侧起跳](flat-pair.json) 使用原 Adventure、Character 及 Rapier，在测试地面逐步执行两次不同先导腿的起跳。两版各 454 个模拟步的操作与时序摘要相同。抽取 53 个姿态，63 个关节逐位相同。仅 mane 与继承它的 tips 变化，最大相对转角 14.32 度。子关节传播残差低于 0.012 毫米。
- 使用原 Blender 单线程检测，对 27 束下层头发的 5,680 个三角面与六类外部几何逐姿态比较。下表为出现外部相交的姿态数 / 跨姿态累计相交发面数。这里只检出手臂、袖口和手这一组。内部发束交叠另计。面数不是穿入深度或显示像素数。
- [E 的平地尝试](early-HOLD.json) 把单帧峰值从 139 增到 158，判定 HOLD。F 峰值为 46，仍有个别起跳姿态比 D 多，不能据此判定所有动作均无穿插。

| 样本 | 个数 | D | F |
|---|---:|---:|---:|
| 原地 | 1 | 0 / 0 | 0 / 0 |
| 跑步 | 18 | 9 / 237 | 1 / 1 |
| 起跳 | 14 | 14 / 923 | 8 / 180 |
| 下落 | 10 | 0 / 0 | 0 / 0 |
| 落地 | 10 | 1 / 4 | 0 / 0 |
| 合计 | 53 | 24 / 1,164 | 9 / 181 |

在前述 D 命令基础上复现 F。平地脚本另需原宿主的 @napi-rs/canvas 和 Python NumPy。复现默认参数使用空白私有目录。回退首选重新打开旧的 D/review。只需还原 F 源时，在独立的 F/coach 里对上方补丁依次执行 git apply --check -R 与 git apply -R，核对 [D 源摘要](source-D69.json)，再从还原后的源单独构建。两版均未覆盖原 69。

```sh
node "$F/stage.mjs" "$WORK69" "$AR2_D" "$OUT/F" F
node "$F/build.mjs" "$OUT/F" "$REC" "$PACK"
node "$T/guard.mjs" "$OUT/D" "$OUT/F"
for v in D F
do
  node "$T/steps.mjs" "$OUT/$v" "$OUT/steps-$v"
  blender -b -t 1 --factory-startup --python-exit-code 3 -P tests/c03-r8/overlap.py -- "$GEO/base" "$GEO/crest" "$OUT/flat-$v.json" "$OUT/steps-$v"
done
python3 "$T/compare.py" "$OUT/steps-D" "$OUT/steps-F" "$OUT/flat-D.json" "$OUT/flat-F.json"
```

## 地表与图像复现

依次完成 D 和 F 构建后再执行以下命令。使用原启动器随附的运行库。CHROMIUM_BIN 可指向已验证的 Chromium，中文对照图使用 Noto Sans CJK SC。输出位置均为新的私有路径。浏览器、字体或驱动版本不同可能使字节级图像摘要不同，成对比较须来自同一环境。

```sh
node "$T/world.mjs" "$OUT/F" "$OUT/F69"
blender -b -t 1 --factory-startup --python-exit-code 3 -P tests/c03-r8/overlap.py -- "$GEO/base" "$GEO/crest" "$OUT/world-F.json" "$OUT/F69"
node "$T/inspect.mjs" "$OUT/F69" "$OUT/world-F.json" "$OUT/F/build.json"
python3 "$T/compare.py" "$OUT/D69" "$OUT/F69" "$OUT/world-D.json" "$OUT/world-F.json" > "$OUT/world-pair.json"
node "$T/detail.mjs" "$OUT/F" "$OUT/D69" "$OUT/F69" "$OUT/detail"
node "$T/sheet.mjs" "$OUT/D69" "$OUT/F69" "$OUT/detail" "$OUT/world-pair.json" "$OUT/sheets"
node "$T/rollback.mjs" "$WORK69" "$OUT/D" "$OUT/F" "$OUT/patch-trial"
```

未跑实机、实际手感、外部发包和新的四连伤害测试。没有改正式地图、存档、物理、铁路、挡架、B25 或旧 4f11028 分支。新轨 0 米。
