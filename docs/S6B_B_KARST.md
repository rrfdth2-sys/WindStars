# S6-B / B：悬瀑望台与蕨林斜井天然岩层

前置 A 已验证，远端 `dca6f54db4a0a4b8f9f82e5da0e0b63164b592c2`。B 只启用时显示，
仍可原样进入普通游戏。没有装入未通过资产审核的新模型，原矿灯和 S4 水帘不动。
不把水帘、露天口、矿梯等动态部位当成可随意替换的岩壳。没有额外 APK。

真实镜头发现原蕨林开放口远处有蓝色挡板错觉；实测四条最近射线均命中旧
S4 全域 y=0 假湖面，现场实际为干地。用原 S4 地形床和采样排除真实水，
仅当摄像机处于选中天然岩层的封闭干斜井、向原干出口看时丢弃这六米宽的假湖片元。
原地面、绿树、门梁和真实外部水面未改变。三组取景角色与镜头坐标、视野和
尺寸逐项相同；单独复拍出口的朝向四元数分量差 ≤3.1×10⁻⁷。已核看真实出口照片。

- **悬瀑望台**：120 格，保持原有水帘/湿区出口和干停靠带。原 8 m 断面范围
  里形成自然拱肩和斜层，溶蚀悬挂石直接长在顶面而非漂浮装饰。
- **蕨林斜井**：102 格，只在已关闭天顶的原井身内形成自然层泥面、剖面和
  悬挂岩。旧露天段、地表出入口和贯通坡面精确保持。
- 本批新增 37 个高位真三角网格石垂，最近尖端距原局部步行坡面 3.15 m，
  实际最低改造顶面净空 3.48 m。旧下部坡地仍是原 `network/rock` 渲染和
  Rapier 主碰撞体，没有并列碰撞引擎。天然轮廓是 A 原工坊数据生成器的新预设，
  不给具体走道硬编码新运行时。三角面 17,122 → 19,510，未加碰撞体。

冻结旧 `0aff2836e5a3293329609218bc71b474806e9000cf22f613a01f215428f00122`，
9,226 个旧判断（7,999 可原样恢复、1,227 旧负例仍拒绝），0 m 新位移。
1,620 条同原射线：95 数值差、下部最大 0.477 µm；23 实际触点改动均位于
旧、新共同的高带，不扰动原脚点。4,226 水域/露地探针（16 湿）一致，地图
和交通注册/候停身份摘要相同，模式关闭的原岩壳字节一致。

真实连续路线：悬瀑望台→巡矿环线→蕨林斜井→出地→原路回到望台，
L-2→L-1→L0→L-1→L-2，4,959 个实际物理步；不游泳、不飞行。
同一 B 试样另连续走游 S4 旧湖/密殿/悬瀑和东地下水路到蓝萤庭后返程，
14,711 个物理步、3,745 游泳步，防水帘与原浮游路径都在，原存档槽未触及。
原矿梯站点和扫掠区未编辑，不将档位台阶加高。下一批 C 不得缩窄这条已证实的
湿路；继续工作按实际测到的水位与合法游泳体积留出保护，不缩减旧采样。

## 重放

```sh
mkdir -p .studio-build/production/B
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-B-recipe.json .studio-build/production/B/project.json
node tools/forge.mjs generate .studio-build/production/B/project.json .studio-build/production/B/compiled
node tests/s6b-region-gate.mjs /path/to/A-dca6f54 /path/to/A-original-districts.json studio/examples/s6b-B-survey.json --baseline .studio-build/production/B/gate
node tests/s6b-region-gate.mjs /path/to/A-dca6f54 /path/to/A-original-districts.json studio/examples/s6b-B-survey.json .studio-build/production/B/compiled/districts.json .studio-build/production/B/gate
FAST=1 node tools/forge.mjs trial .studio-build/production/B/project.json studio/examples/s6b-B-tour.json .studio-build/production/B/compiled
WS_WET_STUDY=.studio-build/production/B/compiled/districts.json node tests/s4-dive.mjs
WS_CAMERA_PLAN=studio/examples/s6b-B-views.json WS_CAPTURE_FIXED_T=1 WS_CAPTURE_WATER=1 node tests/s6-cameras.mjs .studio-build/production/B/project.json karst-after
```

B 规范数据 SHA-256 `7c3b46ed9c40a86bf8a67e611ca0475f108800af851b3a82f97440bd208c6144`。
2 段参数壳、4 保护区，不手改任何中心线。CLI 生成墙时 1.085 s，CPU 1.305 s
（同带栖灯谷，完整编译记录与试走另计）。共享桌面，无 Android 真机性能推断。
同源 640×360 SwiftShader、实际望台内 11 次取中位：335 → 335 draw calls，帧
三角面 781,651 → 786,427；绘制墙时 10.9 → 15.1 ms，30 步 21.6 → 34.0 ms。
相对测试有更多上部面且云端并发有噪声，不给出手机性能外推。往返真实走路验收
131.323 s（并发软件渲染），隔离页原槽保护和重载 0.0000 m。最终光学修复版
真实湿路线 60.642 s；工坊原共用模型有效、撤销/重做通过。
补充的九例实际旧格式开页/重载（含原潜水位、真实露天过门）通过，进度、原槽、
层与身份一致，真实向量差最多 3.823 µm（25 µm 门禁，见 B-old-load.txt）。
