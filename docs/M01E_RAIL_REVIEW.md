# M01-E · Forge 直轨审图 01/02（仅隔离候选）

**能做什么：** 用现有 Forge CLI 把真实 C4 台架、A 的网络和同一条米制轴线对齐。给定实验身份及台架里程，可查询轨顶位置、用现有地图投影回读端点和站点。没有新增控制器、世界层、地图或轨道。**不是施工/行车许可**：静态复核成功仍为 `HOLD`；没有运行时授权接口。地图与物理不得从审图结果反推可通行。

## 复跑

节点环境：Node 24.24.0、npm 11.21.3、TypeScript 5.9.3、Vite 6.4.6、Rapier compat 0.17.3、Three 0.180.0、Playwright 1.66.0。使用已有依赖及授权资产，常规复跑只需本分支已入库的三个 C4 采样文件。

```sh
npm run -s forge -- rail-review checks/m01e/c4-survey.json
node tests/m01e-rail-review.mjs
node_modules/.bin/tsc --noEmit
npm run test:forge
```

`tools/forge.mjs` 仅当显式调用 `rail-review` 时经 `loadForge` 加载 `studio/forge/rail-review.ts`，不写文件。CLI 退出码 0 只表示生成了 [审图记录](../checks/m01e/compiled.json)。无输入、额外参数、内容缺失、未知字段、校验失败等均退出 2，输出 REJECTED 和空正式路线，无可用轴线。原 V2 工程解析器拒绝此独立记录及项目内嵌的 rail 字段，不改原工程或存档协议。

## 输入与所有权

- 母树 B24 `9f32f9c7f71ad661cac8a64403fdf3426cf46636`；已有 `feature/m01-rail-control-qa` 的 `2f1a619` 提供控制预检，不能据此假设真实碰撞或绘图坐标。真实直轨从 `130c77b` 经 C4 `52602187a8b85ab29476321dade517784a1d471f` 在已核对指纹的双向实验配置下实测。未另写 A、A2、M2、寻路或物理。
- [观测输入](../checks/m01e/c4-survey.json) `windstars.forge.flat-survey.v1`：`pin` 来自 C4 实际服务；`network` 取 `cfa3307` 的 A v3 `m01p-flat-proxy-roundtrip-a.json` 中的 `a.network`，含原始 ID、方向、修订、站点、回位锚点。完整来源标识和图按宿主 `SHA256(JSON.stringify(value))` 检查（保留原键序，不是签名）。图有变化需重新评审，不接受自报通过。`geometry` 为实际 Rapier 轴对齐盒 [cx,cy,cz,长,高,宽] 全尺寸米，质量千克。
- `route.key` 必含且仅含 `{frame,networkId,revision,edgeId}`。单位 m、X 东、Y 上、Z 南，实验坐标系，不能因 XZ 重合变为正式图层。`observe(key,s)` 里程自 from 沿 +X 计，返程递减；轴线 [-32,142.18,31] → [-4,142.18,31]。轨长 28 m，但两站 2.55/7.50 m，硬边界仅 2.50–7.55 m。观测越界不裁剪、不外推；轨顶 Y 不是车体 Y。`projectLab(key,projectXZ)` 只按调用方变换做实验审图，不挂入游戏。错误身份不绘制/不返回点。
- 本车 280 kg；两轨头中心距 1.06 m、内净距 1.00 m，不能把中心距当净距。C4 直轨固定盒高 112 mm，枕木节距 620 mm；B2 `92466a2` 的截面/枕距不能混用。`ef445307` 可动道岔、D `372ea516` 机械件均未纳入；不接收 750 mm 试规格。`3659b13` 机械状态 G07 不是 `327a184` 的矿区身份合同。P4 西部实图副本 `b69faea` 及其矿区锚点与台架不相连。

## 实测与分级

1. **真实 C4 主机**：[第一次提交](https://github.com/rrfdth2-sys/WindStars/commit/8fb154de1f26db0413a86706b6cb374d7fc273b6) 的 [只读探针](../tests/m01e-observe.mjs) 和 [回执](../checks/m01e/c4-live.json)。Chromium 158.0.8127.0、SwiftShader、970×470，原 `/?lab=m01c-rider-v1`，D 接近，触摸乘坐、自动往返、离车。原宿主 1/60 s 受控步进；观察 tick 201–939，共 739 次；四轮各步正冲量最小 11.8710 N·s。车心 s=2.550→7.468→2.585，返回停车后步行。普通角色位置、载具数、本地/会话存储前后一致。宿主记录的步耗时中位 0.30 / P95 0.60 / 最大 23.60 ms，非渲染帧时、非实机统计。
2. **静态配对**：2 条钢轨、45 根枕木、1 个基础各有对应可视盒与固定碰撞，尺寸/坐标分量最大差 0.0071 mm。按 20 µm 浮点误差检查了 90 个轨枕接触位和 45 个基础接触位，最大正间隙 0.0037 mm、嵌入 2.011 mm。此限值只用于本实验 Y≈142 的 float32 表达。不是荷载认证、地形支承证明或连续 28 m 实车验收。
3. **审图与回放**：[测试](../tests/m01e-rail-review.mjs) / [回执](../checks/m01e/review.json)。CLI 1 正、3 负；另拒绝 33 类变异、7 类身份、9 种无效里程、2 个异常投影和 2 种 V2 项目串入。复放 [同一轨迹](../checks/m01e/c4-trace.jsonl)，XZ 最大差 0 m，374 次非空站点均在 ±50 mm 内。用 F03b 现有 `surface-chart.ts` 原图、外扩视野、绕点缩放三种变换，各验 739 个车位、两端、两站，共 2,229 个往返，误差 ≤1.43e-14 m。仅坐标，非实际地图像素证明。
4. **未启用时**：B24 装卸区默认生成、F03b 溪风木桥默认验证在加入 CLI 前后分别逐字节相同，District 指纹见回执。`tsc --noEmit` 及 `test:forge` 通过。未施工、未写角色运动或存档、未加入 APK。全轨荷载、正式地图绘制、发布、Android **NOT RUN**；道岔与其他设备 **HOLD**。

## 加跑与恢复

- 重新采样：按 C4 同提交 `docs/M01C_STRAIGHT_RIDER.md` 的私有输入和环境变量（文件用绝对路径）准备独立目录，`node tests/m01e-observe.mjs <C4目录> <不存在的新目录>`。比较 `survey.json` 和 `host.json`。`ticks.json` 的每行对象取 `[tick,s,...xyz,station,phase,minimumNs,stepMs]`，按 [JSONL 的列头](../checks/m01e/c4-trace.jsonl) 排列。耗时可变，不覆盖已归档的引用轨迹。
- 加跑默认保护：在 B24 本分支建 `.studio-build/prism` 后，执行 `node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/loading-bay.json loading`。另取 **可丢弃副本** V01-F03b `e829e2b81d6e9c657663ba37e2fe27231b050fe2`，依 `docs/V01_F_BRIDGE.md` 的 F02 湿版 roads + bridge 得到 project.json。用未改 CLI 先验证两份工程，再仅在该副本加入本次 `tools/forge.mjs` 和 `studio/forge/rail-review.ts`。运行 `M01E_B24=.studio-build/prism/loading-bay.json M01E_F03=<桥工程绝对路径> node tests/m01e-rail-review.mjs <F03b副本>`。未给输入时对应项为 NOT RUN；只给副本则验证真实投影，不额外测试该桥工程。
- 回滚到 `8fb154d` 只剩样本；回到 `9f32f9c` 移除整个实验，不迁移地图/存档。下一步必须取得同一资源与车辆版本的真实接缝、全轨逐轮承托、地形/层归属、双向实测及独立实时 A/M2 证据，再单独评审是否连接审图层；不允许以 `status` 翻转代替验收。
