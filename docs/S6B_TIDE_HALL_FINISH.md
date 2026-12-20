# S6-B 局部补景 · 沉星阶道 → 潮汐祭场

本分支是 B14 之后的隔离候选，不是安装包或已发布地图。固定 B14 来源：
`84d54b33bf254e543d3410ee3f645fe0f0e5928e`，源码树
`734c1d094d3650fbeba8588a1764be034c7bf3a6`；从已签 B14 读取的应用 Web 资产树
SHA-256 `34ee77a6c8494b0451d1c8016bf938acf70c24c8f81bbf2c1852f74344795e42`。
本分支不签、不生成 APK，不合并，不修改现有导航。

## 问题和修补

用户在 L−2（约 −26 m）沉星阶道向潮汐祭场看见双环、蓝柱和延伸至远端的
旧波纹岩壁。宽泛说「低画质看不见」不成立：同机位 B14 的右近处已有旧 A 批层理，
但正常视线正前方发蓝的旧壁和 top/wall 接缝未着色。浏览器真实 Three.js 射线在
1024×512 画面 (498,146) 命中 x=−76 远岩，不是 x≈−85 的近柱。

仅由 Forge 合立方案的 `caveStudy.tidalFinish` 选择该材质。沿相邻原旧岩面
加入粉砂/碎层、壁脚的层理和原有古砌石交接，保留双环、蓝柱、金光、地坪、岸口
及原导向节点。仍由当前 `network/rock` 同一 Mesh/材质着色和原 Rapier
三角面碰撞；不生成第二个岩壳、重复水/渲染或可放置内容代码。唯一新运行数据为
可选的单标量顶点属性（33,620×4＝134,480 字节），无额外纹理，无新网格顶点
或 draw call。关闭选项时不分配属性，不加载任何新增数据。正式 `districts.json`
仍未修改。边界只接收旧 L−2 闭合旱区两组 ID，排除出口、立井和已登记水体。
贴岩仅改变照明下的视觉，不是假称加了物理岩形。

## 复现

在该分支根目录已有正常 Node/Three.js/Vite 依赖和原发行资源的私有环境运行；
如需用前后对拍工具，只提供已验 B14 的本地 Web 资产目录（不传签名包/密码/存档）。
浏览器用 `CHROMIUM=/path/to/chromium`；视频需要 ffmpeg 的 libx264。

```bash
mkdir -p .studio-build/tide-baseline
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-underground-review-recipe.json .studio-build/tide-baseline/project.json
node tools/forge.mjs generate .studio-build/tide-baseline/project.json .studio-build/tide-baseline
node tests/s6b-tide-stage.mjs .studio-build/tide-baseline/project.json .studio-build/tide-private-review
node tests/s6b-tide-finish.mjs .studio-build/tide-baseline/districts.json .studio-build/tide-private-review/districts.json .studio-build/tide-private-review/geometry.json
node tests/s6b-tide-camera.mjs /local/exact-b14-web .studio-build/tide-private-review/web .studio-build/tide-private-review/pairs
FAST=1 WS_WET_STUDY=.studio-build/tide-private-review/districts.json node tests/s4-dive.mjs
node tests/s6b-tide-film.mjs .studio-build/tide-private-review/districts.json .studio-build/tide-private-review/walk-low.mp4
```

`tide-stage` 只创建新的私有 Web 评审目录，当页面读资源时才使用锁定的
原灯托三件 SHA 对象，不能写入 Android 或正式地图。删除候选中的单个新的
`tidalFinish` 字段后，Forge 生成的整个 B14 数据与原数据逐对象相等。
照片来自实际游戏和固定合成旧档，使用原 AppAssets WebView 来源形式在
Chromium 模拟，非手机镜像、非 AI 概念、不是个人真档。低画质手机视口
1024×512，时间 10:30，周边光源沿用原值；joint 的位姿是
`[-105.95,-25.988,-198.85], yaw=1.69`。短录像只由真实游戏键盘控制走到厅内再回返，
无传送、飞行、游泳或剪辑。没有 Android 真机帧率/兼容结论；没有发包。
测试日志、资源摘要和媒体指纹见 `checks/s6b/tide-continuity`。
