# P0-134 · 工坊实例按需驻留

## 范围

[候选差分](candidate.patch)直接基于 `54946666744e73fb7a04f08e4ecc4f8946621537`，没有叠加 P0-129、132、127K 或其他实验。GitHub 分支以 P0-132 证据提交为父节点，仅增加脱敏检查目录并更新进度。候选的三处差异限于 `src/world/p0-slots134.ts`、`src/world/p0-terrain59.ts` 和原私测入口 `tools/m04-69.mjs` 中新增的开关与文件哈希。显式设置 `VITE_WS_PRIVATE_P0_SLOTS134=1` 才进入新路径。

未改变地形、植被、原贴图、模型、三角形、贴图采样、LOD、视距或可探索范围。未修改碰撞、轨道、双挡架、权限、存档或物理循环。B25、G、正式地图、main、develop、PR 1–6、NO-GO、0–5.8 m 与 Android 签发均未动。真实 GPU、Android 和长程续航均为 NOT RUN。

## 生产路径

1. 在 P0-59 原有的装配校验和完整 52,211 个实例计数之后建表。固定 48 米格内仍按原材质分行。原件、物理句柄和包围球保留。新路径限 Three r180、足够的顶点纹理能力和 highp。材质若被场外对象共用，或实例需要投影或接收阴影，安装时直接保留原路径。
2. 取主视图和水面镜像各自的真实视锥。继续使用原有的主视图地形遮挡证明，镜面独立判定。通过筛选的行按原深度和 ID 排序。每行首次需要时，把已有 Float32 矩阵原样写入共享的 RGBA32F 数据纹理，并分配连续编号。顶点阶段用 4 个 `texelFetch` 读取四列，保留 Three 原法线、投影和着色计算。没有量化矩阵，没有改动美术纹理。
3. 两个视图各有自己的 Uint16 实例编号缓冲。仅从发生变化的第一个成员开始改写后缀。原来每个重排实例要拷贝并提交 64 字节，现在为 2 字节编号。纹理新增范围另计。各视图自己的编号顺序与原对象顺序保持一致。原回程结构的索引缓冲不变。
4. 主相机在有连续运动信息时按上一帧位姿向前推算，旋转最多 0.18 rad，位移最多 3 米。跳转幅度过大时停止预测。只预备当前视锥外、预测视锥内、距球面不超过 96 米且未被已证实地形遮挡的行。每帧上限两行、1,024 个矩阵。预测只填表，不增加绘制。突然转身时当帧同步补齐所需行。不会因预热未完成而少画一帧。
5. 按连续尾部追加，更新区间在每行 512 个矩阵处拆分，符合 r180 对单行纹理局部更新的约束。首次用到的数据可以由镜面或主视图激活。已激活数据留存至卸载。上下文恢复时仅重新登记已准备好的前缀。原渲染包装器的异常清理和非支持视图回退照常保留。

## 局部加载的实际边界

这是**工坊视觉矩阵按需上传**。原始 438 行仍在 CPU 内存中，既有对象创建、每视图校验、空间判定和排序仍会运行。CPU 侧一次预留 2,048 × 102 × 16 = 3,342,336 字节的表。GPU 的 `texStorage2D` 首次绑定时同样保留整表空间，实际 `texSubImage2D` 只提交首次使用的区间。没有远区逐出机制，全世界资产流送仍未实现。完整表中 52,211 个矩阵占 3,341,504 字节。原来两套矩阵池的全容量为 6,683,008 字节，其中原件追踪实际发生更新的池容量合计 6,682,752 字节。动态编号池双视图全容量为 208,844 字节，另有单元盒几何副本和原行到编号的映射。首次加载时间、纹理带宽和顶点访存可能抵消 CPU 减量。实际收益只看对照数据。

运行时只为同帧审图提供私有开关 `renderer.__p0Slots134.active`。切至 A 时才临时建立原矩阵池，切回 B 时继续沿用已建立的表。此类切换不在独立计时会话里执行。未做硬件限速或画质降级。

## 可复验构建和撤回

需要原始私有输入。BASE63 包含原复原目录的 coach、runner、flags.json 和 result.json。DELIVERY63 是带签收清单的 R8-63 原始生产交付目录。INPUTS 包含同版的地形分区和植被离线输入。OBSERVER 是锁定的生产构建观察脚本。NEW 是与原料位于同一文件系统的空目录。CHROMIUM 是同版离线浏览器。全部在本检查目录运行。

```sh
python3 -B identity.py "$BASE63" "$DELIVERY63"
python3 -B build.py "$BASE63" "$DELIVERY63" "$INPUTS" "$OBSERVER" "$NEW/on" on
python3 -B build.py "$BASE63" "$DELIVERY63" "$INPUTS" "$OBSERVER" "$NEW/off" off
python3 -B build.py "$BASE63" "$DELIVERY63" "$INPUTS" "$OBSERVER" "$NEW/reverse" reverse
node guards.mjs "$NEW/on/coach" > "$NEW/guards.json"
for item in on off reverse; do cp "$NEW/$item/proof.json" "$NEW/$item.json"; done
```

未改文件与静态资源使用硬链接，依赖使用已有只读目录。不要在生成的目录里原地改写链接文件。本次复用已有开启、关闭两套构建，只另做了一次反向应用和撤回构建。原料只读。原始源码根、原启动器、依赖、70 个固定资源和 17 个运行组件均参与核对。完整构建各执行 TypeScript、30 项存储、6 项拒绝检查和 101 文件入口清单校验。见[开启版](on.json)、[默认关闭版](off.json)。[完全撤回版](reverse.json)还原了全部 854 个源文件。关闭版和撤回版均与原版入口、Web 清单逐字节相同。恢复使用可直接选择原交付包。

```sh
python3 -B serial.py "$NEW/on/runner" "$CHROMIUM" "$NEW/clockB" clock 478x237 B > "$NEW/clockB.log" 2>&1
python3 -B serial.py "$DELIVERY63" "$CHROMIUM" "$NEW/clockA" clock 478x237 A > "$NEW/clockA.log" 2>&1
python3 -B serial.py "$NEW/on/runner" "$CHROMIUM" "$NEW/pictures" pixels 478x237 spawn,yaw,east > "$NEW/pictures.log" 2>&1
python3 -B reduce.py clock "$NEW/clockA" "$NEW/clockB" > "$NEW/timing.json"
python3 -B reduce.py pixels "$NEW/pictures" > "$NEW/pixels.json"
python3 -B sessions.py "$NEW" > "$NEW/sessions.json"
python3 -B report.py "$NEW" > "$NEW/TIMING.zh-CN.md"
python3 -B verify.py
```

[合成检查](guards.mjs)已[通过](guards.json)。它调用原生产挂载与 Three 对象，使用自建的 60 行、52,211 个矩阵。逐字对比实际排序和可见性，包含负零、镜面相机、预热、上下文恢复事件、跨纹理行、切换、异常与卸载。渲染末端为测试替身，不能证明真 GPU 性能。合成场景中 140 次检查累计比较了 22,241,184 个 32 位字，预测 8 行，覆盖 2 次异常、1 次恢复事件、4 种不支持条件和 7 种强制回退。卸载没有释放共享原件，实际 GPU 上下文丢失与恢复仍未实测。只在浏览器空闲时运行原包对照。原始像素、对象路径、存档、坐标、构建产物不随报告上传。

## 离线复算与边界

上面的 NEW 是隔离复跑的结果目录。保留 serial.py 的原始日志文件名、原始 init.json 时间和各自的子目录，供 [sessions.py](sessions.py) 提取退出时间及经脱敏的逐帧计数。运行 [verify.py](verify.py) 时校验的是与脚本同目录的已提交证据，既有快照可直接复核。要检查复跑的新数值，可在临时副本中用 NEW 下同名摘要替换原摘要后复算。独立会话的相位、墙钟和输入间隙会有变化。不要把重跑产生的私有目录或日志直接提交。原包的详细归因沿用先前记录，短对照没有重复运行归因探针。

独立计时两侧从各自的原封启动模块进入，原件 A 等同 Play-High.cmd 对应的 `play.mjs --high` 路径，测试参数使用隔离目录和指定的无头 Chromium、软件渲染启动选项及诊断画布。未在 Windows 启动 .cmd。图片轮在开启构建中切回原矩阵池获得 A₁ 和 A₂，并对照真实的 B。三个路径都保留同一帧的镜面、主视图、阴影和调色，使用各自实际的镜面结果。图片轮的 CPU 与绘制开销不计入独立性能数据。
