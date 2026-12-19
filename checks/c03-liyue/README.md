# 灵角 · 璃月 · 第一版对照

此版为继续精修前的比较基准，尚未通过美术验收。上版 e9622d8，Web 0.4.0 测试构建 f466c2bce03a2d21。下载后用浏览器打开 [index.html](index.html) 切换视角。

|同机位|旧模型|第一版|
|---|---|---|
|全身|![旧](prev/wide.jpg)|![一版](final/wide.jpg)|
|近景|![旧](prev/face.jpg)|![一版](final/face.jpg)|
|蓄力|![旧](prev/sword.jpg)|![一版](final/sword.jpg)|

原画来源为项目所有者在对话中提供的璃月设定。按图重建几何、配色及原创眼睛图集，没有引入第三方角色或动作。按单手剑版保留 C03 的四段攻击。原根节点、保存格式、碰撞体、30 个关节槽位和 28 段动画继续使用。右手增加三个共享指节，握柄与指节使用同一根轴。保留五段尾部扫掠，改为短弧形尾身和三瓣尾鳍。原画写明的 158 cm 属于角色设定，场景单位与玩法身高沿用原有标尺。

- 运行 npm run build 与 npm run audit:models。单层 46,544 顶点、84,692 三角面，原来 56,788 三角面。单个材质与一份描边，33 关节。眼睛 SVG 和栅格贴图同库存放。node tools/liyue/export.mjs 输出通用模型与独立剑身，包含基础片段。程序化 IK、碰撞、技能与实时着色仍需游戏运行时。
- node tests/c03-liyue.mjs 生成 11 张正交对照图。旧版照片在 e9622d8 配合相同脚本和 BASELINE=1 拍摄。MODEL=1 node tests/c03-review.mjs 记录真实场景。仅摄影机和输入时间由测试接管。[游戏记录](game/samples.json) 包含 701×399 画布六帧强制读回耗时。Linux Chromium 156、SwiftShader 软件渲染与模拟触屏，不可推断 Android 帧率。
- [C03](logs/c03final.txt) 运动、游泳、飞行及平台回归通过，[C06](logs/c06final.txt) 36 条通过。[存档](logs/saves.txt)、[内容协议](logs/protocol.txt)通过。ONLY=front,charge,drop node tests/c06-capture.mjs 录制 [160 帧](logs/take.txt)，15 fps，固定背景逐帧重绘主角与特效，无音轨。
- [尾部](logs/tailfinal.txt) 逐时刻取样 2138 顶点，背墙留空 8.3 cm，侧墙 5.3 cm，步行横摆 23.8 cm，停步约 1.7 cm。限测试场有碰撞体的墙和地面。
- 完整 S2-X 为前批结果。未接入正式 APK，未改 B25、地图、铁路和存档。下一版先校对头脸、角、发束、下肢间距及服饰纹样，暂停动作调整。
