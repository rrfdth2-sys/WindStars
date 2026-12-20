# C03 · 璃月 R5 眼神和表情

从 2026e40 接续，Web 0.4.0 构建 dfdfc086f44f5d4e。眼部图集复用项目原创 SVG，新增一行独立虹膜与高光。面部 UV 在白色留边中编码设计坐标，用于眉毛、嘴形和脸颊着色。角色仍为 91,398 顶点，167,862 三角面，62 关节和 28 个基础动画，无新增绘制通道。单独打开 GLB 保留中性表情，动态效果依赖项目着色器。

| 自然 | 浅笑 | 好奇 |
|---|---|---|
|![自然](model/neutral.jpg)|![浅笑](model/smile.jpg)|![好奇](model/curious.jpg)|
|![专注](model/focus.jpg)|![开心](model/delight.jpg)|![单眼](model/wink.jpg)|
|专注|开心|单眼眨眼|

查看页可拖动视线或用方向键调整，Home 回正。[向左](model/look-left.jpg) · [向右](model/look-right.jpg)。游戏中的 Character.update 读取已有转向、速度、垂直速度和动作。站定后先扫视、后抬眉，随后放松微笑。战斗收眉，跳跃看向升降方向。切换 MotionSample 清除状态。开心大笑和单眼眨眼仅在查看页手选。

| 游戏正面 | 侧看 | 自然闭眼 |
|---|---|---|
|![初始](game/portrait.jpg)|![扫视](game/glance.jpg)|![闭眼](game/blink.jpg)|
|![微笑](game/smile.jpg)|![蓄力](game/focus.jpg)|![侧面](game/side.jpg)|

[游戏采样](game/samples.json) · [游戏验证](logs/game.txt) · [编译](logs/build.txt) · [审计](logs/audit.txt) · [轮廓](logs/face.txt) · [查看页](logs/viewer.txt) · [运动与表情 26 个用例](logs/math.txt) · [23 帧闭眼检测](logs/frames.txt) · [像素统计](logs/blink.json)。Linux Chromium SwiftShader，触屏模拟，未测 Android 真机或全图，未签发 APK。着色器口型没有改变侧面下颌轮廓。复现命令沿用 [R4](../c03-liyue-r4/README.md)，另可用 EXPRESSIONS=1 node tests/c03-liyue.mjs 采样待机过程。
