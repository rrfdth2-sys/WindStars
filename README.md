**安卓体验请下载 WindStars-Court-R22.apk**。独立应用「云上演武场 R22」，包名 `art.windstars.court.r22`，临时测试签名，可与 R21 和正式版共存。最低 Android 8，需要支持 WebGL 2 的系统 WebView。

### 试试凌云壁
1. 点右上角「攀爬」进入五米墙前。推住摇杆朝墙跑，靠墙后会伸手抓住墙，继续前推可爬上平台。也可以先起跳再抓墙。
2. 斜推可侧移，另一指可拖动镜头。按住「速攀」加快，松开摇杆会下落，按「蹬」可跳离。上沿会先扣住、撑起身体，再把靴子踩上平台。
3. 再点「攀爬」重试，点「归位」回场心。键盘用 C 进入，W 前推，Shift 加速，空格蹬墙，T 返回。

场心保留突进、直刺、上挑、三次追斩和落击。Web 包需要解压后通过本地静态 HTTP 服务打开。

### 版本与范围
源代码 [acdf36e](https://github.com/rrfdth2-sys/WindStars/commit/acdf36e6b03c18a57d1b5ec84eea5ae15431499b)，离线资源 `8f7b9a47ab4b1d26`。[侧面对照](https://github.com/rrfdth2-sys/WindStars/blob/acdf36e6b03c18a57d1b5ec84eea5ae15431499b/checks/c03-liyue-r22/comparison.jpg)上排 R21，下排 R22。测试墙 120 组碰撞、16 组角色动作采样通过。安装包签名和 23 个文件已核对。尚未在 Android 真机验证安装、性能和手感。

**WindStars-Wall-R22.mp4** 保留演武场的原画面和触屏界面。844 × 390，156 个连续 WebGL 画面，按 60 Hz 模拟每两步取一帧，原速 5.2 秒，无音轨。录屏帧率与物理步长不能当作实机帧率。
