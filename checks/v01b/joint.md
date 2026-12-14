# V01-B 05 · F02 湿版连续双户试走（门和地基候选）

- **隔离 DEV**。从 [F02](https://github.com/rrfdth2-sys/WindStars/commit/265e196926f5c8cce382faa4bb0fb450b3979950) 和 [B 原验收](https://github.com/rrfdth2-sys/WindStars/commit/9b7a8171553c1dbdde195f2923de2708137d516f) 接续。F02 原路/地表/参数化 S4 不变，未含 F03 桥。按 [旧合同](host.md) 使用两户 S101 的真实候选（未准入）；私有文件不随 Git 发送。
- **运行入口**。仅 DEV 且 ?studio=2 真实试验、rusticTrial=1，挂在原 restore 之前。核验 B24 五区、E 湿版道路和私有模型指纹，限定唯一选址和合法门锚，拒绝更换道路、旧图或重复挂载。WorldCore 先执行原 tick/inside/interact；两户复用同一物理步和真实碰撞，原生存档结构不变，未添加正式地图对象。卸载归还原方法。独立预览刷新时门为关闭，不持久化门状态。
- **结果** [joint.json](joint.json) Chromium 真实游戏 WebGL 软件绘制，固定 60 Hz 步进（非显示帧率）。试验初始点 L0 (240,132)，沿主径、支路/环路分别至 cw-home、cw-loft，再走回旧区。5,555 个 Rapier 步约 275.925 m，跨界两次，未调用移动瞬移、飞行或攀爬。每户真实触控开门、走入、关门、阻挡开门、退让、开门、走出、关门。两户地基各 593/693 采样，38+38 个碰撞体；地基最浅埋设 0.615/0.515 m，地板最小净余 0.032/0.023 m。门体朝向最大偏差低于 1e−6 rad。水场首末摘要相同（不是全水系复测）。36 停点当场 restore 最大 20.187 mm；两个独立页面使用各自室内闭门保存的原槽快照启动，各误差 0.099 mm，再真实开门离开，各 132 步。普通槽保护标记保留。并非用户存档迁移。
- **负例/限制**。第一次 [扫掠区阻挡](joint-sweep-hold.json) 在门内约 1.04 m 时开门被拒，改为明确验证拒绝再退开；未放宽防夹。第二次 [旧调查点](joint-step-hold.json) 离踏步仅 0.15 m、不到胶囊半径，在阁楼前 restore 高差 60.003 mm >50 mm。保留原调查点作地形数据，实际停位从门锚加踏步、胶囊半径及 0.08 m 净余推导，满足 1.2 m 交互半径。**原点和任意台阶边缘存档仍 HOLD**。跨台阶胶囊下方中心垂线间距峰值 133.240 mm（不能作平地或悬空判断）。仅在实际踏步范围加胶囊半径内，用 Rapier 最近实体面到下半球的距离校验，169 样本最大支持误差 14.197 mm；其他位置传统垂线最大 21.182 mm，各保留 50 mm 限制，全程 grounded。打开方式采用真实移动控制和触控，不覆盖所有触摸机型。
- **复核**。旧碰撞序列 [legacy.json](legacy.json) 对照完全相同；f01-door-cycle、timber、tsc 通过；[默认画布](joint-canvas.json) 与 F02 11/11 相同（首拍身体高度时序边界见 F02）；Vite --base=./ 默认构建与同依赖 F02 全文件逐字节相同，保留已有 chunk 提醒。未改签名、发行或正式场景。图像保留私有 SHA。室内穿草及近门植被需另行处理，房屋美术/准入 HOLD，水磨坊独立 HOLD，Android NOT RUN。
- **工坊分类**。B 原生成器候选复用，C 门停位调试，D 已补按地块挂载、门体联动和运行前核验；并非工坊正式准入。复验先按 [F02](../../docs/V01_F_TRAILS.md) 生成 production-probe 和 f/roads/paired，按 [B03](host.md) 准备私有 OUT、校验 index，然后在未使用的工作目录执行：

```sh
mkdir -p .studio-build/v01b-private
cp "$OUT"/*.glb .studio-build/v01b-private/
export CHROMIUM="$BROWSER" WS_NAV_TIMEOUT=180000
V01_OUT=.studio-build/b-proofs/run05 node tests/v01b-joint.mjs
```

只允许 127.0.0.1 试验服务，不要部署缓存。回退：关掉试验参数、移走私有缓存，或从 F02 重开隔离副本。正式宿主不需要本分支。
