# S6-B / F：悬瀑望台附崖水帘（可选试走）

该处旧鲜蓝方片是 `src/cartography/galleries.ts` 的装饰，不是琉璃暗河或天瀑水体。
以前是 3.8 × 6 m 平面加三处泛光。新试走不叠上另一张板，而是移除该平面和旧泛光，
复用 S4 天瀑的连续水缎、同一喷雾着色器、局部冲击着色器和按距离细节切换。
新窄瀑宽 1.70 m、高落差 5.62 m，从旧东高岩壁靠岩下落至旧干台边缘。
贴壁水丝、小型水花与局部雾是视觉表现，并没有宣称它与暗河物理连通。

局部水帘不是 S4 WaterPlan 的水体，没有新蓄水面、碰撞、流力/浮力、生态、传送点或音源。
仍只有 `star-fall` 原天空瀑布出现在正式水体瀑布列表；原东河的水面、实际石帘碰撞、
真实深潜路线和干坡不改。位置由已验过的 B 天然望台试样配置单独选启，正常开局没有挂载。

## 真运行验收

| 图形档 | 当前小水帘三角形 | 雾点 | 局部绘制次数 |
|---|---:|---:|---:|
| 低 | 56 | 0 | 1 |
| 中 | 482 | 12 | 3 |
| 高 | 482 | 24 | 3 |
| 不在邻近干洞视觉范围 | 0 | 0 | 0 |

原天空正常配置的高近/远水缎仍为 7,452/600 三角形，粒子几何容量 768，参数和注册
未变。新设计比完整复制一套天瀑轻，不等于比旧蓝平面更快；软件 WebGL 读数受同时
编译和共享执行环境影响，只保留作复现记录，不用来宣称手机帧率或延迟。真实架构仍
一次 `cascades.update`，场景高档渲染比移除的装饰高一条 draw call。

固定旧相机、角色位置、FOV、画质和时刻，`checks/s6b/F-cameras.json`，相同 Game +
WebGL 截屏：旧 `7ae12c1e…`，新 `c99f30b6…`（完整 SHA见 `F-waterfall.txt`）。
两个实例间抽样水深/流速/冲击、旧水体列表、天瀑水头、801 碰撞体数一致；原望台
合法位置还原，隔离旧槽未动。正常干路真实往返跨 L-2/L-1/L0，4959 步、零游泳
零飞行；原 S4 湖面/天瀑与东湿两条连续路线均过，后者 14711 步、3745 游泳步。
编译摘要：`b984c12aeb3ed471f359cb8fa057e281c6d901f3bc43c20abf4bf5b20dc31c743`。

```sh
mkdir -p .studio-build/gallery
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-gallery-seep-recipe.json .studio-build/gallery/project.json
node tools/forge.mjs generate .studio-build/gallery/project.json .studio-build/gallery/compiled
node tests/s6b-gallery-seep.mjs .studio-build/gallery/compiled/districts.json
FAST=1 node tools/forge.mjs trial .studio-build/gallery/project.json studio/examples/s6b-gallery-seep-tour.json .studio-build/gallery/compiled
FAST=1 WS_WET_STUDY=.studio-build/gallery/compiled/districts.json node tests/s4-dive.mjs
```

五批合成工程的静态和实玩检查另外记录。此项不产 APK，不进正常版本、不移动原玩家。
