# 溪风村 F05a · B25 私有联合生产入口（不是发行版）

**用途：独立分支、离线验收。** 不签名、不打 APK、不上传发布服务。无版本界面或 Java 改动；包名、版本、服务工作线程、旧包实覆盖和最终签名前验另由 RC 线闭合。锁定 F04h `f0e951f6adb0e6cd27072371c0523f7dac9c332d` 的地形和 B10 门槛，补了 B11 的位图所有权及同代卸载保护。构建选择发生在 Vite 编译期、并且默认关闭；没有使用 DEV、测试 URL、运行时覆盖地区、测试快照或另一套存档。

## 来源及启动

在独立工作树按 [F04g 输入准备](V01_F_LOCAL.md) 操作到 `node tests/v01-f-stage-private.mjs` 为止，不准备启动器，也不运行开发服务器。保留 Node 24.24、锁文件依赖、运行时公有文件哈希以及已有 E10-B 审核目录。使用两份已核实的**原始声明文件**（只读）：
- `WS_B_PROOF`：V01-B `127248549f710fa26256dda568e2b1487cee5792` 的 `checks/v01b/provenance.json`。原件 SHA-256 与许可出处、门锚修整后四模型及生成器关系见该清单。
- `WS_G_PROOF`：V01-G `07185240bcb40e43e0852809dc3e2ac7e8bc2ccc` 的 `checks/v01g/private-budget.json`。同原件小田批次，不是全部农具。
- 来源声明均为 WindStars 原创程序化 CC0-1.0 / Internal。冻结的来源/许可/私有清单散列见 [验收合同](../checks/v01-f/lots/private-set.json)，只在两份锁定来源、目标文件、GLB 内版权和未准入状态一致时进入**本地非签名测试**。38 件 767,702 B，32 GLB（含 B 的 4 件）、5 PNG、1 JSON；14 个菜地对象，不带井、柜、闸、水磨、全库或素材源包。保留 approved=false、releaseAllowed=false 和 HOLD，不在公共仓库存输入或产物。

```sh
set -eu
node tests/v01-f-private-closure.mjs
node_modules/.bin/tsc --noEmit
node tools/creekwind-build.mjs --unsigned-private-test pass1
node tools/creekwind-build.mjs --unsigned-private-test pass2
cmp .studio-build/f/production/pass{1,2}/inventory.json
diff -rq .studio-build/f/production/pass1/web .studio-build/f/production/pass2/web
node tests/v01-f-production.mjs pass1 edge run1
node tests/v01-f-production.mjs pass1 rooms run1
node tests/v01-f-production.mjs pass1 broken run1
```

每个 run ID 必须全新。测试机预设 CHROMIUM、其运行库和 Playwright；通过内存拦截离线映射 `https://appassets.androidplatform.net/index.html`，**不用任何查询、片段、测试钩子或手调坐标运行**。仅在新建的空白浏览器存储中事先放入 v2 合成起点，物理启动后通过真实触控和 DOM/存档读数验收。错误或缺资源时中断，不准替换成在线资源。网页目录外的清单、地图原始数据、测试工作目录与图片严禁包装。Web 校验 SHA 定义为按 name 排序、字段顺序 name/bytes/sha256 的 inventory 数组经 JSON.stringify 后取 UTF-8 SHA-256，非 APK 哈希。

## 已有回执

- 生产编译 (Vite 6.4.6、实际 WebGL2 + SwiftShader)。同一配方两轮 71/71 件字节一致，19,784,056 B，清单 `1c01fa25581b085ee9084a058897e833a0dff2983677912c9c7759b506e044df`。旧区 928ce575… + 新区 47f1c86b…，合并散列 8c3a97a3…；协议未变。详见 [unsigned-web.json](../checks/v01-f/private/unsigned-web.json)。首轮 SSR 残留 NODE_ENV=development 被拒，现显式隔离生产模式；生产资产不含 DEV 定位器。未启用的 F 线普通产物 20/20、沿用旧正式区数据的 F 线 Forge 产物 32/32 与改前一致。前者曾多出一个恒假表达式，已改为编译期二选一。**这两个对比不等价于原签名 B24**：F 在此前已有增量渲染等变化，故仅用 B24 同地区数据并不保证与旧包字节相同；正式 B24 本身未修改。
- [seam.json](../checks/v01-f/private/seam.json)：原生时间，非调试入口，38 份私有资源全取齐。相同合成旧存档、同一 WebGL 会话、正常触屏摇杆 x=239.999 →251.100→244.925，两次越过 x=248，旧站点→新区网络→旧站点，图鉴和偏好保留；无传送、无换页。**回到旧区，并非回到起点同一坐标。**
- [rooms.json](../checks/v01-f/private/rooms.json)：两次全新上下文从室内冷启，写回误差分别约 0.175 / 0.122 mm，游戏提示“开门”，触控交互后成为“关门”，摇杆退回室外，进度未丢。无家具，不推及带柜问题。
- 另以 DEV 探针复测实际碰撞与逐帧相机：[b11.json](../checks/v01-f/private/b11.json)。常规 15,072 步、门槛压力 14,964 步，另各两户 132 步冷档，4 次门槛切换 ≤0.164 m，192 个逐帧样本。未放宽原有失败门禁；这是同源 DEV 复核，不代替生产或 Android。G9 [b11-decode.json](../checks/v01-f/private/b11-decode.json) 的 4 组×3 镜头实像素、27 个贴图采样器、释放、缺件、热缓存篡改反例通过。
- B10 直进倒退以外的任意角度相机、门槛缝任意保存、带柜异常、完整村庄、远端旧路走通、W11 动态水文及灌溉均未放行。经实测进水槽高于可用水面，保持干槽。Android 实机、APK 覆盖安装、签名 NOT RUN，正式准入 HOLD。回退该代码以 F04h 为准，不写回旧包或用户存档。
- [missing.json](../checks/v01-f/private/missing.json)：分别对两户、小田各截断一个 GLB 请求；均触发正常启动失败，旧位点和整份合成档不变。这是预期反例，不代表已测试部分资源可用时的降级游玩。
- 待跑完地图、田桥及性能边界检查：`node tests/v01-f-production.mjs pass1 map run1`、`node tests/v01-f-production.mjs pass1 field run1`、`node tests/v01-f-production.mjs pass1 profile run1` 。本断点不以自动报告通过这些专项。
- 首次生产地图触控为 **HOLD**，见 [map-initial-hold.json](../checks/v01-f/private/map-initial-hold.json)。同处小地图与全图两栋真实房足迹及三个空地均命中预期，拖图后放大按钮状态也改变，但两遍相同操作的画布 SHA 不一致。须追查手势、变换与像素差异；不得仅凭按钮状态放行。

## F05b · 生产触控、地图读回与软件渲染基线

本批不改变 49de70a 的运行时、地形或资产，不重新打包。沿用前述 pass1 输出。WebView 根地址、844×390 触控视口、SwiftShader、未修改的渲染循环和 v2 合成档均不变。自动测试程序在源码里，不进入可游玩内容。

- [田桥](../checks/v01-f/private/field.json) 由已验收位置冷开两个独立上下文，不把两次开局说成单次连续步行。真实交互键开启围栏，HUD 从“开启”变“关闭”，触屏摇杆从 x=307.387 到 311.741，过畦后写回。桥侧 z≈85→桥面 z=72.736（y=18.038）→对岸 z=60.023→原岸 z=85.855，存档抽查均在同一地区 L0，未测任意桥栏保存或跳桥。受控全程步行、碰撞仍看 [F05a 两次联合复跑](../checks/v01-f/private/b11.json)。
- [帧样本](../checks/v01-f/private/profile.json) 为真实 HUD 与相邻原生 RAF 间隔，共四处各 24 个间隔。质量档位 0、日时 10:30、分辨率自适应关闭，使用公共 HUD 内的实际绘制与三角面计数；HUD 为周期刷新，并非每帧单独上报。其中旧区 x≈240 朝原北侧视野 614 次绘制 / 906,193 面，新区西岔 462–465 次 / 峰值 639,110 面，菜畦 66 次 / 峰值 246,894 面，桥 45 次 / 峰值 240,864 面。末样本 JS 堆约 117.6–119.4 MiB，不包括 GPU、WASM、WebView 进程总内存。云端软件渲染并发负担极高，四点 RAF 中位数约 958 / 408 / 575 / 575 ms，**不能作为手机预计帧率或通过手机预算**。

### 地图误报定位，保留原负例

复查 [首轮 HOLD](../checks/v01-f/private/map-initial-hold.json) 及[带可信事件和原图 SHA 的重放](../checks/v01-f/private/map-trace.json)。两次按下、滑动、抬手的坐标完全一致，玩家位置及两户基础色一致。差异精确定位为 1,040,400 像素中的 (263,701) 一个像素：RGBA 230,222,161,255 与 211,218,148,255。回算地表约 (202.696,189.119) 位于旧区 jade-east 第 13 号边（从零计），距描边外缘内侧仅 0.248 像素。未改旧路。

额外八组同构操作：拖拽和点击之间直接执行 getImageData 的 3 组均为 2d5e626f…，不读取的 3 组以及仅等两次 RAF 的 2 组均为 c670bba8…。[单笔画对照](../checks/v01-f/private/atlas-control.json) 也证明固定变换的旧路单独重绘时，直接反复读取可出现不同覆盖率，分离画布读回则稳定。该渲染器试验不是整图或 Android 验收，也不声称查明浏览器内部实现。

保留原 map 断言和失败回执。observe 入口只在测试进程用等尺寸独立画布做原始 RGBA 读回，不切换游戏渲染模式，不覆盖事件，不缩放、四舍五入、遮罩或忽略任何像素。仍逐字节核对 **整张 1020×1020 画布** SHA-256、控件状态、取消操作和原地读档。quick 增加对真实输入时间戳、三个拖动终点和连续快速操作的单独要求。paired 只收原签 B24 解包后 33 个 assets，清单不符拒测；对照与新版本在同一浏览器的两个全新上下文、同一旧区合成档、同一朝向和质量配置测试。

```sh
node tests/v01-f-production.mjs pass1 field run1
node tests/v01-f-production.mjs pass1 profile run1
# 复现干扰型读取，不预设每个硬件后端都能复现；若出现同一故障再运行单笔画定位
node tests/v01-f-production.mjs pass1 map direct
node tests/v01-f-atlas-readback.mjs pass1 direct calibrated
# 分离读回 + 实测短触控，不替代直接读回历史
node tests/v01-f-production.mjs pass1 observe run1
node tests/v01-f-production.mjs pass1 quick run1
WS_B24_ASSETS=/path/to/extracted/assets node tests/v01-f-production.mjs pass1 paired run1
```
- 生产分离画布首跑：[map-detached.json](../checks/v01-f/private/map-detached.json) 的两次 RGBA SHA 均为 c670bba8…，请求的两张原始 PNG 也完全一致，触控取消和位置保留通过。它来自整合 observe 命令前的等价测试片段，并非伪称已跑最终脚本；实测输入间隔 2051.8 ms，不能充作快触验证。上面的 8 组合成对照是原版实际应用里追加的诊断手势，见[完整像素散列和可信输入](../checks/v01-f/private/map-observer-split.json)。quick 与 paired 另计，不因提前提供入口而宣称通过。

## F05c · 快触与同机旧区配对结果

运行树锁定 `49de70ae96217fb7c356bb05e28964af78568383`，测试入口锁定 `1ce9f62249587b4e2c3118aa60f15470d2640a5f`（tests/v01-f-production.mjs SHA-256 `b7fdf303fd41c07e5d0802667f508f2092b4714aa9d0e425e19dc50eea66bab7`）。未改变之前的直接读回负例、运行代码、资源或 Web 清单。

- [quick.json](../checks/v01-f/private/quick.json)：一次连续手势与一次延迟手势，拖动结束至点击缩放按下分别约 **0.1 / 6,694.7 ms**（浏览器事件时间戳，非触控硬件延迟）。三次拖动的移动轨迹、终点相同，两个缩放点击均为可信 touch；全 1,040,400 像素的 RGBA SHA-256 均为 `c670bba8f083f2793e6508f0df368f67042bace11c9e005a4b84bc745f109edf`，另存 PNG 也逐字节一致。小地图、全域两宅均命中，三处空地均未误画；切旧图再全域、取消触摸不改变缩放、关图后与开图前同区且位差约 4.58 mm。直接读回的原故障单列，不推广为全机型通过。
- [paired.json](../checks/v01-f/private/paired.json)：校验 B24 原签名包解包的 33 文件，不调用旧包进行安装；仅离线供应该实际资产集合。与 F05a 同一 Chromium 158，分别全新上下文，旧区草原同一 L0 合成档、同朝向、10:30、同低档 844×390 / 725×335、同 SwiftShader。实际写回位置相差 0.1764 mm。各测 24 个原生 RAF 间隔；HUD 保留去重读数，下面列的是末次 static 读数，不是逐帧平均值。

| 对照项 | 原 B24 | 私有 F05a |
|---|---:|---:|
| 静态绘制 / 三角面 | 595 / 860,978 | 614 / 906,193 |
| 刚体 / 碰撞 | 25 / 785 | 25 / 912 |
| 请求的不同文件 / 其字节和 | 24 / 18,739,735 | 63 / 19,765,360 |
| 采样结束 JS 堆（字节） | 122,261,121 | 126,532,026 |
| RAF 中位 / p95（毫秒） | 1,483.25 / 3,666.6 | 1,499.85 / 2,399.9 |
| 单次入口就绪（毫秒） | 68,629 | 56,280 |

结论：旧区镜头额外 19 次绘制、45,215 面、127 个碰撞体；38 个候选文件在启动期已全部加载。这是完整构建对照，不能把全部增量只归于建筑。两侧请求数不等同于包内文件数、网络带宽或 APK 体积；JS 堆差约 4.07 MiB，不含独立 GPU/WASM 预算。并发云机和软渲染下耗时仅作记录，不能据此判断设备快慢。分区加载实验必须另行证明近远切换、缺件和室内旧档恢复，不能直接替换此冻结点。此范围以外仍沿用前述 HOLD 和 NOT RUN。
