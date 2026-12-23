# WindStars · 云上演武场 R22.1

安卓请下载 **WindStars-Court-R22.1.apk**。独立测试包 `art.windstars.court.r22p1` 使用临时测试签名，可与 R21、R22 和正式版共存。安装后请打开「云上演武场 R22.1」。最低 Android 8，需要支持 WebGL 2 的系统 WebView。旧的 R22 文件仅供对照。

## 试试凌云壁

1. 轻点右上角「攀爬」，朝墙推住摇杆。可以直接跑近抓墙，也可以起跳后再抓墙。持续前推，角色会交替抓握、蹬腿，在边沿撑起身体翻上五米平台。
2. 斜推沿墙移动，另一指拖动镜头观察侧面。按住「速攀」加快，松杆下落，点「蹬」跳离。
3. 再点「攀爬」重试，点「归位」返回场心。场心可练习近距锁定、突进、直刺、上挑、三次追斩与落击。

键盘用 C 进入，W 前推，Shift 加速，空格蹬墙，T 归位。标准手柄进入后左摇杆移动，右摇杆转镜头，RB 加速，A 蹬离。Web 包请解压后通过本地静态 HTTP 服务打开。

## 下载内容与验证范围

- **WindStars-Wall-Jump-R22.1.mp4** 是补丁版的另一段独立操作。助跑起跳抓墙，转镜头斜向攀爬，再按蹬墙键，落地缓冲后恢复站立。原速 4.8 秒，未剪切，844 × 390，Web 触屏模拟，无音轨。
- **WindStars-Climb-R22.mp4** 先看双指操作，再对比两版角色的同输入侧视动作，最后半速看扣沿和抬腿。14.53 秒，960 × 504。
- **WindStars-Wall-R22.mp4** 只保留演武场界面和原速操作。5.2 秒，844 × 390。这两段均用实际角色在 WebGL 下录制，按模拟时间播放，无音轨。登顶和新旧对比录自 R22。
- R22.1 沿用这组动作，在同一碰撞体上复核高墙抓点，修复体力耗尽后持续推杆反复吸墙的问题。20 米和 24 米为物理回归场景，演武场中的凌云壁为 5 米。
- [代码](https://github.com/rrfdth2-sys/WindStars/commit/9136ff6fdd429ef7e0ef77cc7e73d1c96046f798) · [120 组墙面与额外长墙测试](https://github.com/rrfdth2-sys/WindStars/blob/9136ff6fdd429ef7e0ef77cc7e73d1c96046f798/checks/c03-liyue-r22/logs/matrix-patch.txt) · [截图与操作](https://github.com/rrfdth2-sys/WindStars/tree/feature/c03-touch-skill-polish/checks/c03-liyue-r22)。资源版本 `0eb8bc95c33816fc`。APK 签名和离线资源一致性已检查。Web 触屏和手柄使用模拟输入。未在 Android 真机验证安装、手感、发热和帧率。
