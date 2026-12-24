# 第 14 阶段　远处静态轨件的像素覆盖核验

当前有效候选。第 14 阶段在第 13 阶段上只加 `VITE_WS_PRIVATE_P0_YARD_SAMPLES=1`。运行文件仅 `src/main.ts` 和 `src/world/yard-samples.ts`。默认关闭。前置条件是统一全图、封闭 Forge、已挂接站场和单采样主画面，不适用 Android 预览。近处、动态对象、投影阴影、镜面、多重采样和不确定条件都走原绘制。没有减地图、修改车辆、站场权限、物理或旧档。

|同机位第 31 步|第 13 阶段完整单帧|第 14 阶段完整单帧|同帧 RGB 不同像素|
|---|---|---|---|
|草地 Q0|4,315 次，2,267,904 三角|2,767 次，2,249,328 三角|0 / 235,733|
|草地 Q1 含阴影和镜面|8,938 次，5,283,256 三角|7,504 次，5,266,048 三角|0 / 319,200|

Q1 补测同时覆盖第 13 阶段，此前的内存保护未运行项已补齐。地形遮挡关闭时 8,939 次、5,675,668 个三角。三版镜面各 4,280 次，阴影各 163 次。Q0 D/A 返程同第 175 步 4,289 → 2,658 次。两版首帧 81 条、返程 54 条固定射线一致，旧键、双挡架和全量恢复通过。显式合成旧档的近站 1,392 次、633,462 个三角，潮汐地下 97 次、472,873 个三角，两地本开关均未剔除轨件，与同帧重放像素一致。

Q0 草地两层植被各有 9 个活动块、3 个缓存块，到返程各累计移出 9 次、复用 6 次。空闲预载本轮未触发。封闭区 93 个物理格保留，平时 9 格、5,816 件，审计射线后增至 10 格、7,242 件。没有整图卸载或所有远区停止绘制的结论。

无插桩游戏原面板各 10 秒，先对照后候选，22 → 27 帧，2.205 → 2.720 FPS，帧间隔 P50 452.9 → 367.2 毫秒，P95 500.7 → 414.0 毫秒。渲染提交中位 32.0 → 20.7 毫秒。模拟成本也有波动，不能把整段帧率变化归因于绘制优化。候选 Rapier 累计仍占采样帧用时约 75.9%，流畅度 HOLD。仅 Windows RX 7700S 独立 Edge 单轮，手机、真实档、实际驾驶前向预载、完整转视角序列、连续地表地下行驶、长期帧率和 Q2/Q3 后处理 NOT RUN。

## 最小整合

当前专属分支保留按序可审的补丁。父提交 `8b019b5389eec305bc73e06275aa16210ddd1596`。补丁针对独立快照，须先以 manifest.json 的源 SHA256 匹配第 13 阶段对应文件。不同血缘不可整份覆盖。新阶段不依赖新的素材、依赖包或存档版本。

在匹配的候选根目录将文件位置代入 PATCH。只取下列两个运行文件。已在第 13 阶段对应副本上对这两个文件进行限定正、反向检查，完整补丁也实际重放后核对了每份 SHA256。其余为复现和核验脚本。

```text
git apply --check --include=src/main.ts --include=src/world/yard-samples.ts PATCH
git apply --include=src/main.ts --include=src/world/yard-samples.ts PATCH
```

沿用原私有整合构建。保持前序开关不变，新增开关不设置或设为 0 即回退本阶段。显式关闭所有 P0 开关与默认构建的 93 文件清单 SHA256 都是 `d1670469728319ffb041276bfa50ee6f9534cb08e542d677d85d38560ec21a75`。仅回退第 14 阶段时恢复第 13 阶段产物清单 `610de76ee44d4faf27daa11b75d1b9c87e1fd39796bff4dbc66bc16f3524b50c`。清单和审计版输出写在本机，不上传构建产物。

## 范围和依据

- 沿 5 段站场轨迹的 55 条视线只能在部分终点附近找到高一点的地表，不能整体排除。候选只筛选匹配固定轨段编号、直接挂在原站场、共享单位盒的 Mesh。镜面、投影或接收阴影、非标准材质和近裁剪端保守保留。
- 在标准透视主相机下，整个目标最近处须至少 96 米。要求高精度顶点、单采样、至少 4 个子像素位、视口不超过 4096、无偏移。按模型观察矩阵包住整个投影，每侧另留 0.125 像素。仅在至少一轴上完全错开所有像素中心时临时隐藏。渲染返回或抛错时恢复，丢失 GL 上下文后停用。无站场查询或机车状态改动。
- native.json 用原地形、原静态站场装配，模拟渲染入口和 GL 能力。29 个远景视角与视口组合累计独立验证 30,952 次被排除的网格和 247,616 个顶点。按 Float32 投影各盒八角，最小间隔约 0.12504 像素，无覆盖像素中心。4 个近景用例、抗锯齿、多采样、低精度、非标准视口、异常恢复和丢失上下文回退通过。原生相机姿态取自较早测量，不与本轮 Web 排除数混用。
- receipt.json 记录 Q0，reflection.json 记录共用中间对照的 Q1 三版。Q1 主画面分别 4,496 / 4,495 / 3,061 次，镜面 2,188,349 个三角，阴影 519,081 个三角，各保持不变。Q0 绘制缓冲为 653 × 361，原 WebGL 视口是 654 × 361。审计同时读取真实 GL 视口和 Three.js 状态。每次重放都不推进时间、相机或物理，另核对实际逐帧屏幕 RGB。没有用重放估算帧率。
- safety.json 只复用候选同帧关闭本开关的绘制，没有追加第二次启动对照。meter.json 保留第 13 阶段与第 14 阶段两次原面板记录。两次物理步分别 132 和 162，每一步都有一次求解和一次索引刷新。所有旧档数据均为隔离合成 V2，原键只记哈希。未验证任何正式发布版本。

## 本次复现顺序

工作区标签不可覆盖，使用独立副本重放。每条 Web 命令结束后再启动下一条。保留首次审计构建脚本重名错误的本地日志，修复后改用 samples-ref 标签。早期仅构建脚本增加了投影测试源码摘要清单，不影响关态构建。

```text
node node_modules/typescript/bin/tsc --noEmit --pretty false --incremental false
node tests/p0-terrain-profile.mjs samples
node tests/p0-build.mjs samples-default default
node tests/p0-build.mjs samples-off off
node tests/p0-build.mjs samples-ref cover audit
node tests/p0-build.mjs samples-b samples audit
node tests/p0-build.mjs samples-clean samples
node tests/p0-build.mjs samples-cover cover
node tests/p0-build.mjs samples-base restore audit
node tests/p0-web.mjs samples-travel settle samples-b/meadow/0 samples-ref/meadow/0
node tests/p0-ground-compare.mjs samples-travel
node tests/p0-web.mjs samples-reflect audit samples-base/meadow/1 samples-ref/meadow/1 samples-b/meadow/1
node tests/p0-ground-compare.mjs samples-reflect --cover
node tests/p0-ground-compare.mjs samples-reflect --samples
node tests/p0-web.mjs samples-time timing samples-cover/meadow/0 samples-clean/meadow/0
node tests/p0-timing.mjs samples-time
node tests/p0-web.mjs samples-safety audit samples-b/yard/0 samples-b/tide/0
```
