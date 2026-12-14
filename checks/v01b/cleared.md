# V01-B 06 · 双户地基和门前局部生态避让

仅 DEV 试走，F02 地形和道路未动，**不代表准入**。前序 [B05](joint.md) 的真实房间地板和门前有野花/草丛穿入。本轮复用 [G6a](https://github.com/rrfdth2-sys/WindStars/commit/0970598d1b6d4cdcba4b444e6cf780b1e1cff52b) 原样 src/{nature,eco,scatter-trial}.ts。B 新增的 [porchMask](../../studio/forge/rustic-clearance.ts) 只将已核对的真实旋转地基与踏步、胶囊门前停位交给原草地及林下两种散播，不挪地形或划大矩形。保留原座标、种子、质量档及可逆卸载。挂载结果另提供只读碰撞体列表（依次 35 代理、2 屋顶、1 活动门），为联测提供实际对象而非地图占位。

- [运行与数据](cleared.json)：同 [原路](joint.json) 5,555 步 + 两个冷启动各 132 步，误差各 0.099 mm；保持无攀爬、无离地、两次越界。保留原门扇阻挡和旧调查位台阶读回超差记录，未解决任意边缘存档。实景两间地板未再见花草。四个镜头调用数 56/47/41/34 不变，实际绘制三角数分别减少 1391/1391/1842/1842；刷帧软件 Chromium，不作为手机性能结论。
- [独立散播校验](../../tests/v01b-growth.mjs)：在同一宿主、同两户落点分别使用真实 meadow/undergrowth，各有两层共 18 个近块，分别只刷新 6、3 个相交块。用独立逆旋转和高度再次审计所有候选，实际过滤 515+581 簇，旋转外框内但足迹外 244+189 个抽样保持不遮让（抽样不一定产生成簇植株）。含非中心门、内外 5 mm 边界与高低异层负例。离开两地至旧区后重新回来散播指纹相同，重复撤销后所有属性/索引/绘制范围逐字节与未遮让时相同。真实游戏卸载 76 个碰撞体、2 个根节点，人物位置和参数水场快照未改。
- [隔离检查](guards.json)：正常启动、只有 rusticTrial=1、只有 studio=2 三种有效冷入口均无房屋载入、无私有请求。F02 与本候选同依赖 Vite --base=./ 两次发行构建的 20 个文件、18,435,611 字节全同，未发现试验钩子、模型或 DEV 路径，保留原 chunk 警告。旧门与墙体 [legacy.json](legacy.json) 对照不变。
- 待解：檐口木与墙面共面条纹，室外门前小径美术；原调查点的台阶角读档、阁楼上层通行、三类磨坊网格/传动、授权及全村联合仍 HOLD。桥、真实 W11、Android、本轮发行 NOT RUN。不得据本结果提升正式准入计数。

按 [B05](joint.md) 准备私有模型及 F02 底图，复用同一入口即执行本轮：
```sh
node_modules/.bin/tsc --noEmit
V01_OUT=.studio-build/b-proofs/replay06 node tests/v01b-joint.mjs
node tests/v01b-legacy.mjs > .studio-build/b-proofs/legacy06.json
cmp checks/v01b/legacy.json .studio-build/b-proofs/legacy06.json
node_modules/.bin/vite build --base=./ --outDir .studio-build/new06
# F02_OUTPUT：F02 265e196 的相同 public/、依赖和构建命令所生成的独立产物。
node tests/v01b-guards.mjs "$F02_OUTPUT" .studio-build/new06
```
恢复方式：关闭试验参数或卸载挂载，旧私有回执不覆盖。[B05 代码](https://github.com/rrfdth2-sys/WindStars/commit/9f09af27d1541dacc1f8ee4cb83d5e58b036686a) 可复现穿草原图。
