# C03 · R8-69 跑动与起落

## 独立 D 基线

[69 的固定提交](https://github.com/rrfdth2-sys/WindStars/commit/f9ce431b961a466cb44cfa655973a391966fcc55) 封存了源清单与构建步骤。实际私有 on/coach 的 849 项按原路径、空字节、文件内容、空字节重新计算，结果为 `87aa5631…6c82f`。100 项生产 Web 的清单哈希为 `809381db…e592a`。原模型是 `c2b450c4…a4588`，动作文件是 `41f261e1…bcfb9`，均与 [AR2 D](../c03-r8-20261226/source-D.json) 不同。

- [源回执与可逆清单](source-D69.json) 仅接入 D 的 actions.ts、powerGrip.ts 和私有 GLB。原有 847 项逐字节相同，恢复这两份文本后重新计算 849 项摘要通过。皮肤、逆绑定、索引、所有动画压缩流、材质和纹理均保留。原作顶点 91,612、三角面 169,202、65 个关节、28 段动画、一个图元和一个材质。
- 69 已有预输入等待与蓄力步法修复。保留 game.ts、motion.ts、beats.ts 和原输入处理，不引入 AR2 较宽的前三击缓存、剑光辅助或旧控制器。动作速度、伤害、技能、物理、地图、存档、双挡架均无改动。历史四击 106 仅引用 [AR2 的记录](../c03-r8-20261226/README.md)，本次没有重跑。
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
