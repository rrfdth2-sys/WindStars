# 风与群星 · 全图探索 R23.5

[安装 Android 独立体验版](./WindStars-Explore-R23.5.apk?raw=true) · [Web 离线资源](./WindStars-Explore-R23.5.zip?raw=true) · [文件校验](./SHA256SUMS.txt) · [游戏源码](https://github.com/rrfdth2-sys/WindStars/tree/7a4137b4dce9d1a05d017fcffa60cf17657d4437)

Android 8 及以上，需要支持 WebGL 2 的系统 WebView。版本 0.4.0-R23.5（24），包名 `art.windstars.explore.r23p5`，临时测试签名。直接安装即可。与旧演武场、全图探索 R23、R23.1、R23.2、R23.3、R23.4 和正式版共存，不要求删除任何应用，进度单独保存。Web 压缩包供本地静态服务器运行，请以 HTTP 或 HTTPS 打开。

从风语草原进入原有五层世界，按任务和地图自由行走。右上角「试验」提供 16 个快捷起点，默认翼力与普通探索相同。R23.5 调整银月门、折光大矿厅、听云索道和浮光观星岛的起飞视角。贴近洞顶时，镜头先降低跟随点再做遮挡检查。

[风之翼改前改后](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/flight-detail.jpg) · [四处起飞对照](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/framing-r23p5.jpg) · [矿厅贴顶对照](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/mine-r23p5.jpg) · [空岛坠剑](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/altitude-r23p5.jpg) · [操作说明与复测记录](https://github.com/rrfdth2-sys/WindStars/blob/feature/c03-touch-skill-polish/checks/c03-liyue-r23/README.md)

R23.4 预留了「草原灵体」的第二处试验起点。当木桶滚到原处时，游戏会检查旁边 1.25 米的备用点。两处都受阻则保留当前位置。已在五层 16 个地点复查起飞、滑翔、收翼和落地。

[木桶与连击](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/barrel-r23p4.jpg) · [R23.4 逐点读数](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/logs/liftoff-r23p4.txt) · [1.66 公里绕飞轨迹](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/tour.png) · [沿途实景](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/tour-r23p3.jpg)

本版保留 R23.3 的动力俯冲入水修复。在风语草原点翼键起飞，向正前方的镜月湖飞。过湖岸后按住「俯冲」，入水自动收翼，继续按住可深潜，松开保持深度。按住「升」浮到水面，等翼键冷却结束后可再起飞。试验版不会自动导入旧进度。

## 全图实录

- [R23.5 · 1.66 公里触屏绕飞，6 倍速](./WindStars-Explore-R23.5-tour.mp4?raw=true)。从风语草原起飞，越过山峰与空岛，经过栖灯谷后回到草原。默认翼力耗尽后四次重新振翼。107.23 秒游戏时间，每秒采集 4 帧，按 24 帧每秒播放。[原始读数和复查](https://github.com/rrfdth2-sys/WindStars/blob/feature/c03-touch-skill-polish/checks/c03-liyue-r23/README.md)。
- [R23.3 · 俯冲入湖与水面起飞](./WindStars-Explore-R23.3-flight.mp4?raw=true)。从草原直接飞到镜月湖，入水自动收翼，潜泳、悬停再上浮起飞。
- [R23.2 · 展翼、侧倾、拉起和滑翔](./WindStars-Explore-R23.2-flight.mp4?raw=true)。先手动收翼再落水，显示巡航和转向姿态。
- [早期 R23 录像](./WindStars-Meadow-Lake-R23.mp4?raw=true)开启了无限翼力。

R23.3 和 R23.2 两条采用默认翼力。R23.3、R23.2 和早期 R23 三段各包含 323 张连续游戏帧，按 30 Hz 模拟时间播放，保留操作界面，无剪接或插帧。录制环境为 Chromium 模拟触屏，不能据此推断手机帧率。

## 先试试这几条路线

- 出生在风语草原。按右侧翼形键起飞，推摇杆平飞，按住「升」爬高。飞行时按住「俯冲」下降，再按翼键滑翔。滑翔中按「收翼」自由落下。键盘为 R、空格、Shift。标准手柄用 LT、A、RB。
- 右上角「试验」或 T 可选 16 处起点。默认按正常翼力飞行，想连飞可在里面打开「无限翼力」。原有高度上限、碰撞、体力与滑翔消耗仍生效。普通翼力耗尽时自动滑翔，待翼键冷却结束、翼力高于 15% 后，可在空中再按一次翼键。
- 「草原灵体」用突进接直刺，「风岸守卫」用上挑接追斩。靠近正前方敌人时出现锁定标志。长按普攻蓄力，松开释放。飞行或滑翔中点普攻可坠剑。陡壁、积水、移动车厢上不会强制插剑。
- 「山麓岩台」或「草坡石台」向前推住摇杆抓墙翻越，点「蹬」离墙。「琉璃暗河」前推至石幕，按住潜水从下方穿过，松开潜水并继续前进，过后按「升」。
- 「古镇索道」可乘车到山腰，换升降台，过悬桥去观澜天台，乘云舟抵达浮光观星岛。乘坐时先下车再切换试验点。
- 「剑技」与「风霜」可在地面停稳后互切。原有地图、任务和交通继续使用。当前 C03 仅包含已核对的 B24 五层世界和核准依赖，不含其他分支的地图候选或私有地块。

[动力俯冲实测](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/powered-r23p3.jpg) · [水下收翼对比](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/entry-r23p3.jpg) · [入湖前后对照](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/shoreline.jpg) · [四处落点对照](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/arrivals.jpg) · [空岛坠剑与矿厅](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/altitude-r23p3.jpg) · [五层通行](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/world-circuit.jpg) · [野外飞行](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/flight-r23p3.jpg) · [新版与旧版风之翼](https://github.com/rrfdth2-sys/WindStars/blob/7a4137b4dce9d1a05d017fcffa60cf17657d4437/checks/c03-liyue-r23/flight-detail.jpg)

画面来自实际游戏，测试环境为 Linux Chromium 软件 WebGL 和模拟触屏。已核对 APK 文件、签名和内置资源。未在 Android 真机上测量启动速度、帧率和发热。
