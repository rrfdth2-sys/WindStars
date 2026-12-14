# G07 v2.3 | 既有矿区四锚点实勘（B19）

结论：**四点可实走、可存读；三个实际归属与 G07 一致。四点仍是勘测点，不是施工许可。** 原坐标未移、正式世界未修改，未建任何新旧矿区连接。独立山体实验区另行验收。

- 输入：G07 v2.3 交付 ZIP SHA-256 `edab554dbd34d974df1682969059f49c910f3465214be27101ae939e03172c43`，原档 `existingMineSurvey.anchors`。
- 环境：B19 源码 `e5cead861578319b20fa98b5e6c0c572146c9b8f`。复编官方矿区投入数据，序列化 SHA-256 `ad7bb3427d72304143adcfbce78909a860276620c29c92d761e58e528d0363b9`。不是基础世界备用矿洞：确认启用了实际分区岩壳。实测为 Chromium 1024 × 512 的游戏运行渲染与现有 Rapier，不是 Android 真机测试或概念图。

| 原设计锚点 | 原坐标 x/y/z、层 | 精确点实测归属 | 横向物理净空，中心碰撞头空 | 接口风险 |
|---|---|---|---|---|
| ore-line-west | −134/−9.7/−91，L−1 | 辉晶东西矿轨 `ore-line` | 南/北各 3.0m，宽 6.0m；头空 5.8m | 旧辉晶洞窟／矿轨接缝。实走停在 x≈−134.007，仍属老辉晶洞窟，而精确 x=−134 属矿轨，存档 ID 不可相互覆盖。 |
| miners-loop-sw | −122/−9.7/−91，L−1 | **折光大矿厅 `prism-atrium`，不是 `miners-loop`** | 南侧约 9.02–9.06m；其余三个方向 12m 探测内不撞；头空 7.851m | 原点和 ±2m 网格均归矿厅。图纸 6m 不等于此敞开交汇口；改接入逻辑前需明确它是矿厅接口还是环线接口。不要静默移动锚点。 |
| ore-line-east | −86/−9.7/−91，L−1 | 辉晶东西矿轨 `ore-line` | 东面 3.0m，南 9.0m、北 3.0m；头空 5.8m | 与实际矿脉下站距离 3.45m（水平）；它是候台侧开口，不是标准 6m 矿轨截面。保持下站、召回和登乘净空，另做载具动态包络试验。 |
| vault-link-west | −134/−26/−200，L−2 | 密殿东廊 `vault-link` | 南/北各 3.0m，宽 6.0m；头空 5.5m | 往返由密殿东廊走入星泉密殿，回程 x≈−134.122 仍属星泉密殿。原点、老区地面和双方存档 ID 都需保留；没有扩大探测到水下连接。 |

**走查证据。** 旧辉晶洞窟 → 矿轨西 → 大矿厅交汇点 → 矿轨东 → 巡矿环线 → 沉星阶道下至 L−2 → 密殿东廊 → 星泉密殿 → 返回东廊。物理链共 3,822 个 60Hz 步，无飞行、潜泳、乘载具、手工瞬移。四个实际停点分别在隔离页存档并从真实游戏存档启动，待双脚落定，重载误差约 0.006–0.106 mm，保持当前区域 ID 和层。四个名义坐标单独验证精准落脚及原位恢复（测得误差 0），错层存档被拒。以每点 X/Z 各 ±2m、间隔 1m 共 100 点，在原碰撞系统中全部可站、可恢复，未采到水体；常规存档仅放置隔离哨兵并验证未变，不加载或写入用户真实存档。中心头空是脚面到首个向上实体碰撞；横向射线在脚上 0.25/1.0/1.7m，12m 不撞仅表示探测下界，不说明存在可合法穿越的新连接。

**后续施工门禁。** 分别定义两处西接缝双侧的稳定 ID，磨合两侧旧坐标及通行；对矿厅交汇点先审正归属／连接方向；矿梯端保留既有站台与载具动态净空。拟建连线要单独验证蕨林斜井 9m 避让体、密殿东侧河洞完整性、碰撞和旧存档，再向用户报批。本站勘察不对未来隧道、结构、生态或性能做通过承诺。

## 复现与验收证据

准备既有 B19 GLB/纹理转码器（见 `docs/SCENERY.md`、`public/basis/README.md`）、锁定依赖及兼容 Chromium。从本分支或同 B19 源码执行：

```sh
mkdir -p .studio-build/g05-scout .studio-build/p1
node tests/g05-candidate.mjs studio/examples/g05-b17-base-project.json .studio-build/g05-scout/accepted0.json G05
node tools/forge.mjs generate .studio-build/g05-scout/accepted0.json .studio-build/p1-base
node tests/p1-ore-candidate.mjs .studio-build/g05-scout/accepted0.json .studio-build/p1/project.json
node tools/forge.mjs generate .studio-build/p1/project.json .studio-build/p1-candidate
CHROMIUM=/path/to/chromium node tests/g07-mine-anchor-live.mjs
```

- [完整实测逐点 JSON](../checks/g07-mine-survey/live.json)：原数值、四方碰撞、100 采样、实际走查坐标、原始 PNG 哈希及存档读回记录。
- 实景（原始游戏 PNG 的 JPEG 转码）：[矿轨西](../checks/g07-mine-survey/shots/g07-anchor-ore-line-west.jpg) · [大矿厅交汇](../checks/g07-mine-survey/shots/g07-anchor-miners-loop-sw.jpg) · [矿轨东](../checks/g07-mine-survey/shots/g07-anchor-ore-line-east.jpg) · [密殿东廊](../checks/g07-mine-survey/shots/g07-anchor-vault-link-west.jpg)。
- 未做独立连续视频、Android 真机、未来施工范围或载具动态试验；本分支只提交验收工具和证据，无玩法修改、无合并、无签包或发行。
