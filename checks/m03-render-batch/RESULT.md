# M03 远处静态轨件合批

**PASS**　P0-14 同机位两档主画面绘制减少，原三角面数与采样 RGB 一致。正式晋升、长时流畅度和其他集成版本继续 **HOLD**。

## 交接

只取 [runtime.patch](runtime.patch)，7,278 字节，SHA256 `0828c8f35a35bd7f9e441269c61b3b0b1d2cf0ec4604d1f9acb2532e983c8e81`。原始基准为 P0-14 [7ee4e106](https://github.com/rrfdth2-sys/WindStars/commit/7ee4e106d897eaca7d7da8b48dea2b1641c50a6f) 对应的 Windows 完整世界源码。该仓库按阶段存放精确补丁。应用前核对 [before.json](before.json) 与 [patch.json](patch.json)，原 `src/main.ts` 的 SHA256 为 `39e218c2fc3d2765792368684e21e4ddc594139e91f395c163e19145132c4a86`。综合核心若已改变入口，仅审查本补丁三段挂接，先在独立副本检查，避免直接覆盖入口。

在匹配的隔离副本根目录，令 `$patch` 指向本检查目录的补丁绝对路径。每条命令通过后再执行下一条。

```powershell
Get-FileHash -LiteralPath $patch -Algorithm SHA256
git -c core.autocrlf=false apply --check --whitespace=error-all "$patch"
git -c core.autocrlf=false apply --whitespace=error-all "$patch"
```

只改 `src/main.ts`、新增 `src/world/m03-static-submit.local.ts`。保持原统一全图、封闭 Forge 和 P0-14 的全部前置配置，含 `VITE_WS_PRIVATE_P0_YARD_SAMPLES=1`。在调用原 `tools/m02-unified-web.mjs` 的构建子进程内额外传 `VITE_WS_PRIVATE_M03_STATIC_SUBMIT=1` 即启用。默认关闭。P0 原测试打包器会过滤外部变量，复测使用下方 [build.cjs](build.cjs) 中的定向注入。

回退时移除新开关重编译。如需还原源码，在匹配的副本依次运行 `git -c core.autocrlf=false apply --reverse --check "$patch"` 和 `git -c core.autocrlf=false apply --reverse "$patch"`。正反向回放已逐文件核对，另外 808 份锁定的源码、配置和脚本均未变更。

## 热点与实现

P0-14 草地 Q0 的物理换乘站单类盒体仍有 1,066 次绘制，约占 38.5%。保留原有地形遮挡、像素覆盖、Forge 分格、道岔及其所有判定。只对既有样本筛选后仍可见、同一几何与同一不透明 Lambert 材质的指定静态盒体做实例化。每件仍按原相机视锥判定，整个盒体前向深度至少 96 米，同组至少 3 件。按原 Three.js 180 的裁剪空间 Z 和对象编号排序，使用原 CPU 计算的模型观察矩阵，避免先把远距离世界坐标压到单精度。每批沿用原几何、法线、UV 与材质对象，保留原光照。只在该主画面提交期间替换，退出和异常时恢复。

近景、投影或接收阴影的物件、车辆、动态道岔、非标准回调、镜面及不符合原前置条件的绘制继续走原路径。没有取消可见远景、分区、物理体或旧档内容，没有改动轨道联锁、世界时间、固定步和物理查询。无私有资产、截图、构建包、签名和用户档入仓。

## 同帧实测

[实帧原始计数](screen.json) 取自独立无头 Edge 159 和 RX 7700S D3D11，草地原机位第 31 步，原视口 760 × 420。先读取真实主帧，同帧内分别重放 P0-14 和启用版，期间没有推进游戏。逐像素比较 RGB。Q0 原画布 653 × 361，原 GL 视口 654 × 361，Q1 两者均为 760 × 420。未调整任一参数。实帧只覆盖此固定机位。

| 项目 | P0-14 | 启用 | 不同像素 |
|---|---:|---:|---:|
| Q0 全帧 | 2,767 次，2,249,328 面 | 2,012 次，2,249,328 面 | 0 / 235,733 |
| Q1 全帧 | 7,504 次，5,266,048 面 | 6,635 次，5,266,048 面 | 0 / 319,200 |
| Q1 主画面 | 3,061 次，2,558,618 面 | 2,192 次，2,558,618 面 | 同上 |
| Q1 镜面 | 4,280 次，2,188,349 面 | 4,280 次，2,188,349 面 | 计入全帧 |
| Q1 阴影 | 163 次，519,081 面 | 163 次，519,081 面 | 计入全帧 |

Q0 合并 765 件为 10 批，减少 755 次，全帧下降 27.3%。Q1 合并 879 件为 10 批，减少 869 次，主画面下降 28.4%，全帧下降 11.6%。两档均保留另 301 次原盒体提交。合批重放的调用数、三角面数和 RGB 均与各自主帧一致。

两档各核验 81 条射线、66,225 个碰撞体、1,414 个刚体、2 个原挡架、3 个服务归属及 8 个合成旧档键。碰撞、静态位置、阻挡和射线摘要与 P0-14 原机位匹配。原道岔共 1,182 段姿态核验通过。[11 组单测](guards.json) 为合成 Three.js 夹具，另查近景、视锥、深度排序、图层、材质与异常恢复。

[首轮记录](prior.json) 保留两项偏差。首次仪表把未合批控制与合批画面的调用数要求相同，产生 HOLD。补入单独的合批重放后，原调用数相等断言仍执行。初版 Q1 的 1 个像素存在最大 9 级通道差，最终改为 Three.js 原排序后，原阈值下两档均归零。只取最终补丁，勿叠用初版。

[关闭版](base.json) 的 93 文件、27,970,728 字节与 P0-14 清单 SHA256 `b8a4380bf1fcaf5634dc86cfdf3d3864f4a7b435755e7f15f8960209fa790b84` 相同。[无插桩启用包](live.json) 93 文件、27,973,760 字节，增量 3,032 字节，70 份非代码资源逐件相同。[审计包](mirror.json) 单独记录。完整 TypeScript 检查通过。

## 原游戏性能面板

同一 RX 7700S、Edge 159、Q0、653 × 361、渲染比例 0.86，原位置、无插桩构建，先关闭后启用，每次 10 秒。独立浏览器第一次请求遇到 P0 锁，在启动前退出，释放后才取得下列两份样本。详见 [逐帧原始数值](timing.json)。

| 指标 | 关闭 | 启用 |
|---|---:|---:|
| 采样帧数 / 固定步 | 23 / 138 | 27 / 162 |
| 原面板 FPS | 2.372 | 2.717 |
| 帧间隔 P50 / P95，毫秒 | 423.2 / 484.4 | 363.8 / 412.1 |
| 帧内耗时 P50 / P95，毫秒 | 408.2 / 478.7 | 362.2 / 414.6 |
| 渲染提交 P50 / P95，毫秒 | 23.2 / 33.8 | 19.4 / 27.1 |
| 模拟 P50，毫秒 | 377.3 | 340.8 |
| Rapier P50，毫秒 | 315.3 | 278.6 |
| 累计 Rapier / 累计帧内耗时 | 76.23% | 76.88% |
| 绘制 P50 / 三角形 P50 | 2,662 / 2,232,544 | 1,994 / 2,232,340 |
| 整体初始化，毫秒 | 19,453 | 12,260 |

每步仍各执行 1 次物理解算和 1 次逐步索引查询。渲染提交中位数下降 3.8 毫秒，模拟耗时也变化了 36.5 毫秒。两次自然运行中采样帧数、步数和三角形分布不同。精确画质对照采用上面的同一步重放。启用后的 2.717 FPS 与既有 P0-14 另一轮 2.720 FPS 接近。仅一次先关后开的短测，无法把整帧差异或启动速度归因于本改动。**稳定提帧 HOLD**，当前瓶颈仍主要在物理。没有更改或继续扩展物理专项。

**NOT RUN**　其他机位、实际驾驶、完整跨区连续运行、Q2/Q3 后处理、真实存档、GPU 计时查询、真机 Android、签发、M02 正在变化的综合核心、P0-15 及以后的联用表现。没有运行学习浏览器或上传资产。

## 本地复验

下列命令在具有原始只读 P0 工作区、输入素材和共享依赖的全新 M03 隔离副本根目录执行。旧测试目录已留存，禁止覆盖。源码安装只在生成的 private/host 内进行，首次制作补丁需在已装配的副本中执行 [patch.cjs](patch.cjs)。现成补丁只需前面的检查和应用命令。

```powershell
$folder = "checks/m03-render-batch"
node "$folder/stage.cjs"
$patch = (Resolve-Path -LiteralPath "$folder/runtime.patch").Path
git -C "$folder/private/host" -c core.autocrlf=false apply --check --whitespace=error-all "$patch"
git -C "$folder/private/host" -c core.autocrlf=false apply --whitespace=error-all "$patch"
node "$folder/patch.cjs"
node "$folder/guards.cjs"
node "$folder/build.cjs" tsc unchanged=off order=audit sorted=on
node "$folder/web.cjs" ordered audit order/meadow/1 order/meadow/0
node "$folder/web.cjs" panel timing unchanged/meadow/0 sorted/meadow/0
node "$folder/report.cjs" ordered panel
```

脚本在 P0 浏览器锁已占用时停止，使用单一独立无头 Edge，所有请求由本地离线夹具拦截。浏览器数据、截图和包仅保存在 private 下。禁用和启用构建复用原打包器。审计模式只在临时副本增加对照重放，退出时恢复原测试插件。最终控制与候选的输出回执保存在本地，GitHub 仅保留数值和哈希。

专属分支 `feature/local-m03-exploration-art-20261224`。初版 `b64325216da24dcafa3d8162fcbe90e4701d823c` 保留 Q1 偏差，已由排序修正版 `166e585374bba37c12381d5cf386a67b36995caa` 替代。后续计时和交接记录不改动运行补丁。
