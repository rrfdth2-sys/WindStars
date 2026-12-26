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
