# 星图工坊：在 B16 原图组合连续场景

## 本批作用

原生开发基线为 B16 冻结源码 `4da5acd40fd9dcf7951806bd16b71894e621d769` 与同树发行记录
`daaee989d6cc3ce28cec3051dd8aa529257c35e4`。实际采用
G03-R2/G04 合立线 `0e46654af96bd984d52fff41bbcfd405c4b3cecc` 的四个功能提交；只在两个状态文档解了冲突，保留 B16 的状态并单独追加本页。

用同一 Forge 编译器组合两种现有模板，不建新测试地图：
- G03 人工矿道配方在原沉星阶道上层段，对旧旱人工轮廓做局部加强。
- G04 天然洞穴配方在悬瀑望台原支路，局部调整石褶和顶壁强度。下层用原地图实测 ID 和层级验证，不能通过改成 L-2 绕过宿主检查。

每段从原配方生成声明，和既有宿主范围取交集，在局部边界 2.1 m 平滑衰减；接缝、净空及湿区保护始终优先。同一渲染/物理入口使用原网格链路，无第二套引擎。原主次路网、原导航、坡底保护圈、已有瀑布、水动力、旧档、交通、素材闭包都保留。配方只改旱岩壳局部参数，不放置新灯或模型，不开启雪山或六元素。神龛、旧轨和其它区域按既有方案保留。此分支**不替代**独立的悬瀑望台岩壁/环境导航美术修正。

## 复验入口

`studio/examples/s6b-continuous-b16-project.json` 是精确 B16 的二域工程（仅公开地图结构，不含存档），
内容 SHA-256 `d4e63e784d523e217a0b61ae5c3f6bcf39555ca39e1c3285a4436f162183cafa`。
B16 规范编译后地区摘要 `716a13b99097c67ca10523e5d9f399d49f847de41178ea2c35144e9ef0fb00a6`。
先按仓库标准准备原授权 Web 模型与锁定依赖。

```sh
BASE=studio/examples/s6b-continuous-b16-project.json
RECIPE=studio/examples/s6b-continuous-lookout.json
node tools/forge.mjs continuous-plan "$BASE" "$RECIPE" mine-continuous-review
CANDIDATE=.studio-build/scene-reviews/mine-continuous-review/project.candidate.json
node tools/forge.mjs generate "$BASE" .studio-build/mine-continuous-old
node tools/forge.mjs generate "$CANDIDATE" .studio-build/mine-continuous-play
node tests/studio-continuous-static.mjs "$BASE" .studio-build/mine-continuous-play/static.json
node tools/forge.mjs trial "$CANDIDATE" studio/examples/s6b-continuous-tour.json .studio-build/mine-continuous-play
node tests/studio-continuous-live.mjs .studio-build/mine-continuous-old/districts.json .studio-build/mine-continuous-play/districts.json .studio-build/mine-continuous-play/visual
```

编辑器导入同一个 B16 工程，点「载入原矿区连续配方」和「局部更新原岩壳」，再用原试走入口。
修改已生成段时，CLI 可将前一版配置作最后一个参数；即时工坊使用本次编辑的生成记录。没有对应生成记录且局部已手工调整时会拒绝。原 8 类独立模板保持不变。静态校验报告仍为 `NEEDS_GAME`，永远不冒充试走票。

### 当前数据

- 组合配置净 553 B；G03 191 B、G04 228 B。当前输入首次即静态检查通过，没有手动补地形/路网或逐个摆物调整。
- 实测 Node 组合适配约 3.5 ms，包含共享编译器约 209 ms；未测可归属的真实计费 Token，故不报 Token 或提速比。
- 编译后除了两段 pockets 字段，原 B16 全部数据逐项相等；局部重生成只改变所选一段。重复输出逐字节不变；旧手工修正、重复 ID、重叠本地窗口拒绝；1454 既有勘测格的分布和湿区保护一致。
- 不合并、不签名或发布 APK；Android 真实覆盖、实机性能及全世界美术覆盖不属于此批验收。与其它修正一起发布时必须重新生成合立工程并运行该发行线门禁。

### 增量验收记录

- 同一 B16 真实干路 `月脉矿道 → 辉晶洞窟 → 折光大矿厅 → 沉星阶道 → 悬瀑望台 → 星泉密殿`，
  共 3,723 个固定物理步（L-1→L-2）。未飞行、潜水或传送；旧脚点 6 项逐点复位，隔离浏览器重载偏差
  约 0.9 mm，正常槽标记未写。本次软件 WebGL 试走墙时 55.2 s（含开页），不是设备性能。
- 实际工坊打开原工程后，点击组合并重复操作，和 CLI 编译结果相等；工坊打开真实渲染试走后检查同一份地区定义、正确区域及普通存档槽未创建。
- 本批没有添加待审物件。E10-B M22 的铜锭、有盖木托盘和木板，仅提示后续 **L-1** 干矿道有机会使用：
  精确缩放 1、边龛锚点，不改变通行或给物件加碰撞。先审批具体摆位、复核资源闭包、旧档和实走；
  不能用到 L-2 悬瀑望台，也未将它们写入本批声明。
- 与精确 B16 数据实际对跑：287 个互异合法旱脚点及 8 个旧水路探针全部无偏移；固定机位热启动差 ≤0.146 mm。
  旧水力方案、目标及运输登记、岩壳三角拓扑不变；在两次实景取样中每个版本的场景绘制数、三角数和灯数各自一致。
  确认局部壳的顶点摘要变化，实际 Rapier 网格与可见岩壳逐坐标相同；没有将改动替换成不可碰撞的贴图。
- 四项既有 Forge 套件及原有八类场景静态回归保持通过。仅比较两个取景位的绘制预算，不宣称全图移动端性能。
