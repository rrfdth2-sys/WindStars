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
