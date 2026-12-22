# 云上演武场 R20 · 踏风突进与贯星直刺

[下载 APK、动作视频和 Web 包](https://github.com/rrfdth2-sys/WindStars/releases/tag/c03-court-r20) · [校验值](SHA256SUMS.txt)

代码 144b57e，资源 89dc4cf3d030afa1，独立测试包 art.windstars.court.r20。GitHub 附件上传接口返回 401，文件保存在独立分支 artifacts/c03-court-r20 的 5cb2fb3。已从公开链接回下载 APK、Web 包与视频，逐字节比对和 SHA-256 校验均通过。

## 如何体验

在演武场地面点 Q 突进，再点 Q 直刺，随后 E 上挑、空中 Q 追斩。右前方的远靶可试长距离起手。普攻、蓄力、上挑也会辅助瞄准。转镜头不会让角色转身，朝空处推摇杆可自由出招。空中原有追斩和下劈不变。仅在演武场启用，没有覆盖正式应用或改存档。

![上为 R19，下为 R20，金色菱标表示锁定](revisions.jpg)
![触屏锁定、突进、直刺、上挑](chain.jpg)
![实际游戏角色侧面，动作测试场连续帧](drive.jpg)

## 恢复与验证

- src/animation/swordAssist.ts 以角色前方 7 米、左右各 52 度筛选活目标，明确方向输入时收至左右各 26 度。保留当前目标的小幅优先级。按键时复查遮挡，命中另做射线与窄幅判定。
- src/animation/beats.ts 设定突进与直刺最大行程 5.45 / 1.85 米，目标前保留 1.32 / 1.06 米。首段开始后 0.94 秒内可接第二段，前一击到达接续点才执行。src/game.ts 把脉冲速度交给原 Rapier 控制器，墙前、失去支撑时停止推进。近身接上挑缩短前冲，给追斩留出空间。
- [16 项突进检查及 100 项剑术回归](logs/combat.txt)覆盖 40 组距离与角度、墙、边缘、换靶、连点等。[动作测试场](logs/film-final.txt)检查命中两帧的双手握距、腕角、剑尖方向。
- Debian Chromium 156，SwiftShader，844×390 触屏模拟。[触屏四击和三段蓄力](logs/touch.txt)、[转镜头与五连](logs/orbit.txt)通过。第一次落地波打到右靶，右靶移至场心偏移 (5.2, -4.48) 后按原断言复测为五次。
- [构建](logs/build.txt)、[独立入口](logs/entry.txt)、[安装包资源和签名](logs/packaging.txt)、[离线入口](logs/apk-boot.txt)。使用 APK 内文件模拟 WebView 同源地址，首帧、普攻、归位和突进均通过。未测 Android 真机安装、系统 WebView 性能和手柄。本轮未重跑全地图及交通回归。

~~~sh
node tests/c03-drive.mjs && node tests/c06.mjs
CHAIN=1 node tests/c03-orbit.mjs
node tests/c03-court-charge.mjs
DRIVE=1 ZOOM=.84 node tests/c03-draw-charge.mjs
node tests/c03-apk-entry.mjs
VITE_C03_COURT=1 npm run build
# 设置 ANDROID_HOME (API 35, Build Tools 35.0.0) 和 ECJ_JAR (3.39.0) 后可重建独立体验包。
# 每次使用新的临时测试签名，重复构建不可覆盖同包名的其他签名。
bash checks/c03-liyue-r20/package.sh
node tests/c03-apk-boot.mjs /path/to/WindStars-Court-R20.apk v03-shots/boot
~~~
