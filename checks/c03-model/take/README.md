# P1 · 连续动作实录

以 a17a367 的游戏角色和渲染器采集，共 272 帧，按 15 帧/秒编码 18.13 秒无声录像。固定镜位下缓存场景背景，角色、剑、特效逐帧实时计算。背景遮挡和环境动态请以[完整场景截图](../README.md)为准。脚本自动点击与按键，按固定步长模拟，帧率由采集指定。[逐帧位置和状态](../logs/frames.txt) · [序列断言](../logs/video.txt)

|视角|一段|二段|三段|四段|
|---|---|---|---|---|
|正|![](0006.jpg)|![](0013.jpg)|![](0020.jpg)|![](0030.jpg)|
|侧|![](0063.jpg)|![](0070.jpg)|![](0077.jpg)|![](0084.jpg)|
|背|![](0119.jpg)|![](0126.jpg)|![](0133.jpg)|![](0140.jpg)|

|蓄力|释放|下落|落地|
|---|---|---|---|
|![](0181.jpg)|![](0193.jpg)|![](0237.jpg)|![](0239.jpg)|

## 复现

```sh
mkdir -p v03-shots
SHOTS=v03-shots/take node tests/c06-capture.mjs > v03-shots/frames.txt
node tests/c03-take.mjs v03-shots/frames.txt
ffmpeg -framerate 15 -i v03-shots/take/%04d.jpg -vf 'pad=ceil(iw/2)*2:ceil(ih/2)*2' -vcodec libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart C03-motion.mp4
```

网页浏览器触屏另外测了飞行、滑翔和离地高度不足等情况。查看[飞行](../flight/powered-before.png)、[剑尖朝下](../flight/powered-sword-first.png)、[落地](../flight/powered-landing-recovery.png)与[碰撞和存档结果](../flight/observations.json)。这些记录不代表 Android 硬件测试。
