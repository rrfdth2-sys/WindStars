# C03 · 主角模型对照

[连续录像帧与飞行下落攻击](take/README.md) · [本地对照页](../c03-review.html)

[操作与基线](../../docs/C03_TOUCH.md) · [旧模型采样](before/samples.json) · [新模型采样](after/samples.json) · [测试日志](logs)

P1 Web 0.4.0 构建 f9387967ece381bc。两列运行相同 P0 操控及技能，只切换主角模型。所有截图来自游戏内 Three.js 渲染器。测试按 60 Hz 推进动画、碰撞和特效，镜头跟随角色，握柄镜头跟随 hand1。只在取样帧提交画面。

|检查项|P0 · f6f8d96|P1|
|---|---|---|
|游玩距离|![游玩距离](before/play.jpg)|![游玩距离](after/play.jpg)|
|正面|![正面](before/front.jpg)|![正面](after/front.jpg)|
|侧面|![侧面](before/side.jpg)|![侧面](after/side.jpg)|
|背面|![背面](before/back.jpg)|![背面](after/back.jpg)|
|面部|![面部](before/face.jpg)|![面部](after/face.jpg)|
|握剑|![握剑](before/grip.jpg)|![握剑](after/grip.jpg)|
|跑步|![跑步](before/run.jpg)|![跑步](after/run.jpg)|
|跳跃|![跳跃](before/air.jpg)|![跳跃](after/air.jpg)|
|一段|![一段](before/cut1.jpg)|![一段](after/cut1.jpg)|
|二段|![二段](before/cut2.jpg)|![二段](after/cut2.jpg)|
|三段|![三段](before/cut3.jpg)|![三段](after/cut3.jpg)|
|四段|![四段](before/cut4.jpg)|![四段](after/cut4.jpg)|
|蓄力|![蓄力](before/charge.jpg)|![蓄力](after/charge.jpg)|
|释放|![释放](before/heavy.jpg)|![释放](after/heavy.jpg)|
|下落|![下落](before/plunge.jpg)|![下落](after/plunge.jpg)|
|落击|![落击](before/impact.jpg)|![落击](after/impact.jpg)|

## 模型与性能记录

本次只改 tools/rig.mjs 内原创主角 Liora。保留骨骼层级、关节坐标、剑挂点、所有片段及同一材质通道，未引入外部素材。重新布置下颌和面颊截面，调整虹膜渐变、高光、眉睫和肤色。手套按剑柄轴弯曲四指并单独建拇指。收窄袖口、调整腰肩比例和裙摆余量，裙摆饰边跟随骨盆和下摆混合蒙皮。用共享顶点色表现布料褶纹与发梢，细饰和内层降采样。

|指标|P0|P1|
|---|---:|---:|
|顶点|41,470|30,768|
|单层三角面|77,644|56,788|
|GLB 字节|791,088|638,852|
|GLB 材质数|1|1|
|运行时主体与描边材质|2|2|
|骨骼 / 片段|26 / 28|26 / 28|
|游玩镜位整帧三角面|1,619,264|1,577,552|
|该帧绘制调用|936|936|
|软件渲染同步读回中位数，毫秒|2,241.4|2,203.6|

性能采样采用 Linux Headless Chromium 156、SwiftShader、816×464 手机视口，实际画布 701×399。每列取同镜位 6 帧，计时包含 GPU 同步读回，云端软件渲染波动大。这里只能确认几何量和绘制次数，不能据此推算手机帧率。真机功耗、帧耗和触控延迟待验。

C03 接地帧每步脚部平均水平漂移为走 1.73 mm、跑 1.76 mm、冲刺 2.24 mm，与 P0 相同。模型无独立手指关节，空手仍为微握。下摆为双骨混合，极端动作与斜墙角仍有穿插风险。出生点散石可能遮住鞋尖。落击瞬间地面高亮，需真机复核亮度。

复测用 npm run build、npm run audit:models、npm run test:c03、npm run test:c06。运行以下命令获取 16 张截图及采样文件。对照列使用 f6f8d96 的生成模型与相同脚本。

```sh
MODEL=1 OUT=v03-shots/model node tests/c03-review.mjs
```
