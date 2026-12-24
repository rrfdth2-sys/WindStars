# 风与群星 · 全图探索 R23

[Android 独立体验包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/bd2973e02778ed3cb94ee3a698457a3bf5b6e7ec/WindStars-Explore-R23.apk)　[Web 资源包](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/bd2973e02778ed3cb94ee3a698457a3bf5b6e7ec/WindStars-Explore-R23.zip)　[SHA-256](https://raw.githubusercontent.com/rrfdth2-sys/WindStars/bd2973e02778ed3cb94ee3a698457a3bf5b6e7ec/SHA256SUMS.txt)　[GitHub 回下载校验](logs/downloads.txt)

Android 8 及以上，系统 WebView 需要支持 WebGL 2。应用名「风与群星 · 全图探索 R23」，版本 0.4.0-R23（24）。使用临时测试签名和独立包名 `art.windstars.explore.r23`。可与旧版演武场、正式版共存。旧应用和存档均保留。测试包不会自动导入旧进度。Web 版解压后用 HTTP 静态服务器打开。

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

「无限翼力」默认关。打开后只补充翼力，体力、滑翔消耗和高度限制不变。「剑技」和「风霜」在地面停稳后可以互切。键鼠用 WASD、R、空格、Shift、Z、E、Q、F、M，分别对应移动、翼键、上升或收翼、冲刺或俯冲、攻击、两个技能、交互、地图。

## 画面与验证

![原游戏渲染器下的飞行、俯冲、拉起与入水](world-flight.jpg)

[旧翼与新翼同姿态比较](flight-detail.jpg) · [原操作对照](flight-comparison.jpg) · [翼面与翼骨](wing-shape.jpg) · [五层无传送往返](world-circuit.jpg) · [野外实战、攀爬和水域](world-trials.jpg)

- [完整触屏路线](logs/field-touch.txt)使用 Chromium 模拟 844 × 390 触屏。进入全部 16 个地点。起飞到镜月湖的路线没有中途换点。最高到约 42 米，俯冲时纵向速度约 −16.1 米/秒。收翼入湖至约 −2.89 米，再回到约 −0.63 米。另测干地着陆。
- 真实敌人的生命值从 55 降至 23，直刺击倒。金属守卫被上挑和追斩后从 95 降至 61 再降至 7，之后反击使角色生命值从 100 降至 64。两处攀爬净升高约 2.58 米和 3.11 米。
- [同场五层往返](logs/field-circuit.txt)使用键盘输入和正常翼力，34,332 个 60 Hz 物理步，无飞行、切点、读档。另见 [S2-X 11 条回归](logs/s2x.txt)、[内容协议和入口](logs/protocol.txt)、[飞行物理](logs/flight-route.txt)、[翼面间距](logs/clearance.txt)、[模拟手柄及键盘](logs/court-devices.txt)。
- 全图含本分支可复现的 B24 两个区块和 12 个核准依赖。[构建记录](logs/world-build.txt)　[安装包记录](logs/package.txt)。没有合入 B25、M02/M03、私有试验地块或其他分支。保留原 WorldCore、角色、物理、存档 v2 与内容协议，独立存档前缀 `windstars.c03-explore.` 和内容库后缀 `.c03-explore`。
- Linux Chromium SwiftShader，真实游戏和触屏事件模拟。单张关键帧测试仅省略中间的 GPU 提交。模拟时间不能作为设备帧率。未测 Android 真机、实体手柄、长时间发热。平地滑翔重落地样本中仍测到约 4 毫米的靴面下沉。

## 复现

使用本分支锁文件、仓库的核准资源、Node 24 和 Chromium。所有命令在仓库根目录执行。

```sh
npm ci
npm run build:c03-world
node tests/c03-apk-entry.mjs
WS_NAV_TIMEOUT=300000 node tests/c03-field-network.mjs
WS_NAV_TIMEOUT=300000 OUT=v03-shots/field node tests/c03-field.mjs
node checks/c03-liyue-r23/gallery.mjs circuit v03-shots v03-shots/circuit.jpg
node checks/c03-liyue-r23/gallery.mjs flight v03-shots/field v03-shots/flight.jpg
node checks/c03-liyue-r23/gallery.mjs field v03-shots/field v03-shots/trials.jpg
```

全图 Web 目录为 `.studio-build/c03-r23/web`。Vite 开发时先构建，再设置 `VITE_C03_WORLD=1`。只跑状态检查可用 `FAST=1`，该选项关闭 GPU 绘制，不用于视觉验收。APK 可使用 Android 35 SDK、ECJ 3.39.0 与脚本 `checks/c03-liyue-r23/package.sh` 本地重建。脚本从原 Android 宿主和全图目录生成独立输出，使用新临时凭证，不读取正式密钥。重建的签名不同，请用独立测试环境。
