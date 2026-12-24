# 风与群星 · 全图探索 R23.2

[Android 独立体验包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/82d2f8ecc41e0341bb4f84115890a5419738a052/WindStars-Explore-R23.2.apk)　[Web 资源包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/82d2f8ecc41e0341bb4f84115890a5419738a052/WindStars-Explore-R23.2.zip)　[SHA-256](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/82d2f8ecc41e0341bb4f84115890a5419738a052/SHA256SUMS.txt)　[GitHub 回下载校验](logs/downloads-r23p2.txt)

Android 8 及以上，系统 WebView 需要支持 WebGL 2。应用名「风与群星 · 全图探索 R23.2」，版本 0.4.0-R23.2（24）。使用临时测试签名和独立包名 `art.windstars.explore.r23p2`。可与旧版演武场、全图 R23、R23.1、正式版共存。旧应用和存档均保留。测试包不会自动导入旧进度。Web 版解压后用 HTTP 静态服务器打开。

[R23 记录 · 风语草原至镜月湖](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/93c37829aefd86fd3b842870deba24ff245c72c1/WindStars-Meadow-Lake-R23.mp4) · [空岛坠剑与低顶转向](altitude-r23p2.jpg) · [旧翼和新翼对照](flight-detail.jpg)

## 在全图上试

出生点是风语草原。可以直接走、游、飞，按地图和任务提示探索。没有演武场边界、自动回场或练习靶。右上角「试验」或 T 只提供快捷起点和选项。菜单打开时游戏暂停。从交通工具下车站稳后才能切换地点。

| 想试的内容 | 起点 | 操作 |
| --- | --- | --- |
| 风之翼 | 风语草原 | 点翼键起飞，推摇杆前进，按住「升」爬高，按住「俯冲」下降。再点翼键滑翔，点「收翼」落下。 |
| 锁定、突进 | 草原灵体 | 靠近正前方灵体会出现标记。点「突进」后再点「直刺」。长按普攻蓄力，松开出招。 |
| 空中连段 | 风岸守卫 | 上挑命中接追斩、反挑、回旋和下劈。敌人会反击或被击倒。 |
| 攀爬、入水 | 山麓岩台、草坡石台、镜月湖畔 | 朝前推杆抓墙，继续推可翻上去，点「蹬」可离墙。在湖畔朝前跑入水。 |
| 地下 | 银月门、折光大矿厅、琉璃暗河、星泉密殿 | 在暗河面朝石幕游，按「潜水」穿过低处水道，再按「升」上浮。 |
| 地表和交通 | 栖灯谷、古镇索道、听云索道 | 走入缆车后点交互，乘车上山。换升降台上空岛。 |
| 高空 | 流芳花园、观澜天台、浮光观星岛 | 走悬桥，坐云舟。高空飞行或滑翔时轻点普攻可旋身坠剑。陡坡、载具和水面不会强制插剑。 |

「无限翼力」默认关。打开后只补充翼力，体力、滑翔消耗和高度限制不变。手动选定一个可用的地点后可立即重新起飞。普通飞行仍有原冷却。「剑技」和「风霜」在地面停稳后可以互切。键鼠用 WASD、R、空格、Shift、Z、E、Q、F、M，分别对应移动、翼键、上升或收翼、冲刺或俯冲、攻击、两个技能、交互、地图。标准手柄用 LT 切换飞行与滑翔，A 上升或收翼，RB 俯冲。


## 风之翼与身体动作

- [同动作比较](flight-detail.jpg)从上到下为悬停、前飞、俯冲、滑翔。两翼保留原挂点，每侧由翼根、翼肘、翼腕和翼尖分段变形。主羽采用冰白渐变，青色覆羽与金色翼梁呼应璃月的角饰。沿用原 GLB 和一套材质，[原 65 个关节和 28 个动画均保留](logs/wing-skin.txt)。新增 6 个翼关节，三角面由 169,202 增至 173,138。
- 既有 C02 运动与碰撞先解算位置、速度、转动、地面距离。角色依据这些数据前倾、屈膝、后掠双臂、转头与摆尾，剑鞘随气流转向。低顶收翼，转弯时压低内侧翼。平飞和俯冲的翼展样本分别约 4.60 和 2.29 米。[四档动画采样](logs/flight-route.txt)下复查 826 个固定物理步，沿用原控制轨迹。
- 正常动力飞行的目标平速为 17 米/秒，向上 11 米/秒，俯冲 17 米/秒，实际速度受惯性和风影响。每秒消耗 5.4% 翼力，退出后每秒恢复 4.8%。翼力用尽或高度超过 145 米时结束动力飞行，空中进入滑翔。4 秒后可再次按翼键，需要翼力高于 15%。

## R23.2 全图复查

- [四个起点的前后画面](arrivals.jpg)。栖灯谷现在面向村道，花园面向悬桥，天台面向码头，观星岛避开地标和屋檐。原地形、标记、存档锚点保持原样。[16 处落点、键盘和模拟手柄](logs/arrivals.txt)完成起飞、爬升、巡航、俯冲、滑翔与落地。
- [高空坠剑与矿厅低顶](altitude-r23p2.jpg)。正常翼力下从浮光观星岛向西越过山脊，再滑翔坠剑。落差约 124.18 米，剑尖先触地，14 个物理步后双脚落下。提前出招落在陡坡时不固定剑尖。折光矿厅向上飞到低顶，两个样本中角尖和翼面距顶最小值分别为 10.8、16.4 厘米。
- [入湖和划水对照](shoreline.jpg)。镜头根据水线与眼睛位置过渡，保留手动俯仰。呼吸侧略高出水面，剑鞘后掠。[235 个样本](logs/waterline.txt)中没有出现眼睛深入水下超过 5 厘米、镜头仍在水面上方超过 5 厘米的情况。稳定划水时角色距镜头约 4.40 米。
- [构建和兼容检查](logs/build-r23p2.txt)和[包内一致性](logs/package-r23p2.txt)。独立 APK 和 Web 包均保留 35 个文件，含 12 个核准的地图依赖。未覆盖正式应用或合并其他分支。

## 先前版本实测

![原游戏渲染器下的飞行、俯冲、拉起与入水](world-flight.jpg)

[旧翼与新翼同姿态比较](flight-detail.jpg) · [原操作对照](flight-comparison.jpg) · [翼面与翼骨](wing-shape.jpg) · [五层无传送往返](world-circuit.jpg) · [野外实战、攀爬和水域](world-trials.jpg)

- [R23.1 APK 离线画面](packaged-world.jpg)及[两次加载记录](logs/offline-r23p1.txt)。五层均能进入，重启后恢复流芳花园，旧存档槽保持原值。栖灯谷初始镜头太近，空岛起点的地标会遮到角色，走开或转动镜头可继续探索。
- [连续飞行](logs/field-film.txt)录自 R23，开启无限翼力。逐个绘制 323 张 844 × 390 横屏游戏帧，仅在画面上方增加说明。按 30 Hz 模拟时间[编码](logs/encode.txt)，[回下载](logs/downloads-film.txt)后校验 SHA-256。水面在角色与镜头先后入水、出水时短暂遮挡。
- [R23.1 高空和地下读数](logs/field-altitude.txt)使用正常翼力。观星岛西飞越过山脊，进入滑翔，再发动坠剑。实际落差 124.16 米，剑尖先接触地形，14 个物理步后双脚落地。在折光大矿厅往上飞，贴顶时角尖和翼面分别剩下 12.5 和 17.8 厘米的空间。
- [小屏、缆车和山脊](logs/panel-ridge.txt)在 4 种手机横屏尺寸确认按钮可用。缆车行进时试验点禁用，到站下车可继续行走。在越过山脊之前提前坠剑，下降 85.89 米落在陡坡，未强制固定剑尖。
- [完整触屏路线](logs/field-touch.txt)使用 Chromium 模拟 844 × 390 触屏。进入全部 16 个地点。起飞到镜月湖的路线没有中途换点。最高到约 42 米，俯冲时纵向速度约 −16.1 米/秒。收翼入湖至约 −2.89 米，再回到约 −0.63 米。另测干地着陆。
- 真实敌人的生命值从 55 降至 23，直刺击倒。金属守卫被上挑和追斩后从 95 降至 61 再降至 7，之后反击使角色生命值从 100 降至 64。两处攀爬净升高约 2.58 米和 3.11 米。
- [同场五层往返](logs/field-circuit.txt)使用键盘输入和正常翼力，34,332 个 60 Hz 物理步，无飞行、切点、读档。另见 [S2-X 11 条回归](logs/s2x.txt)、[内容协议和入口](logs/protocol.txt)、[飞行物理](logs/flight-route.txt)、[翼面间距](logs/clearance.txt)、[模拟手柄及键盘](logs/court-devices.txt)。
- 全图含本分支可复现的 B24 两个区块和 12 个核准依赖。[R23.1 包名、签名与资源](logs/r23p1-package.txt)　[R23 离线重新加载](logs/offline-r23.txt)　[R23 构建记录](logs/world-build.txt)　[R23 安装包记录](logs/package.txt)。没有合入 B25、M02/M03、私有试验地块或其他分支。保留原 WorldCore、角色、物理、存档 v2 与内容协议，独立存档前缀 `windstars.c03-explore.` 和内容库后缀 `.c03-explore`。
- Linux Chromium SwiftShader，真实游戏和触屏事件模拟。单张关键帧测试仅省略中间的 GPU 提交。模拟时间不能作为设备帧率。未测 Android 真机、实体手柄、长时间发热。[R23.1 的 27 组测试](logs/r23p1-build.txt)复查了平地重落地的约 4 毫米下沉，修正后着陆动作期间靴面最低点高于地面 0.6 毫米，之后冲刺时最低点为 −0.1 毫米。

## 复现

使用本分支锁文件、仓库的核准资源、Node 24 和 Chromium。所有命令在仓库根目录执行。

```sh
npm ci
npm run build:c03-world
node tests/c03-apk-entry.mjs
WS_NAV_TIMEOUT=300000 SPOTS=1 DEVICES=1 ALTITUDE=1 OUT=v03-shots/altitude node tests/c03-field.mjs
WS_NAV_TIMEOUT=300000 ALTITUDE=1 RIDGE=1 FAST=1 node tests/c03-field.mjs
WS_NAV_TIMEOUT=300000 PANEL=1 FAST=1 node tests/c03-field.mjs
node checks/c03-liyue-r23/gallery.mjs altitude v03-shots/altitude v03-shots/altitude.jpg R23.2
WS_NAV_TIMEOUT=300000 node tests/c03-field-network.mjs
WS_NAV_TIMEOUT=300000 NORMAL_WING=1 OUT=v03-shots/field node tests/c03-field.mjs
node checks/c03-liyue-r23/gallery.mjs circuit v03-shots v03-shots/circuit.jpg R23.2
node checks/c03-liyue-r23/gallery.mjs flight v03-shots/field v03-shots/flight.jpg R23.2
node checks/c03-liyue-r23/gallery.mjs field v03-shots/field v03-shots/trials.jpg R23.2
```

全图 Web 目录为 `.studio-build/c03-r23/web`。Vite 开发时先构建，再设置 `VITE_C03_WORLD=1`。只跑状态检查可用 `FAST=1`，该选项关闭 GPU 绘制，不用于视觉验收。APK 可使用 Android 35 SDK、ECJ 3.39.0 与脚本 `checks/c03-liyue-r23/package.sh` 本地重建。脚本从原 Android 宿主和全图目录生成独立输出，使用新临时凭证，不读取正式密钥。重建的签名不同，请用独立测试环境。

## 录像与离线包复测

```sh
WS_NAV_TIMEOUT=300000 WATERLINE=1 OUT=v03-shots/lake node tests/c03-field.mjs
WS_NAV_TIMEOUT=300000 NORMAL_WING=1 FILM=1 OUT=v03-shots/flight-film node tests/c03-field.mjs
bash checks/c03-liyue-r23/encode.sh v03-shots/flight-film v03-shots/field.mp4 R23.2
node tests/c03-apk-boot.mjs /path/to/WindStars-Explore-R23.2.apk v03-shots/field-offline
```

离线检查由 Chromium 提取指定 APK 内的页面和数据，模拟 Android 宿主的版本响应和本地 HTTPS 来源。禁止从外部补资源，发现页面错误或请求了缺失文件即失败。此检查不能覆盖手机 WebView 驱动与安装权限。
