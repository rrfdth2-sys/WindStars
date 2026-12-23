# 云上演武场 R21 · 突进接七连

[独立 APK、WebGL 触屏录像与 Web 包](https://github.com/rrfdth2-sys/WindStars/releases/tag/c03-court-r21) · [校验值](SHA256SUMS.txt)

基于 6514f04。3d0aee5 调整空中追踪，f10840a 调整触屏反馈、接地与手柄。独立包 art.windstars.court.r21，资源 c186d1e9978db0e6。

场心靶前尝试突进 → 直刺 → 上挑 → 三次追斩 → 自动落击。金环表示直刺窗口，勾号表示预输入。转镜头可保持锁定，主动改变方向可以脱离。高度不足时提前下劈。键盘 Q Q E Q Q Q，标准手柄 RT RT LB RT RT RT。

![上排 R20 下排 R21，持续向右偏推摇杆 21 度，突进、追击与收尾](revisions.jpg)

## 回归记录

- [原触屏](logs/before.txt)与[新触屏](logs/touch-final.txt)采用同一组按键时刻、同样的场心站位。另测持续偏推加拖动镜头、键盘、模拟手柄、连击消退与重置、一招命中双靶只加一次连击。
- [追踪与平台](logs/link-final.txt)包含 17 组节奏、11 个方向、9 个起始距离、墙与失锁、144 组训练盘行进。另见 [R20 对照](logs/old-chain.txt) 和 [旧训练盘](logs/deck-before.txt)。
- [原场景](logs/court.txt)、[五层探索及交通](logs/s2x.txt)、[构建](logs/build.txt)、[包名及签名](logs/package.txt)、[APK 离线首帧及触屏录制](logs/movie.txt)。Debian Chromium 156，SwiftShader，844×390，60 Hz 定步。视频每两个物理步录一帧，原速后半速回放。Android 真机和实体手柄未验。
- 恢复入口为 src/animation/swordAssist.ts、src/game.ts、src/practice/court.ts。原控制器、存档、正式应用及内容包不变。

~~~sh
node tests/c03-lock-chain.mjs && node tests/c03-court-floor.mjs
node tests/c03-court-link.mjs
ORBIT=1 node tests/c03-court-link.mjs
FILM=1 ORBIT=1 OUT=v03-shots/movie node tests/c03-court-link.mjs
npm run test:s2x
VITE_C03_COURT=1 npm run build
# 设置 ANDROID_HOME（API 35、Build Tools 35.0.0）和 ECJ_JAR 后运行以下脚本。使用独立临时测试签名。
bash checks/c03-liyue-r21/package.sh
node tests/c03-apk-boot.mjs /path/to/WindStars-Court-R21.apk v03-shots/boot
~~~
