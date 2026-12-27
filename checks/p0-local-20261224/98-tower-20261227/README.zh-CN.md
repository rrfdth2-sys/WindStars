# P0-98 · 69 版井塔固定箱体

**独立实验，默认关，保留原版 69 和发布 HOLD。** 研究范围是 m02.ridge-tide 的固定升降井架。仅使用已有授权输入，不改轨道、地形、灯、车辆、联锁、碰撞或动力学。

[原版 69](https://github.com/rrfdth2-sys/WindStars/commit/f9ce431b961a466cb44cfa655973a391966fcc55) 的 [输入核验](inputs.json) 覆盖 849 个源文件、100 个 Web 文件、70 个固定文件、17 个运行组件、34 项标志、启动器和依赖。原 play.mjs --verify 通过。未复制场景，未归档资源、贴图或私有代码树。

## 先核对装配与原始实绘

[原始普查和分组证据](https://github.com/rrfdth2-sys/WindStars/tree/6718e587fc8151fc0d2213e876f1d6ae92705921/checks/p0-local-20261224/96-occlusion-20261227) 的 census 和 control 两份原始记录由 [survey.py](survey.py) 在解压、校验 SHA-256 后，以首帧场景遍历序号和实际绘制次序连接。[抽取的逐件序号和材质表](survey.json) 可复算。只取绘制信息，未再测遮挡。

- m02-shaft-entry.ts 创建根，m02-loaded-lift-device.ts 调用 mountRailLift。rail-lift-view.ts 用同一单位箱和按颜色缓存的 Lambert 材质，把固定塔件直接装到 structure。移动平台、前后门和配重挂在子组内。直接相连的绳弧、轮和伸缩绳也须排除。另一个独立机构组仍由 m02-loaded-lift-mechanics.ts 驱动。
- 两个相机都实绘 274 个固定箱，每个 12 个三角面，几何号同为 743，材质号 281 至 285 分别有 8、60、34、28、144 件。阴影通道没有这些物件。另有 14 个与固定件共用材质的非目标物，禁止按材质整组替换。
- 保留原版逐物体视锥、排序、组顺序和材质顺序。只研究各相机原不透明队列中连续、同材质且同局部 8 米高度区间的固定件。跨多层长件和落单件保留。阶段一尚无任何运行时收益结论。

## 精确矩阵实例化试验

[输入阶段](https://github.com/rrfdth2-sys/WindStars/commit/d2af0023e0a28837ab769feecf80b2e22a022df1) 回读 9 项。原版实绘按连续同材质、同区间计算，主画面 141 段、反射 139 段。加入长件保护前至多少 268 / 4,519 次。保留相同三角面和排序会限制收益。

[仅增量补丁](tower98.patch) 通过原装配函数登记，开关为 VITE_WS_PRIVATE_P0_TOWER98，只有字符串 1 启用。仅给使用原 69 授权输入和固定版本 Three r180 的隔离测试。未修改 Three 或碰撞模块。原件仍留在场景中，由 Three 为每台相机逐件选取并排序。接着在当前不透明队列内将连续同组、同材质的短件按原序放入一次实例绘制，最多 12 个。相邻非目标物使当前批次结束。不合并单件、超 8 米件、阴影和透射场景。原件的材质、回调、层、矩阵或几何版本越界时回到原路径。

每个批次使用原 position、normal、uv 和索引缓冲，沿用 Lambert 材质参数与原片元着色。顶点着色的三个矩阵输入来自 CPU 对每个原件逐项计算的世界矩阵、相机空间矩阵及相应逆转置法线，以原 WebGL 浮点精度写入 uniform 数组，索引使用 gl_InstanceID。原投影、阴影采样、雾、背面处理与颜色流程保留。相邻批次交替使用两个材质副本以触发数组更新。依赖固定版本的渲染列表及着色器块，仍需核验实绘、画面和真机成本。

[构建器](build.py) · [显式开启](on.json) · [默认关闭](off.json) · [逆向移除](reverse.json)

- 第一版保护条件预估四根长件，装配复查得到十二根，保护检查拒绝启用，未用于原入口。修订为 262 个短件，另保留 4 根贯穿长件和 8 根顶部加长构件。首版测试夹具设定 256 个顶点 uniform 向量，也低于原临时门槛 512。最终要求 WebGL2 且至少 256，数组占 132 个向量。修订后重新串行构建，开启版本 tsc --noEmit 通过，正式 Web 的 100 项中有 78 项字节相同，70 个固定项全相同。Vite 仍报原有大块警告。默认关和撤销两个版本均逐字节复现 100 项和原启动器。
- [装配核对程序](fixture.mjs) 直接运行原 buildShaftLeads、mountRailLift 和 Three 排序。[实测记录](fixture.json) 记录 325 个碰撞创建参数和 9 个模拟姿态。平台、门、配重及绳路均参与。矩阵、顺序、触点、位移回调和装配读数均一致。20 种保护条件均保留原路径，解除后可恢复批次并卸载。本项只收集回调，未运行 Rapier 或授予任何行车权限。待实测原入口。

## 原版 36 个通道的独立 CPU 复算

[第二次提交](https://github.com/rrfdth2-sys/WindStars/commit/846c4a3643312bf77c9e547237ff25cf8785a9aa) 回读 8 项。[两阶段核对清单](early-readback.json) 逐件核验路径、Git blob 和正文。等待共享浏览器空闲期间，以 [replay.mjs](replay.mjs) 对 [归档 96 的 control 记录](https://github.com/rrfdth2-sys/WindStars/blob/6718e587fc8151fc0d2213e876f1d6ae92705921/checks/p0-local-20261224/96-occlusion-20261227/control.raw.json) 做了独立复核。

- 取原相机世界矩阵、投影矩阵与层掩码，按原装配初始停靠姿态，用 Three r180 的视锥和渲染列表在 CPU 上重算全部 344 个井架内物件。按实际批次逐件展开，比较归档的场景序号，另查合批片段之间是否插入过其它场景绘制。归档 22 帧中 36 个相机通道的塔架内物件顺序全部匹配，合批片段内跨其它绘制 0 次。另逐项检查传入的 16 + 16 + 9 个浮点矩阵分量。
- [复算数据](replay.json) 含 6,301 个原固定件次，推算 4,391 件次可组成 1,094 批，理论少 3,297 次。草原主画面预计 274 到 146，反射 274 到 144。井口俯视预计 245 到 49，井内 158 到 29。右转及左转没有这些塔件。这里没有执行 GPU 绘制，不能据此判定画面或速度。

[原入口串行驱动](compare.mjs) · [观察器](observe.mjs) · [资源门槛](guard.py)。依次进入原版 A、显式开启的 B 和另一个原版 A2。每次使用新离线上下文。相同相机下采集主画面、反射、阴影与后处理，记录批次展开次序、三角面、材质和矩阵输入，尝试在内存比较三对 RGBA8 目标。依照启动时剩余窗口统一确定三侧视角表。无共享浏览器空档则不启动。

## 第一轮原入口与独立原版差异

[上一阶段](https://github.com/rrfdth2-sys/WindStars/commit/3ae06cbd95a25aa08105d48bcd79a3037e0a7133) 已回读 9 项。[启动与资源](initial.guard.jsonl) 显示 03:48:51 UTC 连续三次空闲后启动原版 A，在 03:50:18 检测到同机第二个浏览器标记，立即停止本任务的进程组，退出码 1。[脱敏日志](initial.log) 只保留游戏和关闭状态。[11 个已记录视角](initial.raw.json) 包含 30 张目标的摘要、原相机、输入、角色、实绘、矩阵与动态机构数字。没有正常结束标志。候选 B 和第二个独立原版 A2 此时均未进入，首轮的内存像素已丢失。修订驱动只允许在本轮后追加两次进入，先 B 后 A2。

[独立原版检查](original.py) 和 [逐目标摘要](original-aa.json) 将本次 A 的前八帧与归档 96 未开深度诊断的原版 control 对齐。启动器与 Web、浏览器版本、软件渲染、视口、设置、输入、角色、对应相机矩阵、通道绘制及三角面、塔架顺序均相同，观察器不同。主画面和阴影各 8 个摘要相同，反射有 6 个摘要不同。差异像素数未知，不能把摘要不一致解释为候选回退，也不能当成像素相等。[首轮数据表](initial-summary.json) 的 modeledRuns 仅是按原顺序的预估。

## 无浏览器的独立顶点验证

[着色器输入](vertex.mjs) 使用现有 69 装配和固定 Three 的 WebGLProgram 展开标准 Lambert 与候选变体。离线传送仅用本机匿名管道，不落盘模型、着色器或像素。片元源码完全一致。将三个实例索引还原为原 uniform 后，顶点有效行一致，忽略源码版与依赖打包版之间的空行、首尾空白和注释。

[单线程 Mesa 反馈测试](vertex.py) · [逐通道数值收据](vertex.json)。采用 GLES 3.2 llvmpipe，在 96 的 36 个相机中有 24 个包含合批件。按原索引顺序展开为每箱 36 个顶点。分别用逐件 drawArrays 和 drawArraysInstanced 提交。采用单方向光、柔和阴影、零法线偏置与雾的独立配置，并使用归档相机与阴影相机矩阵。4,391 件次与 1,094 批次，158,076 个顶点的裁剪位置、视空间位置、法线、雾深和阴影坐标共 2,371,140 个浮点值逐位相同。故意偏移一个视空间变换可以检出差异。光栅化关闭，因此不代表最终图像、游戏 WebGL 或硬件帧率。

## 独立井塔光栅化

[上一阶段](https://github.com/rrfdth2-sys/WindStars/commit/89bbd154c09c26740b6527a050edff6755a8fae1) 的 19 个文件均已回读。用相同单线程 Mesa 环境执行 [raster.py](raster.py)，恢复真实索引及每个固定箱体的原材质颜色。逐件和实例两侧采用相同的归档相机、相同的 Lambert 片元着色器和独立诊断照明，使用 RGBA8 和 24 位深度，主画面 1280 × 720、4 倍抗锯齿，反射相机按原 512 × 320 或高画质 768 × 480、单采样。包含所有原短件、单件和超长件。无地形、水面合成、活动机构及场景内其它物件。这里独立渲染 274 个固定箱体中各相机原本会提交的部分，并不替代整个游戏入口。

[逐通道数据](raster.json) 和 [复核程序](raster-check.py) 覆盖 29 个有固定箱提交的通道。共 18,595,840 个像素位置，其中 24 张有覆盖、累计 282,788 个实际覆盖像素。两侧逐像素差 0。井口俯视和井内各覆盖 135,176 和 127,508 个像素。故意替换颜色能检出差异。独立测试实绘由 6,301 次降至 3,004 次，三角面保持 75,612。不能以独立测试的数字代替完整游戏的收益或画面。

若双轮守卫未能启动浏览器，[短驱动](quick.mjs) 只在验证此前确实没有开启 B 和 A2 后运行。使用同样的前三通道与画面摘要，先重现最初的 11 个视角，再核对临界点和 Q1 井筒。不保存像素，摘要不同只能标为未知差量。保持总进入次数至多三次。

## 复算与撤回

[前五阶段 Git 回读](readbacks.json) 覆盖 54 个文件次，含后续更新的同路径。对实际测试输入有授权的环境可用下列命令。SRC69 指向已有 base 和 original/runner 的受控目录。ARCH96 指向归档 96 的检查目录。输出目录必须是未创建的隔离路径，依赖使用已有固定版本。脚本不需要网络。不得把构建输入、生成的 runner、资料目录或游戏资产放入检查仓库。

```sh
python3 -B build.py "$SRC69" "$OUT/inputs" inputs
python3 -B build.py "$SRC69" "$OUT/on" on
python3 -B build.py "$SRC69" "$OUT/off" off
python3 -B build.py "$SRC69" "$OUT/reverse" reverse
node fixture.mjs "$OUT/reverse/coach" "$OUT/on/coach" "$OUT/assembly.json"
python3 -B survey.py "$ARCH96"
python3 -B original.py "$ARCH96"
node replay.mjs "$OUT/on/coach" "$ARCH96" "$OUT/replayed.json"
OPENBLAS_NUM_THREADS=1 python3 -B vertex.py "$OUT/on/coach" "$ARCH96" "$OUT/vertices.json" "$OUT/raster.json"
```

复测整场时先确认没有其它浏览器，按本次固定版本 Chromium 路径和 UTC 截止秒数运行守卫。完整三轮预案为 compare.mjs 的默认模式，时限不足时会缩短视角表。本次首轮中断后使用的恢复模式为 after-original-stop。analyze.py、negative.py 对应完整 B、A2 成对日志，只有这两份完整日志存在时才适用。中止前缀和短轮使用 original.py 及 quick-check.py，各自都不补齐遗失帧。

```sh
WS_STOP_AT="$STOP_EPOCH" python3 -B guard.py "$OUT" comparison "$CHROMIUM_BIN" "$PWD/compare.mjs" "$SRC69/original/runner" "$OUT/on/runner" "$OUT/comparison"
```

无需游戏的数字复核只需 Python 3.10 以上和标准库。不要用 -O 禁用断言。复核通过表示收据自洽，不能恢复已丢失的像素。用自带的 SHA256SUMS 验证归档文件完整性。

```sh
sha256sum -c SHA256SUMS
python3 -B audit.py
```

原 69 没有安装此实验。复测后直接回到原启动器即可。若已应用隔离补丁，可不设 VITE_WS_PRIVATE_P0_TOWER98 重新构建，或用 git apply --unidiff-zero -R 移除 tower98.patch 后重新构建。对原版本的两个回退方式均已实建验证。保留正式图、B25、G、双挡架、NO-GO 新轨 0 米、main、develop、PR 1–6、实际 70% 和额外 61 的冻结状态。未碰 Windows、硬件 GPU、安卓真机或 APK。没有真实玩家从草原进入井筒、载人升降或全图通行证明。
