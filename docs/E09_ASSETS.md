# E09 · 星图工坊素材库

开发分支 `feature/s3e-e09-assets`，S2-X `4bae5c6b7f7526780e57d39c0339339836dcccfb` 为唯一基线。独立新增文件，不改五层地图、存档、协议或 APK。远端交接索引 `handoff/ai-resources` 对应 blob `32f9066447ef1608e83455ca649304881f9e4ed3`。

## M1 · 可复核目录与统一检索

已从两个已有 CC0 发行包核对 SHA-256、CRC、原作者许可、内附 ASSET_INDEX、所有依赖以及逐顶点边界、索引和材质。68 份 Nature 加 176 份 Medieval Village；15 款已适配模型按实际 scenery.glb 而非改造前树形记录尺寸。其余 229 款仅供检索，不因 CC0 就允许进入正式世界。模型 ID 为 qtn:包名:模型名；sha256 为源 glTF，dependencies 包含该文件、二进制、纹理各自的哈希与字节。坐标按 glTF 米制 Y 向上，origin 是局部包围盒下限。collision 是建议，不是碰撞测试结果。零命中的桥梁、专用地下与天空设施、音效不能当成已有可用资产。

Node 22.18 以上；索引复核使用 Python 3.10 以上。首次构建先按 [现有工程说明](SCENERY.md) 准备 public/scenery.glb。日常查询直接使用已生成元数据，不需下载大包。只在重新核验原包时运行 Python，--cache 可重复，默认还查 ~/.cache/windstars。--preview 只把固定来源的 glTF 及依赖放在 git 已排除且不在 public 的 studio/asset-cache 内。已存在来源不会被重复下载。--check 模式不改工程表；去掉它可重建表。--index 是可选交接文件交叉核验。

```sh
python3 tools/e09-index.py --cache /path/to/zips --index /path/to/CODEX_RESOURCE_INDEX.json --check
node tools/e09-assets.mjs query '{"text":"村庄 木栅栏","approvedOnly":true}'
node tools/e09-assets.mjs select '{"area":"森林","style":"风格化","seed":445,"limit":3,"maxTriangles":9100}'
node tools/e09-assets.mjs get qtn:nature:CommonTree_1
node tools/e09-assets.mjs audit '{"keys":["Prop_Crate","Prop_Crate","CommonTree_1"],"previous":["Prop_Crate"]}'
node tests/e09-catalog.mjs
```

CLI 与 Studio 共享 [registry.ts](../src/resources/registry.ts)，queryAssets 可查候选；selectAssets 默认且始终只用已审核项。text 为多词 AND 搜索，category 为主分类，tags / terrain / area / style 为精确标签交集，预算针对不重复模型的源文件哈希并集、近景三角面数及材质数。auditSelection 按实际放置次数计面数、按源文件哈希去重计字节；不是实际核心包体积。首次需要新增资源时先查现有库，不足再走人工风格、性能、授权、碰撞及核心适配审核。

**恢复点**：M1 测试见 [日志](../checks/e09/catalog.txt)。M2 待交付可旋转预览、图集与资源扫描报告；M3 待交付按需打包和示范地图核验。缩略图表目前预留，测试未覆盖 Android 真机。

## M2 · WebGL 真模型缩略图与旋转预览

M1 提交 308d64a。已用 Chromium + SwiftShader 依次渲染 244 个真实模型，预览均有可见像素。缩略图是 88×88 WebP，常用 15 款直接显示已适配核心，其余使用 CC0 源模型；不是正式光影的游戏截图。全量三维素材不写入 git、public 或 Android。开发机需校验原包并生成本地候选缓存；缺缓存时仍有 244 张小图和核心 15 款实时三维。额外的本地模型须经审核才能进入正式目录。

```sh
python3 tools/e09-index.py --cache /path/to/zips --check --preview
# Git 已包含缩略图。仅重制或核验时需要浏览器：
CHROMIUM=/path/to/chromium node tools/e09-thumbnails.mjs
CHROMIUM=/path/to/chromium E09_SHOT=panel.png node tests/e09-panel.mjs
node tools/e09-assets.mjs preview qtn:village:Prop_Wagon
```

接入点：只在工坊模块中导入 studio/asset-panel.ts；传入 mountAssetPanel(host, pick, scenery, renderer)。pick 只返回已批准、现有核心可找到的模型名。复用工坊的 WebGLRenderer 与已加载模型，每次选择或拖动时渲染离屏目标，不启动第二帧循环。选「候选」并单击「查看候选三维」会校验本地 glTF、BIN 和 PNG 的长度与 SHA-256；解析器仅接受这些依赖，不接收外部路径。仅在 localhost 或具有 Web Crypto 的安全上下文使用候选预览。

[三面板组件实测截图](../checks/e09/preview.png) · [测试记录](../checks/e09/preview.txt)。用独立浏览器夹具复核候选不可放置、损坏资源拒绝、旋转画面确实改变、核心模型选择与渲染器恢复。M2 未改动主工坊入口，交由工坊分支接入。下一步核对发行库、候选目录及本地缓存，补充多类型只读索引和按需打包。
