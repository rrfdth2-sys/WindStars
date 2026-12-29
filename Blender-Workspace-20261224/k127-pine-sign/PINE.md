# 松岭南站 · 站牌上部木檐与矿灯

以 127K Four 的原世界、联运线路和松岭南站既有站牌为基准。仅在隔离工程中测试可拆卸的视觉构件，保留原文字、牌板、乘降面和全部轨道。运行时准入、美术签核为 HOLD，正式试走及真机为 NOT RUN。

## 原生工坊测绘

使用 Four 的 M02 工坊模块离线加载两份原配方。buildShaftLeads 从原区间和原测绘清单分别生成并比对结果，registerShaftCorridor 与 compileM02ThroughService 在内存中编译联运线路和站序。buildTransferSite 读取银岭换乘站原车辆与道岔参数，作为邻近净空基准。核对完毕即回滚这份临时索引，校验回滚指纹。运行过程中不启动浏览器，原始文件只读。

松岭南站在联运中排在潮汐矿站之后。单取银岭区间的首站会使站牌落在相反的一端。工具提取已核对的原始站牌视觉构造段，使用联运站序、原 railFrame、原站台中心和原方向。云端 CPU 画布以现有 Noto CJK 粗体代替无法显示中文的系统默认字体。保留原代码的站名、颜色、字级、版式和画布尺寸，未替换游戏字库。

原站台由 mountM02Earthwork 在独立测试内存中生成，牌柱底部九处同时经过原三角面与原 Rapier 站台碰撞面射线校验。最大接触偏差小于 0.001 毫米。核验结果见 [原站位回执](checks/pine-native.json)。仅在私有目录保留几何、贴图及世界坐标。

## 构件与批处理

在 [pine-recipe.json](tools/pine-recipe.json) 中选择双暖灯或单青灯。两项方案占用同一站牌，任一时刻只挂一个方案和一个距离层级。低处木榫和饰带限制在原牌柱水平投影内，原文字平面不动。最低横向构件高 2.247 米。上梁分别承托一盏或两盏原 V2 矿灯。矿灯支承由 mineLanternBatch 向真实搁板表面投射，每个灯座保留原脚和立杆。跨越原生成器的分区边界时独立解析每批支脚。

R4 来源为同仓库提交 4cfd6b508d817cddd16d029c3b2b446082b1d26c 的 src/preview/m03-surface-style.local.ts。工具从已核对的「栖灯驿」源码执行原卷脊网格和脊线构造段，按站牌比例缩放并补上底面。近景保留双层卷脊与立体护条，远景取原曲线的子集。色值来自原 R4 调色板和 V2 灯具。离线材质采用可编辑的近似着色，未复制整套游戏着色器。

两份 M02 原生配方不添加字段。pine-recipe 是单独的预览参数文件，按照现有工坊宿主执行原生建构后才生成上装。pine-attach.mjs 只为原始名称、牌柱尺寸和世界变换吻合的挂点打开一个新的临时实例组，需要显式传入 reviewOnly 和正确文件摘要。release 只移除该组并释放关联资源。默认 Studio 和运行时未安装、未注册此模板。

离线测量使用原上下车的八段胶囊包络、站台中心半径、进站步道、车辆和道岔位置。按不大于 0.025 米的步长在七条相关线路上采样，使用水平分离轴计算保守间距。测量涵盖站台附近的正线、上部接入线和换乘站五条原线路。静态检验不授予列车运行许可。详细数字见 [离线组装回执](checks/pine-build.json)。

## 美术使用

解压私有包，直接打开根目录的 WindStars-Pine-South.blend。已在 Blender 4.3.2 验证。无需启用脚本或连接游戏。默认视图是双暖灯近景，切换材质预览可查看灯芯和站名。View | Station、View | Lanterns、View | Approach 分别用于正面、灯架局部和站台复核。两张 Preview 预览使用临时日光和环境光，工程内不保存灯光。

- 每次只显示一个 Pine 集合。先关闭当前集合的显示器和相机图标，再开启所选集合。近远景采用同一挂点。近景双灯 2,228 个三角面，远景 460。单灯近景 2,084，远景 352。
- 共享木构网格和材质可统一调整。只改一件时请先将对应网格或材质设为单用户。编辑前另存副本，改形后原验收记录不再适用。
- 00 为原挂点和审阅相机。01 保留原站牌与嵌入的站名图像。02、03 为原站台和局部正线参照，均不导出。游戏坐标 (X,Y,Z) 映射为 Blender (X,−Z,Y)，每单位一米。
- 01a 保留原柱，默认隐藏。原柱前表面比站名文字面突出 14 毫米，在中线遮字。01b 是只调整柱顶榫口的独立美术副本。原板面、站名和位置保持不动。沿原牌正面向文字面发出的 12 条射线在 01a 先碰柱，在 01b 全部先碰文字面。对比时先关 01b 再开 01a。
- GLB 只含新上装，局部原点在原站牌挂点，+Y 向上。不含 01b 和原地图。将上装独自套到未开槽的原柱仍会保留原有遮字。私有包中保留整套展示副本，可对照修改。不要将对照物另行叠加到地图。

## 在隔离目录重建

随包的 SHA256SUMS 可在解压目录用 `sha256sum -c SHA256SUMS` 检查。以下示例在 Linux 执行，每轮使用新的空目录，禁止直接在正式宿主内写入。私有包包含全部 Blender 输入和工具，预先解压后从包根目录运行。只需 Blender 自带的 Python 与 glTF 插件。命令按顺序启动独立进程。只想编辑时可以跳过重建。

```sh
set -eu
export WS_PINE_INPUT="$PWD/Forge"
export WS_JOB="$(mktemp -d)"
for step in build reopen glb; do
    blender --background --factory-startup --disable-autoexec --threads 1 \
      --python-exit-code 1 --python tools/pine-blender.py -- "$step" Pine
done
```

可选的 views 阶段在同一目录用 CPU 重建两张审阅图。无需浏览器。每个输出仅允许创建一次。Blender 不同进程保存的二进制文件可能有不同摘要，重建时以部件、拓扑、材质、坐标、接触和源几何摘要交叉核验。

## 由原生 Forge 重新编译

需有许可的 Four 源码及其原项目依赖。验证使用 Node 24、Vite、TypeScript、Three.js、Rapier 和 @napi-rs/canvas。将 WS_FOUR 指向 Four 中含 studio 和 src 的工程根目录，WS_R4 指向上述 R4 文件，WS_FIELD 指向原 field-habitat-v1/districts.json。均采用绝对路径。工具按 [源文件摘要](tools/pine-pins.json) 只读核查，缺件或版本不符即停。WS_CJK 可指向已有的 Noto Sans CJK 粗体字体。包内只有站名栅格贴图，不含字体或完整游戏。

```sh
set -eu
unset WS_PINE_INPUT
export WS_JOB="$(mktemp -d)"
node --v8-pool-size=1 tools/pine-native.mjs
node --v8-pool-size=1 tools/pine-build.mjs tools/pine-recipe.json
for step in build reopen glb; do
    blender --background --factory-startup --disable-autoexec --threads 1 \
      --python-exit-code 1 --python tools/pine-blender.py -- "$step" Pine
done
node --v8-pool-size=1 tools/pine-roundtrip.mjs Pine
```

每轮可填写 1 到 4 个独立 key。每项生成 near 和 far 两套。lanterns 取 1 或 2，warm 取布尔值，灯体 scale 为 0.72 至 0.87。搁板宽 sillM 单灯 1.00 至 1.24 米，双灯 1.14 至 1.24 米。檐宽 eaveM 至少比搁板多 0.22 米，最多 1.60 米。参数合规后仍需通过实物承托和净空检查。禁止在原 M02 文件加入这些参数。

在独立、无父变换的 Three.js 审阅场景里，传入原生编译得到的 sign、pine-geometry.json 的字节和已核对的回执摘要。可先用 makeReviewBackdrop(T, sign) 取得审阅柱和牌面的 copy。上装调用 openPineStudy(T, sign, bytes, {key:'twin', lod:'near', sha256:proof.geometrySHA256, reviewOnly:true})，等待返回后添加其 group。场景中保留一组副本即可。退出时分别执行两个句柄的 release()。默认入口和正式资产目录均不接入。

## 验收边界

[Blender 重开](checks/pine-reopen.json) 逐件核对编辑性、贴图内嵌、坐标和三角面接触链。瓦檐使用局部平滑分组以把自定义法线的角误差控制在 0.1° 以内，保留原位置、UV 与三角面。[导出回读](checks/pine-roundtrip.json) 在独立重编译的原挂点验证四个文件的世界位置、颜色、UV、材质与几何共享。[面序复核](checks/pine-topology.json) 逐面核对绕序、重复次数和法线方向。浏览器、正式游戏试走、真机均未执行。美术批准和正式接入继续待审。未新增运行时碰撞、实时点灯、轨道和存档写入。原双挡架未改，未构建 APK。
