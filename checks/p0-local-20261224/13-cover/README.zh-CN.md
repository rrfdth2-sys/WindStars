# P0 第 13 阶段　完整地表对封闭地下批次的遮挡

本阶段只参与主相机原有绘制循环。在第 11 阶段运行组合上额外打开 `VITE_WS_PRIVATE_P0_GROUND_COVER=1`，还须同时满足私有统一入口、封闭区恢复、48 米视觉分块、非 Android 预览条件。默认和显式关闭的 93 个产物文件共 27,946,980 字节，与原版同一清单 SHA256 `d1670469728319ffb041276bfa50ee6f9534cb08e542d677d85d38560ec21a75`。关闭新增开关即可回到之前的视觉策略。

## 可见性判定

- 原地形 100 个 52 米基础块中只登记 90 个无开口块。包含传统洞口、回返或升井开口的 10 块整体排除，不拿外延地形作遮挡物。近远 LOD 共用顶点和 1 米外缘。以 4 米格内全部 5 × 5 顶点的高度上下限包住两档三角面，用二维前缀和排除未认证区域。
- 对 48 米分区中的每个封闭区视觉批次，按原 Float32 实例矩阵求整体包围盒，再外扩 0.01 米。相机到包围盒的全部线段须在近裁剪面之后同时高于起点格、在不超过 75% 处同时低于终点格。两截面之间的水平包围矩形须连续覆盖，横竖余量 0.125 米。整片原地形连续，因而每条线段都先穿过正面。
- 仅在主画面短暂隐藏满足证明的批次，在 finally 恢复。场景、材质、变换、顶点版本和渲染条件不合预期时放弃优化。镜面、离屏目标、阴影投射者、洞口、裁剪与深度低于 24 位均不使用该遮挡。保留全部原始实例与姿态，未触碰物理、地图数据、挡架或通行权限。

## 证据

- native.json 使用真实整合地形和 52,211 件封闭区装配。用原始近、远三角面分别复核每个被遮挡包围盒的八角和中心，共 5,058 次正面命中，最远命中占目标距离 74.079%。四档 LOD 结果一致。10 个开口块上方视角和草地下方反例均未剔除，后者视锥内仍有 40,719 个实例。另测材质变化、位移、阴影、离屏、异常恢复等。原生模拟渲染调用、UI 和三个运营服务的登记信息，不在该测试中启动实际交通服务。
- receipt.json 是 Windows 独立无界面 Edge 原入口，Q0 草地。两版第 31 步、143 次索引更新，66,225 个碰撞体。首帧封闭区 40,719 → 8,018 个实例，281 批次被证实完全遮挡。全图 4,316 → 4,315 次调用，2,660,316 → 2,267,904 个三角面。画面内同材质此前已合批，因此调用数只少 1 次。
- D/A 可信输入跨越零界，松键 60 步后均落地。首帧 81 条与返程 54 条固定射线、双挡架和全量恢复通过。返程轨迹在第 187 与 181 步取样，不能直接比较画面。候选返程同帧绕过遮挡时为 4,288 次、2,624,631 个三角，开启时为 4,287 次、2,245,671 个三角。候选首帧和返程各 235,733 个像素与同帧完整绘制的 RGB 差异均为零。
- tide.json 是显式合成 V2 潮汐地下站台。两版第 26 步、138 次索引更新和 66,229 个碰撞体。两版各 97 次调用、472,873 个三角。视锥中没有此类封闭批次，剔除为零，画面逐像素一致。草地和潮汐各 8 个合成旧键未变化，原升井封闭、站场权限与运营服务检查通过。
- Q1 反射测试在启动浏览器前触发可用内存保护，标为 NOT RUN。下方最后两行是留待资源回升的验证命令。
- 每版一个短样本。草地候选先测，启动时间对照 16.196 秒，候选 26.584 秒。潮汐对照先测，对照 18.901 秒，候选 13.774 秒。采集含插桩，未证实启动或帧率提升。未跑 Android、真实用户档、长期帧率、全部地点和 Q2/Q3 后处理像素。

## 复现

依次重放本机独立源码补丁到本阶段，使用已固定的私有输入和原依赖。所有构建写在专用工作目录，标签须全新。不要同时运行浏览器。

```text
node node_modules/typescript/bin/tsc --noEmit --pretty false --incremental false
node tests/p0-cover-native.mjs
node tests/p0-build.mjs cover-default default
node tests/p0-build.mjs cover-off off
node tests/p0-build.mjs cover-a restore audit
node tests/p0-build.mjs cover-b cover audit
node tests/p0-build.mjs cover-clean cover
node tests/p0-web.mjs cover-travel settle cover-b/meadow/0 cover-a/meadow/0
node tests/p0-ground-compare.mjs cover-travel
node tests/p0-web.mjs cover-tide audit cover-a/tide/0 cover-b/tide/0
node tests/p0-ground-compare.mjs cover-tide
node tests/p0-web.mjs cover-reflect audit cover-b/meadow/1 cover-a/meadow/1
node tests/p0-ground-compare.mjs cover-reflect
```
