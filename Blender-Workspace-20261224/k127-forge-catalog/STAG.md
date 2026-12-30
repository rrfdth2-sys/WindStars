# 溪风涧 · 芦汀见鹿

WindStars 内部审阅包，在现有离线工坊候选目录选择 `stag`。仅使用项目原创几何和颜色。请将整个包解压到新目录，原样保留 inputs 下的 ZIP。工具只在 review-jobs 下建新批次。未获准写入正式资产库、游戏或地图。

## 先打开工程

| 包内文件 | 用途 |
| --- | --- |
| `Example/Default/WindStars-Stag.blend` | 直接拖动时间轴，查看第 1 帧饮水到第 114 帧抬首。 |
| `Example/Pair/WindStars-Stag.blend` | 场景选择器切换 lift 第 65 帧、raised 第 114 帧。每个场景都有完整动作。 |
| `Example/Preview.png` | 从重开的默认工程临时并排取景，左为饮水、右为抬首。CPU 环境光预览，未写回相机或灯。 |
| 各示例的 `Recipes/` 和 `Export/` | 全批与单项参数、每个姿态各两份静态 GLB。只选所需档位，避免在同一点叠放。 |

用 Blender 4.3.2 打开，建议先另存。切换视图层 **01 近景** 和 **02 远景** 分别查看。远景层默认不参与渲染。鹿身下挂颈部，头和角跟随颈部。选中“颈 · 肩关节”或“鹿首 · 枕关节”调整旋转和关键帧。原动作采用刚性分件，保存为两个四元数动作、八条曲线，无蒙皮。两个场景共享网格、动作和材质。只改一个场景时先将相应数据复制为单用户。手改 .blend 不会自动写回配方。

场景单位为米。游戏坐标先减去场景自定义属性 `ws_origin_xyz_m`，再把 (X,Y,Z) 转成 Blender 的 (X,−Z,Y)。GLB 已还原到局部 Y 向上。需要核对世界位置时只加一次原点。四蹄保留原地表下沉 18 毫米，局部地面并非水平。示例只提取鹿，未收录整段河岸。

## 生成和回退

在解压根目录运行。实测 Linux、Python 3.12.16 标准库和 Blender 4.3.2。请让命令行可以找到 `blender`。可先用 `sha256sum -c SHA256SUMS` 校验全包。

```bash
python3 -I -B tools/catalog.py list stag
python3 -I -B tools/catalog.py verify --source inputs stag
python3 -I -B tools/catalog.py build --source inputs --mode blender --batch review-first stag
python3 -I -B tools/catalog.py build --source inputs --mode blender --batch review-pair --stag-variants tools/stag-example.json stag
python3 -I -B tools/catalog.py build --source inputs --mode blender --batch review-reuse --stag-variants Example/Pair/Recipes/raised.json stag
```

成功返回 0 后看 `review-jobs/批次号/receipt.json` 和同级 `stag/`。每批使用新的 review- 开头名称，后缀最长 30 位，以小写字母或数字起头，只含小写字母、数字和中划线。每次构建都会在第二个 Blender 进程重开项目并检验后导出。blender 模式使用核过摘要的离线采样，无需 Node 或网络。

要改姿态，复制 `tools/stag-example.json` 为新文件，仅修改 variants 中的 id、frame，再将其传给 --stag-variants。每批 1 至 4 项。id 用小写字母开头，后接小写字母、数字或中划线，总长不超过 20，批内唯一。保留名称 public、runtime、publish、release、registry、batch、studio 不可用。frame 是 1 至 114 的整数。省略 --stag-variants 并更换批次名即可回退到 drink 第 1 帧。不要改锁定清单。回退验收比较配方和两档 GLB 字节，.blend 有保存元数据。

## 原生复核

仅在已有授权 G04 依赖的环境使用。将 WS_FORGE 指向含 node_modules 的绝对路径。已测 Node 24、Three r180 和 TypeScript 5.9.3，核对 8 个宿主文件。缺失或版本不合时 native 模式停止。以下三批需使用未占用的批次号。

```bash
export WS_FORGE="/绝对路径/已有工坊目录"
python3 -I -B tools/catalog.py build --source inputs --mode native --batch review-stag-a stag
python3 -I -B tools/catalog.py build --source inputs --mode native --batch review-stag-b --stag-variants tools/stag-example.json stag
python3 -I -B tools/catalog.py build --source inputs --mode blender --batch review-stag-back stag
python3 -I -B tools/stag-check.py --source inputs review-stag-a review-stag-b review-stag-back
```

使用 ae73cb9 的 brook.patch 中的 brook-art.ts、brook-forge.json、原生记录，及 683f1c6 的 M04-D 绘制函数。原输入包附同版地表插值函数和局部采样点。原生模式直接运行 dressBrook、pose。为分离共用岸景，仅在内存导出 bank 与 body。逐项核验含岸景的 4 个原网格、16 组浮点流和原始步骤 190、255、304、437 的鼻、眼、鹿角标记与含岸景的近景世界顶点、颜色及权重联合摘要。详见 [检测记录](checks/catalog-stag.json)。

- 近景用原鹿身 388、颈 34、头和角 204 个三角形。远景用原 250 个三角形，所有参数下保持饮水。未加入新远景动作。
- 以 60 帧每秒调用原姿态函数，按原抬首时序取 114 帧。第 437 步再度饮水仅作对照。游戏根据玩家行为触发的离开、回落和故事逻辑未烘焙到动作里。
- 保留原 m04d/indigo-enamel 的双面设置、线性顶点颜色、法线和发光权重。Blender 节点 Ember 默认 0，可在材质视图检查。GLB 含 COLOR_0、NORMAL 与 _FIRE，使用通用双面材质，查看器可能忽略自定义权重。Blender 和 GLB 未复刻实时游戏光照及整套着色器。
- GLB 只导出所选帧。近景保留父子层级，完整动作留在 Blender。native 模式使用 Three.js GLTFLoader 读回几何流和姿态。离线模式不调用此加载器。
- 此入口用于批量复现原生绘制结果。图形 Studio 导入、正式发布、游戏试走及手机未执行，美术及准入待审。没有新增碰撞、实时灯、轨道或 APK。
