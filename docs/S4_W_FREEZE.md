# S4-W 冻结记录｜V0.4.0 集成前，非集成版

只在 `feature/s4-water-ecosystem`。构建、录像和验收锚点均为
`aedd7b35e544c9b9290aff6f557e0743502d573f`，源码树
`1ba2c0620a25ce9221e59e3874c6c4fdc244cf65`。其上只提交验收材料与测试工具。
基座是 S2-X Build 10 `68db6691db6324bb4cae04149b0cb4a4a49157a2`，原有版本号 0.3.5。
没有合并任何分支、签发 Android 包或改名为 0.4.0。没有把水域塞进旧内容包。
本轮冻结时撤出未验收的 W08 草稿，不作为交付。

## 去哪里看

- 天空岛：浮泉 → 层云溪 → 星雨悬瀑 → 镜月湖。落差 36.15 米，简化自由落体总时长 2.715 秒。
  落水速度 -26.63 m/s 是落水束参数，冲击中心向下流速限在 -0.72 m/s，不能把前者直接施加给角色。
- 由出生地沿东侧下到 (16,53) 浅滩，北行下潜至 7–9 米，穿过 (20,38) 沉钟星仪与 (20.5,32) 镜潮洞口，
  跟随蓝灯略向东游，经 (24.8,16) 离开拱洞，在 (25,12) 上浮。向东侧绕回浅滩，不需飞行或传送。
- 另一条路线：西矿道经沉星阶道到琉璃暗河，由 (-77,-175) 的回光密道进蓝萤庭，在 (-68,-183) 返回。
  两处是独立入口的环线，不声称它们是同一条水下隧道。坐标均为 X、Z，北为 −Z，Shift 潜水、空格上升。
- `src/cartography/water/network.json` 是编译期地图数据，另有 `world.json` 的 echo-run、echo-pool 两个网格通道。
  旧世界、原丘陵、光影、地下网格、存档键与内容权限保留。新地标前缀为 windstars.base.water.，未新增地图层。
  `readWater` 为字段/预算校验，`waters.sample({x,y,z},seconds)` 通过同一实际床面读取列深、流速与冲击。
  采样高度低于床面或超出有效水面返回空；空中飞落段用 dropAt，不将中途空气当游泳体积。
  鱼、灯翼鳐、水草和遗迹是本项目程序几何。已审石块 qtn:nature:Rock_Medium_1 与 Rock_Medium_3 复用现有 GLB。
  河流是参数化局部向量场，绕流与岩壁分束是近似，不是 Navier–Stokes 或完整流体求解。

## 复测状态

浏览器测试指定 CHROMIUM 为具备 WebGL2 的 Chromium 路径。此轮使用 Linux 无头 Chromium / ANGLE SwiftShader 软件渲染。
以下日志都在 `checks/s4/`。前置模块在各提交验收，最终复测项另列；没有将前置模块结果冒充冻结版全量重跑。

| 状态 | 实际结果 |
| --- | --- |
| PASS · W01/W03 | `node tests/s4-field.mjs`，冻结时 10 水体、4,980 个有效采样，层隔离、坡度、弯道、桥墩、入湖、落点与格式拒绝（field.txt）。 |
| PASS · W02 | 模块验收 `tests/s4-falls.mjs`：近远三角形、喷雾预算、实际射线岩体、遮挡和水下低通参数（falls.txt）。未进行有声听感验收。 |
| PASS · W04 | 模块验收 `tests/s4-motion.mjs`：定点顺逆流与漂移、冲击逃离、入水/潜水/上浮、箱体、保存后页面重载（motion.txt）。新洞室另用完整实游及每个检查点 restore，不替代再启动测试。 |
| PASS · W05 | 模块验收 `tests/s4-optics.mjs`、`tests/spring.mjs`：镜头过水、地下分离、流图、原浅溪及桥，见 optics.txt、spring.txt。 |
| PASS · W06 | 冻结 `tests/s4-ecology.mjs`：13 处各 11 秒、167 尾、746 株，避障、限域、休眠；生态输出为控制范围内对象数而非每帧绘制数（ecology.txt）。 |
| PASS · W07 | 冻结 `tests/s4-dive.mjs`，连续无飞行/定位/重载双环 14,666 步（游泳 3,688），7 个地标，洞顶阻挡与返回（dive.txt）。`FAST=1 node tests/grand-tour.mjs` 原交通和五层路线 33,854 步，984 游泳步（grand.txt）。 |
| NOT RUN · W08 | 开发冻结。无水域工坊面板、AI 生产导出、跨分支合成或编辑器验收。本版本的 JSON 是编译期工程合同，不是新的在线包协议。 |
| PASS / NOT RUN · W09 | `tests/s4-bench.mjs` 三档各两位置记录帧读回、JS 堆、画布尺寸、调用数和粒子预算（bench.txt）。Android 真机、手机 GPU 显存、长时间热稳定 NOT RUN。 |
| PASS · W10 部分 | `npm run build`、test:protocol、test:storage、`S2X=1 npm run test:offline` 已通过：壳 fbc12d8541e49f8c；aurora-garden 0.3.4 在离线环境安装、重启保持并移除（release.txt）。未穷举每种历史包。 |

### 帧读回样本，非设备性能结论

桌面模拟触控，640×360 视口；低档实际缓冲 550×309，中/高 640×360。共享 CPU，后台同时录制。
每位置每档切换后预热 1 帧、测 3 帧，含 6 个仿真子步及 WebGL readPixels 同步，表中为耗时中位数，
不可换算成用户设备帧率。JS 堆不含全部纹理、WASM 或进程内存。喷雾与颗粒为设置的绘制上限，并非实际可见数。

| 档位/位置 | ms | 全帧调用数 | JS 堆 MiB | 喷雾/水下颗粒 |
|---|---:|---:|---:|---:|
| 低/落点 | 531.5 | 296–298 | 24.7 | 112 / 0 |
| 低/岩廊 | 562.8 | 332–333 | 25.7 | 112 / 52 |
| 中/落点 | 1962.8 | 1141–1142 | 29.0 | 256 / 0 |
| 中/岩廊 | 1274.8 | 507 | 31.2 | 256 / 100 |
| 高/落点 | 2470.4 | 1290–1292 | 26.9 | 512 / 0 |
| 高/岩廊 | 1426.8 | 619–620 | 26.5 | 512 / 175 |

## 图像与视频

`tests/s4-views.mjs` 采用真实游戏摄影功能和 WebGL 缓冲。Build 10 的 6 张原图与冻结水域同名图，
实测构图坐标、旋转四元数、1280×720 像素和画质一致；角色因受流而略有位移。
其余 8 张是新区域机位，无伪造的原版对照。原位对照优先 01-overlook、02-source 和 03-impact。
相机记录及 SHA-256 见 before、final 的 json 与 sha256。录像采用定步采样、镜位切换，详情见 film.txt，
不替代无传送双环测试。`tests/s4-vector.mjs` 读游戏实际向量场生成流图，是调试图而非截图。
例：设置 OUT 指向单独的空目录，再执行以下命令。录制使用 960×540、中档、无音轨、每帧 6 个固定步。
```sh
node tests/s4-views.mjs
node tests/s4-vector.mjs
node tests/s4-film.mjs
ffmpeg -framerate 10 -i "$OUT/%04d.jpg" -c:v libx264 -pix_fmt yuv420p -crf 17 -preset fast -movflags +faststart WindStars-S4-W.mp4
```

## 恢复与集成风险（仅供下一阶段，不在此分支合并）

1. GitHub C03 `c5ae8c4387846a25777d0b416d03359a37524a73` 后续已出现（初查尚无），其与 Build 10
   共同祖先是 `e01f5f6309ef376314ed328f184b46309d3365dd`。冻结录像仍为原角色动作，不能当成 C03 成果。
   两分支交集为 src 下的 audio.ts、game.ts、main.ts、physics.ts、sky.ts、sound/types.ts。
   C03 保有骨骼、姿态、motion.observe、相位、短悬停与 stepSwim；沿用同一 Water { surfaceY, current?: Vec3 }。
   只将本分支 pool(p,this.time) 的水列交给单一 Traversal.step → Rapier.move → commit；
   不再用旧 legacyWater 回退，避免干地误判。C03 的 private wake 数值与本分支 wake.tick 对象重名，
   必须保留一套波纹和一套过水雾，C03 动作相位可触发同一波纹与音效。检查上升键深度判断、R、
   实际相机与脚部跨水时机、角色遮挡、新旧存档以及双环路线。不要覆盖物体浮力和原缆车互锁。
2. 工坊 V2 verified `47fb6c212a198903a6267b9082f39dba74634e3d` 与水域交集：
   src/land.ts、main.ts、map.ts、sky.ts、world/strata.ts、world/world.ts。坐标以米为单位，
   Field.bounds=[minX,minZ,maxX,maxZ] 含端点，heights 行优先，null 继承，water 用独立结构化数据。
   集成前确定局部地形覆盖与 sculptBed 的先后；渲染、Rapier、生态和水域采样必须读取同一个最终高度。
   不把工程数据送入内容包执行，也不能把工坊编进 Android。E09 `63cf17e03bc7e593bbd5b61fd004cf57e3f2f80c`
   无本次 src 改动交集，仍需校验模型去重和许可。
3. 建议先在获准的集成分支以确定的基线和文件清单对齐上述接口，再跑 C03 动作与水域双环、
   旧图交通、离线包及 Android 真机。高档全帧调用数偏高，需实机确认可接受档位。
   当前 GitHub 分支未合并、未变更发布轨、未操作用户设备或正式存档。
