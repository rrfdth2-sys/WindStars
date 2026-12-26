# C03 角色精修 · 银霜背发

2026-12-26 · 隔离候选，基线 `dfe7baa6`。按真实镜头复查后选择背发与两条结带，保留 Liora 的脸型、眼睛、角、手、剑鞘、衣装、骨架与原始动作。配方可独立撤回。仓库仅存增量和检查，模型、贴图、工程副本和画面不入库。

## 如何预览

使用有权访问的 R20 原始演武场副本，源提交 `6514f043d7d1e4bf97ab13f4f128903595fb80de`。模型 SHA-256 必须为 `c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588`。运行工具需 Node.js、meshoptimizer 0.22.0，验证另需 Three 0.180.0、glTF Transform core/extensions 4.5.1、Playwright 和 Blender。让工具从本地依赖目录解析这些包。

```sh
F=forge/c03-character-art-motion
T=tests/c03-character-art-motion
# SRC 原工程，QA 独立测试副本，OUT 新建私有输出目录，三者都在检出目录之外
node "$F/bake.mjs" "$SRC/public/liora.glb" "$OUT/silver.glb"
node "$T/inspect.mjs" "$SRC/public/liora.glb" "$OUT/silver.glb" "$OUT/unpacked.glb"
blender -b --factory-startup --python-exit-code 3 -P "$T/blender_roundtrip.py" -- "$OUT/unpacked.glb" "$OUT/blender.glb" "$OUT/blender.json"
```

将独立副本 `QA` 中的模型备份后，用 `silver.glb` 作该副本的 `public/liora.glb`。不要运行会重生素材的 predev 或 prebuild。直接使用项目自带的 Vite。回退只需放回原 GLB，原工程始终保持不变。

```sh
node "$T/web.mjs" "$SRC" "$OUT/base"
node "$T/web.mjs" "$QA" "$OUT/art"
node "$T/skin.mjs" "$SRC/public/liora.glb" "$OUT/base"
node "$T/skin.mjs" "$QA/public/liora.glb" "$OUT/art"
blender -b --factory-startup --python-exit-code 4 -P "$T/deformation.py" -- "$OUT/base" "$OUT/art" "$OUT/deformation.json"
node "$T/compare.mjs" "$OUT/base" "$OUT/art" "$OUT/deformation.json" art
```

测试沿用 R20 的浏览器入口，必要时用 `CHROMIUM` 指定可执行文件。生成的几何和逐帧骨骼矩阵只用于本地检查。浏览器截图摘要用于追溯同一环境中的结果，不要求跨显卡逐像素一致。

## 工坊接入

`bake(bytes, recipe)` 接受原始 GLB 的 Node Buffer 和 [可编辑 JSON](mantle.json)，返回独立 Buffer。配方中的 `mainTips` 沿绑定空间 X 从小到大排列，`outerTips` 按内外层镜像，单位毫米。每次从原始文件重新计算，禁止在已烘焙件上重复叠加。命令行用独占创建保护已有文件。传入第三个参数可另选配方。默认配方的验收脚本要求逐字节可复现。

- 按三角面连通性、UV、骨骼和环数选取 17 束主发、10 束外发。按环偏移中心线，保留截面和根部。沿发束中心线变形的逆转置修正法线。色槽、高光和冰蓝渐变烘入现有顶点色。
- 两条背饰结带与金边沿同一高度曲线贴合，结点以上位置不动。袖口、披带骨骼和正面刘海不参与。保留 65 个关节、28 段动画、逆绑定矩阵、自定义握持数据、顶点权重、索引、原图和全部 UV。
- 仅重写位置、法线和颜色三个 meshopt 视图。其他压缩流按字节复制。无新贴图、材质、透明层、着色器、运行时动画循环或动力学。

[核验记录与剩余限制](../../checks/c03-character-art-motion-20261226/README.md)

## B · 单手剑四连击

动作和造型可以分别应用。动作基于 [四连击数据](four-cuts.json) 和 [离线生成器](motion.mjs)。传入四个 R20 原始文本的文件名到文本映射，`compose(input, recipe)` 返回 5 个路径及其文本。也可使用命令行。生成器锁定原件的 SHA-256，拒绝混用另一个版本、重叠关键帧或覆盖输出目录。测试使用 Node.js 24.24.0。

```sh
# SRC 是只读的 R20 工程，QA 须是它的独立副本，OUT 为私有工作目录
node "$F/motion.mjs" "$SRC" "$OUT/motion"
# 可选第三个参数为自定义四击 JSON 的路径
```

在 **QA 独立副本** 里采用生成的目录结构。合并 `$OUT/motion/src/` 中的文件到 `$QA/src/`。同时测试造型时使用上文生成的 `silver.glb`。重新生成另一套配方时换空的输出路径。原工程、原 GLB、私有工程文件和测试截图均不要加入仓库。

| 生成位置 | 调整范围 |
|---|---|
| `src/animation/actions.ts` | 仅修改 slash1 至 slash4 的 19 个身体关键帧。前两击增加左臂向外的平滑弧线，避开背发。 |
| `src/animation/powerGrip.ts` | 第三和第四击的 11 个双手握持关键帧。相邻同向斜率取调和平均，转向和端点切线归零。离线计算切线。 |
| `src/animation/beats.ts` | 仅修改前三击现有的 buffer 字段。保留连击衔接、闪避、接触、持续时间和末击退出。 |
| `src/effects.ts` | 复用原剑光网格。首击出鞘后再起光，已有剑光随接触时机变亮并衰减。 |
| `src/animation/c03Grounded.ts` | 提供无状态的剑光强度函数与连击时间查询。无新的按键处理、队列或时钟。 |

- `body` 的第一个数是原帧时间，第二个数组是新的关键帧。长度用米，角度用弧度，时间用秒。第三、四击的 `grip` 记录相对双肩中心的手掌位置和剑轴角。
- `freeArm` 依次为额外外展角、首击抬臂开始和用时、首击单独结束时的回落开始和用时、次击回落开始和用时。首击接到第二击时两段在最大外展处延续。三、四击保持原有双手支撑机制。
- `bladeLight(name, age, dt)` 根据当前招式年龄返回现有轨迹的权重。低频渲染跨越接触点时补一次亮度峰值。权重会参与着色器计算，并非最终屏幕透明度。
- `nextTapWindow(name, age, pending)` 返回 `open, link, contact, remaining, canBuffer` 或 `null`。它只描述固定 60 Hz 下前三击的可预输入时间。HUD 或工坊可以读取，不能替代实际队列、角色状态和输入归属判断。原控制器的短按与可排队的蓄力松手共用该段窗口。未改蓄力档位和按住时间。
- 回退动作时从同一 R20 备份恢复上述 4 个原文件，移除这次生成的 `c03Grounded.ts`。回退发型只需替换 GLB。请勿将候选整文件直接覆盖其他 C03 分支，整合时按对应差异合并。

### 重放 B 阶段检查

先用每个工程自己的 TypeScript 和 Vite 做生产构建。在每份测试工程的根目录执行 `node node_modules/typescript/bin/tsc --noEmit`、`VITE_C03_COURT=1 node node_modules/vite/bin/vite.js build --base=./` 和 `node tools/offline.mjs`。不要触发资产再生成的生命周期脚本。下面的相对测试路径从本分支根目录解析，SRC、QA 与 OUT 建议使用绝对路径。需要测试主机安装的 Chromium、Blender 和本地依赖。

```sh
node "$T/recipe.mjs" "$SRC" "$QA" "$OUT/reproduction" > "$OUT/recipe.json"
node "$T/cadence.mjs" "$SRC" "$OUT/base-cadence.json"
node "$T/cadence.mjs" "$QA" "$OUT/crest-cadence.json"
node "$T/touch.mjs" "$SRC" "$OUT/base-touch.json"
node "$T/touch.mjs" "$QA" "$OUT/crest-touch.json"
node "$T/verify.mjs" "$SRC" "$QA" "$OUT" crest > "$OUT/crest-summary.json"
node "$T/production.mjs" "$SRC" "$OUT/prod-base"
node "$T/production.mjs" "$QA" "$OUT/prod-crest"
node "$T/film.mjs" "$SRC" "$OUT/film-base"
node "$T/film.mjs" "$QA" "$OUT/film-crest" "$OUT/film-base/film.json"
# 若已生成 A 阶段 base 数据，可复用同一批次。每个目标几何文件只创建一次
node "$T/web.mjs" "$SRC" "$OUT/base"
node "$T/skin.mjs" "$SRC/public/liora.glb" "$OUT/base"
node "$T/web.mjs" "$QA" "$OUT/crest"
node "$T/skin.mjs" "$QA/public/liora.glb" "$OUT/crest"
blender -b --factory-startup --python-exit-code 4 -P "$T/deformation.py" -- "$OUT/base" "$OUT/crest" "$OUT/skin-crest.json" --full
node "$T/compare.mjs" "$OUT/base" "$OUT/crest" "$OUT/skin-crest.json" motion > "$OUT/crest-court.json"
```

完成原项目回归后，可用下列步骤把结果整理成不含原件的 JSON。它会核验两份生产构建的在线与离线触屏截图摘要、310 张画布帧、真实骨骼轨迹、相交姿态和原始测试文件的一致性。检查时保留所有原始日志在私有目录。

```sh
TABS="$(pwd)/$T"
(
  set -e
  cd "$QA"
  node node_modules/typescript/bin/tsc --noEmit > "$OUT/crest-tsc.log" 2>&1
  VITE_C03_COURT=1 node node_modules/vite/bin/vite.js build --base=./ > "$OUT/crest-vite.log" 2>&1
  node tools/offline.mjs
  node "$TABS/rig-suite.mjs" > "$OUT/crest-rig.log" 2>&1
  for suite in c06 c03-drive c03-obstacles c03-court c03-court-charge c03-orbit
  do
    CHAIN=1 VITE_C03_COURT=1 node "tests/$suite.mjs" > "$OUT/crest-$suite.log" 2>&1
  done
  unset VITE_C03_COURT
  VITE_WS_M02_WORLD=1 OUT="$OUT/rail-crest" node tests/c03-handoff.mjs > "$OUT/rail-crest.log" 2>&1
)
node "$T/qualification.mjs" "$SRC" "$QA" "$OUT" crest > "$OUT/qualification.json"
```
