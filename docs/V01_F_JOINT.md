# V01-F / 01：A R4 + C S4 + D 地图的联合试走

2026-12-14，独立分支 `feature/v01-f-joint-dry-wet`。**仅东侧肩部到新区的连续试走、原生 S4 支流及地图对位通过。不是村庄交付或发行许可。**

### 来源和边界

- B24 `9f32f9c7f71ad661cac8a64403fdf3426cf46636`；本分支从 A `896c685d7cd21e0e18a7f3b5e6c57775646b15ab` 切出。原地图与已交付包未写入，未合并其他分支。
- C `483c115f64b2846c90de5ab286a7b65f4d80c627`；D `7913a36b93410a476227ef39ee462db607430aa8`。摘取现有源码及测试，不互盖生成器或回退 A 的 R4 旧图保护。干版 `studio/examples/creekwind-boundary.json` 不变，湿版 `studio/examples/creekwind-s4.json` 独立生成；二者只选其一，同一个区域 ID，不叠加。
- `617a9f57f05cfd014dd141225eda8b04d45e5766`：联合运行时、干湿编译、游泳、拍照与冷启试走。D 画布在 `src/map.ts` 查询同一 S4 水场 `waters.surface(x,z,0)`，不再另推水面；水力仍只归现有游戏。C 是参数化水场，不是 W11。
- `2b74f9eb7d6d58be5676f3ae79d8c16ed7d9c089`：共用 A 边界常数，修正 D 瓦片栅格，复测地图、地形保护、行走和静态回归。相对上一笔唯一游戏源码差异为 `src/cartography/surface-chart.ts`。测试不直接写正式地图、ID、存档结构或客户端发行配置。禁用外扩只需不加载此隔离配方；整批回滚使用原 A 或 B24，不要改写已交付包。

### 实测账本

所有路径相对 [checks/v01-f](../checks/v01-f/)。运行入口是 Vite `/?studio=2` 开发版真实游戏，隔离浏览器上下文和合成存档。键盘驱动 Adventure/Rapier 60 Hz 步进，触控地图由 Chromium 触点事件驱动；不是录制动画、Android 或显示帧率。

| 检查 | 结果、范围和回执 |
| --- | --- |
| Forge | `compile.json`：湿版新增 340 字节参数，地形指纹不变，8 种错误输入拒绝。原图 246,016 m² → 264,113 m²；新区 19 个轮廓点、18,097 m²，约 16,259 m² 在原背景绘制范围之外。是掩膜面积，不等于已全域试走。第二参数样板 17,941.5 m² 只复核地形编译。22 项外扩负例、同输入零重编、改单区仅本区重编，见 `boundary.json`。|
| 旧图保护 | `protection.json`：247,009 个高程/归属点、100 旧 LOD、256,036 旧顶点的位置、索引、法线、颜色等摘要均未变；159 个接缝顶点最大高差 0。禁用时不可外部恢复，启用方可。与 D 既有 [B24 对照](V01_D_B24_CANVAS.json) 的雷达与两种地图五层画布哈希 11/11 相等，见 `canvas.json`。|
| 陆路 A + D + C | `crossing.json`：湿图上走干岸，从旧地 (240,132) 跨 x=248 到 (314.86,94.12)，点开地图后沿路返回。2,973 步，未离地、飞行、攀爬、游泳、越界或传送。两次边界转换分别归属 creekwind / meadow。19 个停点均有雷达中心跟踪，最大还原位差 20.15 mm 以内。5 处正交投影地形与实际渲染网格、物理地面的高差均 <0.002 mm。|
| 冷启 | `restore.json`：独立试走 2,764 步；新区保存后新页面重新注入同一合成存档，L0、身份、落地、进度一致，误差 0.2054 mm。假冒旧 ID、掩膜凹口和错误一侧均拒绝。本项不是 Android 重启。|
| 汇入口 | `water.json`：16,145 个旧水场探针一致，新河 486 个样点，41 条横断面接缝最大水面差 0.0035 mm、床差 0.0785 mm。水中**单独诊断放置一次**，原逻辑下游至旧图再游回，共 1,251 步、1,251 次泳态更新、1,251 次物理移动，未再次传送。未验证从陆路直接入水的全过程。|
| 网格与岸线 | `view.json`：1 个绘制归属，681 条水面射线与 681 条 Rapier 河床射线；无漏画、双层或干点误绘。水面最大偏差约 3.28 mm，河床约 0.0101 mm。仅数值通过，不代表岸线美术验收。|
| 地图 | `tile-boundary-negative.json` 记录修复前 32 m 瓦片边缘亚像素混色；未丢失 S4，但支流 485 点中全景 11、放大 4 点变暗。保留精确矢量、裁切及物理坐标，仅把相邻瓦片边界对齐同一设备像素。修后全景与触摸放大平移各 554 个河心点（35 旧区 + 34 过渡 + 485 新河），以及小地图可见 339 点全部匹配、3 个干点未涂蓝，复位一致；玩家标记中心误差 0.111 / 0.051 像素以内，见 `crossing.json`。|
| 开销 | `chart.json`：36 个原标记，65 次受控位置的雷达调用中两侧采样无空白；实测单次雷达调用 p50 0.7 ms、p95 1.0 ms。30 张缓存瓦片计 122,880 B 原始 RGBA（不含画布/驱动开销），热读无新增，局部失效仅重建 1 张。19 次游戏停点快照为 384–629 次绘制、553,135–891,516 个三角面，不能作为移动端预算通过凭据。|

### 可复现入口

Node 24.24.0，锁定依赖 Playwright 1.66.0、Three 0.180.0、Rapier 0.17.3、Vite 6.4.6、TypeScript 5.9.3，Chromium 158.0.8127.0，SwiftShader，默认移动视口 844×390。最初系统 chromium 启动器缺后端，五个用例未进入游戏；使用已有项目 Chromium 全部复跑。新检出先按仓库说明准备锁定依赖与 B24 的离线游戏资产（本批复用已校验缓存），指定可运行的 `CHROMIUM` 绝对路径。以下在独立工作树执行：

```sh
set -eu
sha256sum -c checks/v01-f/runtime-assets.sha256
f=.studio-build/f
mkdir -p .studio-build/prism "$f"
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/loading-bay.json loading
node tools/forge.mjs generate .studio-build/prism/loading-bay.json .studio-build/production-probe
node tools/forge.mjs generate studio/examples/creekwind-boundary.json "$f/dry"
node tools/forge.mjs generate studio/examples/creekwind-s4.json "$f/wet"
node_modules/.bin/tsc --noEmit
node tests/v01-a-boundary.mjs
node tests/v01-c-compile.mjs > "$f/compile.json"
base=.studio-build/production-probe/districts.json
wet="$f/wet/districts.json"
export WS_NAV_TIMEOUT=180000 V01_RECIPE=studio/examples/creekwind-s4.json
node tests/v01-c-water.mjs
node tests/v01-c-view.mjs
FAST=1 V01_OUTPUT="$f/route" node tests/v01-a-walk.mjs
V01_PROTECTION="$f/protection.json" node tests/v01-a-protection.mjs
node tests/v01-d-baseline.mjs "$base" > "$f/v01-d-baseline-joint.log"
node tests/v01-d-chart.mjs "$base" "$wet" > "$f/v01-d-chart-joint.log"
node tests/v01-d-crossing.mjs "$base" "$wet"
node tests/v01-f-verify.mjs --from-run
npm run test:forge
npm run test:storage
```

`node tests/v01-f-verify.mjs` 不带参数只交叉检查归档回执，不重新跑游戏。附 `--from-run` 时另对本轮游戏截图、关键源码、编译数据及干湿地形哈希进行核对。要复现修前失败，在独立临时工作树用 `2b74f9e` 的测试和 `617a9f5` 的 surface-chart.ts 对同一湿版运行 crossing；应返回非零。原图仅私有归档，图片字节 SHA-256 在 crossing 和 view 回执内，不与旧浏览器的未冻结时间帧强求逐像素一致。

### 下一断点

- A：旧图「杉木里」（jade-east）长线与村口的整段往返仍 **HOLD**，不把已通过的 8 m 旧地肩部等同于该长路，见 [原始断点](V01_A_BOUNDARY.md)。
- C：直接停在 x=256 归属面会反复切换水体的[原负例](https://github.com/rrfdth2-sys/WindStars/blob/483c115f64b2846c90de5ab286a7b65f4d80c627/checks/v01-c/port-stop-hold.json)仍 **HOLD**；本批检验双向穿越，非停留。源头封端、水下植被、岸线和远景轮廓继续 **HOLD**。
- E：应以本分支的湿版指纹复核道路、桥址及承托后，再把实际路网和核准建筑加入独立样板；不可把 `chart.json` 的 bridge/road 等固定探针名视作建筑已接入。B/G 的外部原始资产不在本分支。
- 桥、房屋、完整村庄、W11 动力、手机性能和 Android 真机 **NOT RUN**。未新增正式资产准入，未签发 APK。
