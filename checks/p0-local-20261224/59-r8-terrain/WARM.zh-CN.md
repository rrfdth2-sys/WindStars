# P0-59 选配 · 首次转镜的程序链接

**独立实验，默认关闭，候选真机 NOT RUN。** 主批次补丁不依赖这项改动。这里验证的是提前发出链接、保留原始错误检查，尚不能确认真实窗口下的卡顿改善。

## 为何不关日志

[RX 7700S 原版记录](https://github.com/rrfdth2-sys/WindStars/blob/80c3859943f4cb6718c011e088c966b19fa95d28/checks/p0-local-20261224/57.1-rx7700s-extra-20261226/README.zh-CN.md)的 57.1 首圈提交 4,796.9 ms，18 次程序日志调用合计 4,369.5 ms，GC 9.552 ms，第二圈同处无日志查询、提交 147.1 ms。它采用 12 点鼠标拖动，第三处向右 195 像素。下方的合成转角与之不同。

实际依赖为 Three r180。WebGLRenderer.js 第 153–159 行默认保持 debug.checkShaderErrors=true。setProgram 第 2359 行需要 program.getUniforms()。WebGLProgram.js 第 918–1056 行的 onFirstUse 在缓存未建立时读取程序和两个着色器日志，随后检查 LINK_STATUS 并报告错误，然后建立 uniform 与 attribute 缓存。直接删掉日志有转移同步等待的风险，还会损失诊断。r180 的 compileAsync 先调用 compile，再轮询当前程序 isReady。缺少 KHR_parallel_shader_compile 时，isReady 初值即为真，10 ms 定时器不能证明完成。本次 SwiftShader 没有该扩展。

[独立模块](p0-warm59.ts)只选择冷转探针中出现的少量地表植物、建筑、院落和基地材质，最多 24 个不同原材质。给临时遍历列表提供原始叶节点的引用，保留实例和材质特征，不修改原父子关系。第三帧后若仍在 Q1 地表范围，挂一次性回调。在下一次正常反射和主画面各自绘制完成后，趁目标和灯光条件仍正确调用 renderer.compile(list, camera, scene)，不等完成、不创建额外画面、不切换目标。首次真实使用仍走原检查，主画面后恢复 renderer.render。没有重写 WebGL API、调试开关、Three 源码和错误回调。计时代码只存在于离线探针。

## 单进程内冷暖和两次启动对照

关闭区域合批，分别在两个独立离线进程上冻结第 3 帧，试验进程先运行预提交，两边都依次观察静止、复看、右转 1.12 rad、再看。每次在提交计时后读回三张完整缓冲。详见 [warm.json](warm.json)，timing 依次为阶段、提交区间、读回区间，单位毫秒。

| 指标 | 原版 | 预提交 |
|---|---:|---:|
| 静止提前 linkProgram | 0 | 24 |
| 提前阶段程序日志 | 0 | 0 |
| 右转首次新增链接，反射 + 主画面 | 13 + 13 | 1 + 1 |
| 右转首次程序 / 着色器日志调用 | 26 / 52 | 26 / 52 |
| 右转首次程序日志累计 ms | 1876.1 | 469.7 |
| 右转首次提交区间 ms | 2247.4 | 822.1 |
| 同角度重访提交区间 ms | 113.6 | 102.4 |
| 右转两次的绘制量 | 14697 / 4473502 | 14697 / 4473502 |

反射和主相机各选 12 个材质，提前发出链接各花 19.3 ms、20.7 ms，静止提交区间 91.3→135.9 ms。首个静止读回耗时 24,318.1 与 22,716.0 ms，随后复看读回又约 6 秒，留出了大量预热时间。没有单独测出驱动、排队、编译和链接时间。不得用该试验估算实机 FPS、启动收益或宣称非阻塞已验证。

两边各自的右转首次与重访，主画面、反射及阴影均为零像素差异。独立进程间的三份哈希都不同，初始反射相差 1 次绘制和 590 个三角形，因此不主张两次启动逐像素一致，也未取得区域和预热同时开启的实机证据。实际异常着色器未注入，保留原失效报告路径依据是源码和真实日志调用数。优先在用户专用硬件按同档同路线比较交互前延迟、首圈和第二圈，保留全部原图像与错误审查。

## 复核与撤回

```sh
node review-warm.mjs
node warm-overlay.mjs "$SRC" > "$OUT/P0-59-warm.patch"
node warmcheck.mjs "$SRC" "$WEB" "$R8_CHECKS" "$OUT/warm-base.json" base
node warmcheck.mjs "$SRC" "$WEB" "$R8_CHECKS" "$OUT/warm-on.json" warm
node review-warm.mjs "$OUT/warm-base.json" "$OUT/warm-on.json"
```

使用与[主说明](README.zh-CN.md)相同的未改 57.1 输入。差分 SHA-256 为 `f21a9bffe33ac21d274002768c4acc59f9e2a9e4508c7a065d76e7f0f106bcb0`。独立虚拟类型检查 329 个根文件通过，两个差分已在单宿主临时副本叠加后分别反向撤回。只有 `VITE_WS_PRIVATE_P0_WARM59=1` 才启用，移除变量重新构建即关闭，也可用 git apply --reverse 单独撤销。输入摘要及开关由未来候选另外登记。
