# 在隔离的 R20 副本复查

检查根与源码根分开。检查根包含本分支的 `checks/m03-rail-vein/`、`private/`，以及用户持有的原始包内 `source/` 和 `inputs/`。另外把包内原始 `source/` 解出一份名为 `reference/` 的干净构建对照。包与源文件哈希见 `survey.json`，私有实物不进 Git。使用锁定依赖和 Node 24，在检查根、两个源码根都能解析相同版本的 three、esbuild、Rapier、Vite、TypeScript 和 Playwright。检查目录的脚本从父级查找依赖。

只对 `source/` 使用本分支的两份 M03 测试宿主，来源及原始勘测方法见 `SURVEY.md`。第一次运行前从原始包保留 `private/original/src/cartography/rock-finish.ts`。旧路线回执可直接把已提交的 `route-original.json` 复制到空的 `private/`，不需要重走旧版。若要重新采样旧版，先在未应用补丁的源上运行 `walk.mjs`。所有回执使用新建写入，复验时在另一份检查根中仅放入脚本和需要的对照数据。保留仓库原件用于核对。

## 接入检查

在检查根执行以下命令。先把 `M03_BROWSER` 指向已获准的云端临时 Chromium，具备 WebGL2 与 SwiftShader。浏览器只拦截内存中的应用页面和固定离线资源，不用个人配置、存档或网络资源。

```sh
D=checks/m03-rail-vein
mkdir -p private/original/src/cartography
cp -n reference/src/cartography/rock-finish.ts private/original/src/cartography/
cp -n "$D/route-original.json" private/
(cd source && git apply --check "../$D/runtime.patch" && git apply "../$D/runtime.patch")
node "$D/prepare.mjs"
export M03_INPUTS="$PWD/inputs"
(cd source && node ../node_modules/typescript/bin/tsc --noEmit --incremental false)
(cd source && node "../$D/geometry.mjs" ../private/geo.json)
node "$D/web.mjs" private/frames
```

`geometry.mjs` 读取实际灯位、实体矿壳、原材质及原矿廊，再验位置错配、旧柱缺失、旧灯缺失和重复挂接保护。Web 夹具复用原 HTML 中的画布及 `mountM02Landscape`，用测试入口代替整套 `main.ts` 的启动循环，不代表主菜单、角色或触屏验收。预热一帧，三个视角各做一对 OFF/ON，最后立即转回，共八帧。驱动差异会影响像素与用时，只比较同次运行的视角与结果。

要重建 `assembly.json` 等回执，在另一份只含脚本的检查根准备好上述 `private/original`、两份 M02 铁路测绘文件、以及本轮几何和截图输出。下文生产构建完成后，运行 `node checks/m03-rail-vein/pack.mjs private/geo.json private/frames private/builds`。该脚本生成新补丁和回执，绝不覆盖已有文件。不要把应用过补丁的副本作为原始输入。

## 三服务对照与最终版单线回程

```sh
(cd source && node "../$D/seam.mjs")
(cd source && node "../$D/replay.mjs" ../private/route-on.json)
```

以上三服务路径曾用于第一次接入。复查历史三服务回执时使用 `3d26eca133da52578f7944ebcb5865a03082af8a` 的运行补丁，最终版本日常复验可直接跳至下面的单线命令。两个版本都不得复制到正式图。

`replay.mjs` 校验原脚本的 SHA256 后，派生仅改宿主与测量项的独立测试。原地固定步与摇杆速度保持不变。预期出现坡头离地一帧，最终严格断言返回 1。必须先看原始异常位置与回执，不能把任何非零退出当成预期。脚本先比对轨迹、停点、事件和车辆快照，再执行原来的全程落地断言。

```sh
node "$D/gates.mjs"
```

最终版只需以下单线复核。使用原始 `openTideShaft`、真实乘降处理器和既有三服务对照轨迹。仅装载本次涉及的铁路服务，省略地表设施、其余服务和站场。提前生成走法脚本不会启动三服务回放。

```sh
(cd source && node "../$D/replay.mjs" --prepare-only)
(cd source && node "../$D/service.mjs" ../private/route-tide.json)
```

单线脚本预期同样因原有接缝退出 1。收到同轨迹、同登车回执后，通过 `node checks/m03-rail-vein/tide-gates.mjs` 对照提交的三服务 `route-on.json`、原始 `route-original.json` 与最终 `geometry.json`。输出 `route-tide.json` 和 `tide-gates.json` 仍须新建，不得覆盖原件。

## 实际生产构建

```sh
node "$D/build.mjs" private/builds
```

三服务门禁脚本在只有脚本、`geometry.json` 和 `route-original.json` 的检查目录中生成三份新的步行回执。生产构建对照使用与原包 `Build-Preview.ps1` 一致的参数，顺序执行原始、默认 OFF、显式 ON 三次 `tools/m02-unified-web.mjs`。已有校验过的本轮原始对照时，可以在命令后加 `private/builds-a/clean`，脚本会重新核对清单和固定原始哈希后只构建 OFF、ON。仅在 `private/builds/` 产生构建与哈希，绝不启动整图压测、Android 打包或签发。
