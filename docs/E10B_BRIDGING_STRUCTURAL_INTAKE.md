# E10-B | Bridging 独立增量送审

## 可追溯输入
- [FacadeGaikan：Bridges and Stuff](https://opengameart.org/content/bridges-and-stuff)，原作者发布页列出 CC0 1.0，并提供 Bridging.zip。用户给的 ZIP 和发布页链接实际取回的 ZIP 逐字节相同，SHA-256：`909d0d8c56cab3465e1a972e7ed5c75aea272e22536ff97a2151e307dec7f41a`（681,222 B）；ZIP 无独立许可文件，作者发布页声明作为依据，已另留来源记录。
- 验 CRC，白名单解开 .blend 和素材，不向资产目录之外写入、不运行原件脚本；用 Blender 4.3.2 后台禁用 autoexec。只导出 5 个独立网格，不导出作者场景里的灯、相机或编辑工程。源预览及 XCF 不打入游戏。
- 保留每个资产原 UV 和纹理角色，工作副本将木、石、金属做受控色彩与 PBR 粗糙度校准。GLB 坐标 Y 向上、地面中心为轴心、统一缩放不压扁台阶、木件共用一张衍生纹理。小件没有为了指标强制简化，最低/最高 268/730 三角面；审批前不做没有场景依据的 LOD。重复导出五件字节一致。

## 增量工具证据
已有 E10-B 导入器未改。首次技术入库 5 款、8 个依赖对象（5 几何 + 3 共享贴图）。重复导入 5/5 复用、0 写入，5 个几何签名互不重复，也不与存量 531 款匹配。衍生包 SHA-256：`7e5d10969eb8b5f1283ae787c38cbce9b3da910579b9741644fb295c3d68e40e`，仅开发候选，不是游戏更新包。

| 模型 | 三角面 | X×Y×Z（米） | 用途与门禁 |
|---|---:|---|---|
| 石桥 | 268 | 3.48×2.09×7.00 | 实际桥面比 AABB 短，必须补齐两端落地、栏边和有效净宽。 |
| 木桥 | 730 | 3.48×1.68×6.38 | 验实际支撑、两端坡差与碰撞，不能直接当可走悬桥。 |
| 木栈桥／码头 | 338 | 2.88×1.44×6.72 | 验落地后接缝／桩底，不拿浮空摆件作为合格样本。 |
| 木阶 | 320 | 2.60×1.51×1.56 | 需用足部轨迹验证逐阶、上／下和临边。不是石阶。 |
| 金属梯 | 332 | 1.00×2.00×0.10 | 装饰或可爬是不同的角色合同，未验爬梯。 |

不新增正式准入。不得把可显示原件或撞击射线结果等同于实际通行与承重。

## 实际游戏门禁
同一隔离游戏场景依次加载五件 GLB，逐件只加一个按实网格的临时 Rapier 碰撞；用过滤器只取该碰撞体，另查外部遮挡。共 825 条俯射，外部遮挡 0；梯、木栈桥、木阶、木桥命中样本渲染／碰撞最大差值都小于 0.007 mm。石桥有效命中 151 条，其中 26 条差值超过 3 mm、最大约 0.58 m，弧形侧墙、桥面和地脚不得用这套碰撞直接放行。木桥中心有实际开孔，136/165 命中不是“整桥地面连续”。

木阶用两端真实临时平台接住，角色实际键盘步行上、下各 51/50 个固定步，保持原控制器，起终点约高差 0.78 m；165/165 采样对齐。中心试玩通过，不等于在山坡摆放通过：临边／脚底支撑、不同接缝和材质尚需复验。梯子未验角色攀爬。此次不将素材送进正式地图或 APK。
- [实际渲染与碰撞详细记录](../checks/e10b/bridging/actual-game-survey.json)
- [木阶实际双向试走](../checks/e10b/bridging/actual-stair-walk.json)

## 复现
在独立 checkout 内提供原始 ZIP，安全解包至 `<stage>/source/` 后：
```
python tools/bridging/bake-textures.py <stage>
blender --background --factory-startup --disable-autoexec <stage>/source/Bridging.blend --python-exit-code 1 --python tools/bridging/export-models.py -- <stage>/normalized
python tools/bridging/package-candidates.py <stage>
python tools/e10b-incremental.py import <stage>/bridging-normalized.zip <stage>/cache --source-json '{"namespace":"facadegaikan","pack":"bridging","author":"FacadeGaikan","url":"https://opengameart.org/content/bridges-and-stuff","licensePath":"LICENSE.txt"}'
```
游戏隔离证据使用原项目生成资源与 Chromium；只在干净临时 checkout 把规范化 GLB 临时放进 `public/__e10b_bridging/`，依次运行 `CHROMIUM=<chromium> node tests/e10b-bridging-game.mjs <stage>/game-qa` 和 `CHROMIUM=<chromium> node tests/e10b-bridging-stair-walk.mjs <stage>/game-qa`。不能把临时目录留入正式构建。
