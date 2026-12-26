# 复现 R8 角色候选

仅适用于有权访问原私有工作副本的操作者。此分支只存配方、检查代码与摘要。角色、地图、存档、构建产物、截图和逐帧数据都应留在私有目录。运行时不需要外网。使用原 Node 24、TypeScript 5.9.3、Three 0.180.0、Rapier 0.17.3、meshoptimizer 0.22.0、Vite 6.4.6、Playwright 1.66.0 和已锁定的宿主依赖。

## 输入

- `R8` 是恢复的干净私有 R8。按 [c8c6189 复放说明](https://github.com/rrfdth2-sys/WindStars/blob/c8c61898c7af9cd48c63b5fa64318d73b519f88a/checks/cloud-c03-control-20261226/README.md) 的 final 副本提供 `HOST`。另按 [7d86e346 的复放说明](https://github.com/rrfdth2-sys/WindStars/blob/7d86e346ab0953e0c5cb0c9dd1a5775e5a52a736/checks/p0-local-20261224/54-r8/README.zh-CN.md) 的 candidate 副本提供 `P54`。三个目录分别锁定整树，排除顶层 .git 和 node_modules。拒绝混入其他分支或二次应用。
- `CTRL` 和 `PERF` 为上面两次提交的审计检出。恢复目录 `REC` 沿用其原始输入，其中的 c03-donor/model/liora.glb 由已有生成器校验。预先验证的 web-final 和 web54 及其同路径附加 .receipt.json 的回执分别作为 `BASE`、`BASE54`。使用绝对路径。输出 `OUT` 置于所有输入和检出之外，为新建私有目录。不要执行会重生素材的生命周期脚本。
- 复用 [原 B 配方](../c03-character-art-motion/README.md)。在内存中只取两份既有差分的 effects.ts 段，完整上下文须唯一。先逆变换为已知原件，生成并核对五份 B 版文件，再叠回原有技能表现。P0-54 使用自己的原版特效路径。没有写入现有工程的选项。

```sh
set -eu
umask 077
F="$PWD/forge/c03-r8"
T="$PWD/tests/c03-r8"
MODEL="$REC/c03-donor/model/liora.glb"
DRIVER="$CTRL/tests/c03-world-motion/turn-prepare.mjs"
PDRIVER="$PERF/checks/p0-local-20261224/54-r8/build.mjs"
node "$F/prepare.mjs" "$HOST" "$MODEL" "$OUT/B"
node "$F/prepare.mjs" "$P54" "$MODEL" "$OUT/P54B"
for j in B P54B
do
  (cd "$OUT/$j/source" && node node_modules/typescript/bin/tsc --noEmit)
done
node "$DRIVER" build "$OUT/B/source" "$REC" "$OUT/B/original-web"
node "$PDRIVER" 54 "$CTRL" "$OUT/P54B/source" "$REC" "$OUT/P54B/original-web"
node "$F/assemble.mjs" "$OUT/B" "$BASE"
node "$F/assemble.mjs" "$OUT/P54B" "$BASE54"
node "$T/guard.mjs" "$R8" "$HOST" "$P54" "$MODEL" "$OUT/B" "$OUT/P54B" "$OUT/negative-tests"
```

原工具只接收经验证的 R20 角色。保留它生成的 original-web 原样，复验其全部文件和输入回执。另建 web 目录，从上一步复制各文件，角色文件改用从同一原件生成并校验的 B 版，重新生成独立内容清单。原工具没有调用离线缓存后处理，候选保留相同入口条件。回退只需切回同一宿主的原 Web 和源码。original-web 含动作变化，不能作为完整回退版本。禁止用候选整文件覆盖正式树。

[检查点与限制](../../checks/c03-r8-20261226/README.md)

## 第二阶段 · 发束随剑势摆动

保持上文默认为 B。C 只在 `src/animation/actions.ts` 上叠一段次级动作，输入一定要是上一步核对过的 B。可编辑的 [四段曲线](follow.json) 每个点依次为该段招式中的秒数、后扬角和横摆角，角度用弧度。用原有动作时钟采样，每帧先写入原角色的惯性，再绕 mane 的局部 X 和 Z 轴转动。发尾沿用子关节的原摆动。整段响应以每秒 26 的系数衰减，收剑归零，不新增事件、计时器、骨骼或原片段。切回本次输出 B 即可单独撤回这层变化。

```sh
node "$F/prepare.mjs" "$HOST" "$MODEL" "$OUT/C" follow
(cd "$OUT/C/source" && node node_modules/typescript/bin/tsc --noEmit)
node "$DRIVER" build "$OUT/C/source" "$REC" "$OUT/C/original-web"
node "$F/assemble.mjs" "$OUT/C" "$BASE"
node "$T/follow-guard.mjs" "$HOST" "$MODEL" "$OUT/B" "$OUT/C"
```

### R8 原物理回放

`H0` 是 `HOST` 的一次性完整私有拷贝，包含已锁定的依赖。请为每个测试保留自己的 Vite 缓存。`SEED` 是控制候选的原合成换乘站样本。回放沿用 c8c6189 的 yard、host、field 三个文件。驱动只改两处版本校验值，在角色更新后读取既有骨骼矩阵。原回放对两组空连仍会断言失败。外层只在逐项命中与缺口和已知基线一致时通过，原始退出码和 HOLD 写入记录。

```sh
node "$T/native.mjs" "$CTRL" "$H0" "$BASE" "$REC" "$SEED" "$OUT/native-base"
for j in B C
do
  node "$T/native.mjs" "$CTRL" "$OUT/$j/source" "$OUT/$j/web" "$REC" "$SEED" "$OUT/native-$j"
done
node "$T/verify-native.mjs" "$OUT/native-base" "$OUT/native-B" "$OUT/native-C"
```

### 与 R20 原记录交叉检验

`T20` 指向本检出的 tests/c03-character-art-motion。`PRIOR` 是 e74cadf7 的原 R20 诊断目录，含 base、crest、crest-court.json 和两份 geometry.bin。`COURT` 是按原说明准备的 B 演武场源码完整副本，仅供本次测试，须与旧演武场分开。复用已有角色和依赖。只将其 B 版 actions.ts 换为刚生成的 C 版文件，保留所有原入口。原件和 C 版的 GLB 须相同。这里的帧计数包含起手前一帧。

```sh
cmp "$COURT/public/liora.glb" "$OUT/C/liora.glb"
cmp "$COURT/src/animation/actions.ts" "$OUT/B/source/src/animation/actions.ts"
cp "$OUT/C/source/src/animation/actions.ts" "$COURT/src/animation/actions.ts"
node "$T20/web.mjs" "$COURT" "$OUT/court-C"
node "$T20/skin.mjs" "$OUT/C/liora.glb" "$OUT/court-C"
blender -b -t 1 --factory-startup --python-exit-code 3 -P "$T20/deformation.py" -- "$PRIOR/base" "$OUT/court-C" "$OUT/skin-C.json" --full
node "$T20/compare.mjs" "$PRIOR/base" "$OUT/court-C" "$OUT/skin-C.json" motion > "$OUT/court-C-summary.json"
node "$T/verify-court.mjs" "$PRIOR/crest" "$OUT/court-C" "$PRIOR/crest-court.json" "$OUT/court-C-summary.json"
```

## 第三阶段 · D 的四击和其他动作

D 是从 B 单独生成的可选版，使用[第二版配方](follow-D.json)。在同一 mane 关节上把四式的曲线与跑动、转身、起跳、蓄力等 19 个动作的目标角度接续起来。两类目标按当前动作互斥，共用响应速率。每次更新从原始惯性姿态开始。动作方向、按键、伤害与所有身体骨骼仍由原逻辑驱动。恢复 B 可完全移除附加摆动。

```sh
node "$F/prepare.mjs" "$HOST" "$MODEL" "$OUT/D" D
(cd "$OUT/D/source" && node node_modules/typescript/bin/tsc --noEmit)
node "$DRIVER" build "$OUT/D/source" "$REC" "$OUT/D/original-web"
node "$F/assemble.mjs" "$OUT/D" "$BASE"
node "$T/follow-guard.mjs" "$HOST" "$MODEL" "$OUT/B" "$OUT/D" D
node "$T/native.mjs" "$CTRL" "$OUT/D/source" "$OUT/D/web" "$REC" "$SEED" "$OUT/native-D"
node "$T/verify-native.mjs" "$OUT/native-base" "$OUT/native-B" "$OUT/native-D" D
OPENBLAS_NUM_THREADS=1 python3 "$T/joints.py" "$OUT/native-B" "$OUT/native-C" "$OUT/native-D"
```

### 表面相交和动作采样

用 Blender 4.3.2 检查顶点和面，Python 3 加 NumPy 复核角度。以下执行顺序依赖已准备的原版、B、C 和 D。每次先用原文件清单校验两套几何，再减掉每帧各关节共有的世界平移，以免远离原点时损失精度。可选的 `--reuse` 加旧报告只接受脚本、Blender 版本、模型和当帧矩阵哈希匹配的记录。报告、合成输入和二进制数据均留在私有目录，仓库只保留校验器汇总后的计数与哈希。

```sh
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
blender -b -t 1 --factory-startup --python-exit-code 3 -P "$T/overlap.py" -- \
  "$PRIOR/base" "$PRIOR/crest" "$OUT/raw-field.json" \
  "$OUT/native-base" "$OUT/native-B" "$OUT/native-C" "$OUT/native-D"
node "$T/verify-overlap.mjs" "$OUT/raw-field.json" \
  "$OUT/native-base" "$OUT/native-B" "$OUT/native-C" "$OUT/native-D"
```

为每一版建立独立的 `$OUT/yard-$j` 演武场 B 源码拷贝，使用前文相同的原件和锁定依赖。保留 e74cadf7 的命令、角色、物理和断言。按每一次实际角色更新读取矩阵，120 Hz 时每步读两次。不能用这些频率推测设备帧率。

```sh
for j in B C D
do
  dir="$OUT/yard-$j"
  cmp "$dir/public/liora.glb" "$OUT/$j/liora.glb"
  cmp "$dir/src/animation/actions.ts" "$OUT/B/source/src/animation/actions.ts"
  if test "$j" != B
  then
    cp "$OUT/$j/source/src/animation/actions.ts" "$dir/src/animation/actions.ts"
  fi
  node "$T/rates.mjs" "$dir" "$PRIOR/crest-cadence.json" "$OUT/rate-$j"
done
blender -b -t 1 --factory-startup --python-exit-code 3 -P "$T/overlap.py" -- \
  "$PRIOR/base" "$PRIOR/crest" "$OUT/raw-rates.json" \
  "$OUT/rate-B" "$OUT/rate-C" "$OUT/rate-D"
node "$T/verify-rates.mjs" "$OUT/raw-rates.json" "$OUT/rate-B" "$OUT/rate-C" "$OUT/rate-D"
```

## 第四阶段 · 同一 D 配方在 P0-54 上的独立构建

在第一阶段的 P54B 旁生成 P54D。沿用 P0-54 的入口与特效，禁止将 c8c6189 的控制文件复制进去。两份 D 源码须使用相同的角色姿态文件和角色模型。

```sh
node "$F/prepare.mjs" "$P54" "$MODEL" "$OUT/P54D" D
cmp "$OUT/P54D/source/src/animation/actions.ts" "$OUT/D/source/src/animation/actions.ts"
cmp "$OUT/P54D/liora.glb" "$OUT/D/liora.glb"
(cd "$OUT/P54D/source" && node node_modules/typescript/bin/tsc --noEmit)
node "$PDRIVER" 54 "$CTRL" "$OUT/P54D/source" "$REC" "$OUT/P54D/original-web"
node "$F/assemble.mjs" "$OUT/P54D" "$BASE54"
node "$T/follow-guard.mjs" "$P54" "$MODEL" "$OUT/P54B" "$OUT/P54D" D
```

没有私有原件时，可在仓库根目录执行 `node tests/c03-r8/reports.mjs`。只需 Node，无需安装依赖。这会校验仓库中各份摘要和配方之间的对应关系。重跑游戏、重新测量蒙皮仍需要私有输入。

## 第五阶段 · 从生产 index.html 进入游戏

需要安装与原控制候选兼容的 Playwright 和 Chromium。将 `CHROMIUM_BIN` 指向可用的浏览器。自动回放运行在 Chromium 的临时移动触屏上下文，使用 SwiftShader。复用原测试的模拟应用来源，逐文件验证并从对应 Web 目录满足请求，外网请求失败。使用合成旧键，每次新建上下文。没有读取个人存档或使用设备相册。

`surface` 在风语草原从原点位进入。控件按下与松开、摇杆、转镜和缩放都经原界面，读取角色只读观察值。四击连续输出 155 张画面，连同起手前一帧有 156 份真实骨骼上传记录。其他片段按 1 至 6 个模拟步的时长提交显示时间戳。时间戳并不保证动作年龄恰好增长相同步数。`crystal` 使用合成样本中的 L-1 标识启动原位置恢复流程，并在常规操作之后追加同样的提前点按。

```sh
export C03_DPR=0.82
for area in surface crystal
do
  node "$T/play.mjs" "$area" "$BASE" "$SEED" "$OUT/view-$area-base"
  C03_FILM=1 node "$T/play.mjs" "$area" "$OUT/D/web" "$SEED" "$OUT/view-$area-D"
  node "$T/verify-play.mjs" "$OUT/view-$area-base" "$OUT/view-$area-D"
  blender -b -t 1 --factory-startup --python-exit-code 3 -P "$T/overlap.py" -- \
    "$PRIOR/base" "$PRIOR/crest" "$OUT/raw-$area.json" "$OUT/view-$area-base" "$OUT/view-$area-D"
  node "$T/verify-overlap.mjs" "$OUT/raw-$area.json" "$OUT/view-$area-base" "$OUT/view-$area-D"
done
node "$T/grip.mjs" "$OUT/D/liora.glb" "$OUT/native-D" \
  "$OUT/view-surface-base" "$OUT/view-surface-D" \
  "$OUT/view-crystal-base" "$OUT/view-crystal-D"
```

从每次送入 WebGL 的 20 × 20 浮点纹理中复制前 65 个骨骼矩阵，保持原 GPU 调用。握剑检查用原 GLB 的逆绑定矩阵恢复手掌与剑柄位置。先与同版原生回放的关节测点交叉核验。右手按四个标准步计，左手只看第三、四击两手共同握剑的时段。所有阈值均为同模型的数值比对，未测物理设备精度。

### 演武场与原证据

D 可复用第三阶段的私有演武场拷贝和旧 B 记录。软件绘制繁忙时，`court.mjs` 对已锁定的原脚本只改动截图等待上限，从 360 秒延至 900 秒。不改变采样步数、相机或判据。

```sh
node "$T/court.mjs" "$OUT/yard-D" "$OUT/court-D"
node "$T20/skin.mjs" "$OUT/D/liora.glb" "$OUT/court-D"
blender -b -t 1 --factory-startup --python-exit-code 3 -P "$T20/deformation.py" -- \
  "$PRIOR/base" "$OUT/court-D" "$OUT/skin-D.json" --full
node "$T20/compare.mjs" "$PRIOR/base" "$OUT/court-D" "$OUT/skin-D.json" motion > "$OUT/court-D-summary.json"
node "$T/verify-court.mjs" "$PRIOR/crest" "$OUT/court-D" "$PRIOR/crest-court.json" "$OUT/court-D-summary.json" D
```

## 第六阶段 · 银岭换乘站

车站有两条独立的观察路径。保留原生剧本严格的失败断言，再从生产入口操作原有车站按钮。两条路径的离车走距不同，不能拿其中一条替代另一条的结果。

### 固定步与原生判据

原生路径加载 c8c6189 的原脚本和既有 `yard-final.json`。沿用第二阶段的版本适配，在每一步加只读观察，不改走距、乘降规则或物理断言。原剧本在越过踏板外沿 0.34 m 后松开摇杆，21 步后发出收板指令，再过 3 步断言踏板已收起。原版在第 1,272 步触发失败。仅当失败位置、事件内容与原记录吻合时，外部比较器才正常结束。原始状态和内部退出码始终保留。

```sh
node "$T/native.mjs" "$CTRL" "$H0" "$BASE" "$REC" "$SEED" "$OUT/board-base" yard
for j in B D
do
  node "$T/native.mjs" "$CTRL" "$OUT/$j/source" "$OUT/$j/web" "$REC" "$SEED" "$OUT/board-$j" yard
done
node "$T/verify-board.mjs" "$OUT/board-base" "$OUT/board-B" "$OUT/board-D" "$OUT/seat"
blender -b -t 1 --factory-startup --python-exit-code 3 -P "$T/overlap.py" -- \
  "$PRIOR/base" "$PRIOR/crest" "$OUT/raw-seat.json" \
  "$OUT/seat/original" "$OUT/seat/B" "$OUT/seat/D"
node "$T/verify-overlap.mjs" "$OUT/raw-seat.json" "$OUT/seat/original" "$OUT/seat/B" "$OUT/seat/D"
```

`seat` 只含原生测试中第 964 至 1,092 步的连续矩阵和最少必要标签，覆盖蓄力、坐下、坐稳、起身与恢复。分类依据旧脚本读取的界面状态，同时检查物理胶囊的真实开关。第 1,051 步的界面读数落后物理状态一步。不能用该界面值修正物理读数。

### 游戏画面与原面板

沿用 1280 × 840 视口，单独将此场景的设备缩放设为 0.62。原生面板依赖可信点击事件。浏览器发出一次触摸，记录被动监听到的点击与座板支撑，未直接调用事件处理函数。摇杆沿踏板前进和退出。站台实景只检查到坐稳后的转镜。原版第三轮点击“起身”超时，D 版到该按钮之前就停止。没有用脚本代为调用起身。

```sh
for j in base D
do
  scene="$BASE"
  if [ "$j" = D ]
  then
    scene="$OUT/D/web"
  fi
  C03_DPR=0.62 C03_STOP_AT_SEAT=1 node "$T/play.mjs" yard "$scene" "$SEED" "$OUT/view-yard-$j"
done
node "$T/verify-play.mjs" "$OUT/view-yard-base" "$OUT/view-yard-D" --seat
blender -b -t 1 --factory-startup --python-exit-code 3 -P "$T/overlap.py" -- \
  "$PRIOR/base" "$PRIOR/crest" "$OUT/raw-yard.json" "$OUT/view-yard-base" "$OUT/view-yard-D"
node "$T/verify-overlap.mjs" "$OUT/raw-yard.json" "$OUT/view-yard-base" "$OUT/view-yard-D"
```

这里的复现命令将两版都停在相同区间。保有原始三轮记录的私有工作区可直接把第三轮目录作为原版输入，并在 `--seat` 后另附第一、二轮目录，用于核实超时、失败位置与前缀一致性。不会把失败记录改写为全程通过。原版第三轮未到达旧键读取，摘要保留空值。

### 单独核对角色起身

```sh
node "$T/seat-view.mjs" "$OUT/D/source" "$BASE/liora.glb" "$OUT/D/liora.glb" "$OUT/seat" "$OUT/seat-view"
```

只读取原生记录第 995 至 1,058 步，重放 64 个实际关节矩阵组。两版各使用对应 GLB、同一份原角色着色器与独立固定正交相机。镜头涵盖两版全部姿态，保留每步的世界位置。逐份比较上传到 WebGL 的 65 个骨骼矩阵是否与原生记录逐字节相同。角色以外没有加载车体、植被、地面或碰撞。未更新表情与眨眼。不能用该视图证明站台按钮可用、脚底支撑、与车体的间隙或正式渲染效果。

## 第七阶段 · 对已有时间记录做离线核验

下面只需要原生 D、两套完整地表记录和一套原版短校准。已有记录可直接使用，无须再次运行世界。校准使用第五阶段相同的浏览器、缩放和入口。其生成命令仅供缺失原始记录且有充足空间时参考。

```sh
# C03_DPR=0.82 C03_FILM=1 node "$T/play.mjs" aligned "$BASE" "$SEED" "$OUT/view-aligned-base"
node "$T/verify-play.mjs" "$OUT/view-aligned-base"
node "$T/timing.mjs" "$OUT/native-D" "$OUT/view-surface-base" "$OUT/view-surface-D" "$OUT/view-aligned-base"
```

完整回放和短校准的第一段显示时长不同。两版完整回放须产生逐步相同的动作和年龄，原版短校准须与固定步记录逐步一致。没有 D 版短校准。原文件的照片质量参数分别为 0.965 与 0.92。报告中的画面标记不能代替伤害读数。
