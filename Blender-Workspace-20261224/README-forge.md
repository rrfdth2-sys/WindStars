# Forge 与 Blender 的隔离批量制作

## 现有成果

`blends/02_Forge_E09.blend` 中有 15 件已获 E09 准入的模型和楼阁的远近两级。展示架只移动实例。原点集合保留模型真实局部坐标。材质、顶点色、贴图与网格可编辑，浏览器按本文件筛选集合资产。原始资产和压缩视图解码件分别保存在 originals、private，导出在 exports。

`blends/03_Forge_Batches.blend` 有两张独立场景，右上方的场景菜单可切换。每组内部共用网格。两套完整的工坊项目位于 `forge/supply-pair.project.json` 和 `forge/supply-trio.project.json`，均可作为现有 Studio 的 schema 2 工程读取。对应的同名 GLB 是这两组物件装配，保持原世界坐标。两个项目的地形、道路和建筑与原栖灯谷配方逐项一致。

## 复用

1. 在已有本机独立候选的根目录旁放置专用目录。先执行 prepare、character、roundtrip，再执行 forge-host、assets 和 forge-batch。读写范围见主说明。
2. 用工具目录内的 `variants.json` 作样本，另存为 `tools/your-batch.json`。新批次使用独立小写英文 ID。运行 `node tools/forge-batch.mjs your-batch.json`。脚本生成隔离的 schema 2 工程、装配 GLB 和逐件矩阵清单。名称相同的生成物属于可再生中间件，自己的编辑版请另存。
3. 首个验证的装配配方复用栖灯谷 jade-props 的三个已测锚点。每批允许 1–3 件 Prop_Crate，统一比例 0.65–0.95，绕 Y 轴 −180° 至 180°。每组最多 24 批。这是此试验的范围。其他自动装配按对应模板单独复核。不要把角色作为静态设施准入。
4. 再运行 `node tools/forge-physics.mjs`。它在进程内使用项目原生试走接口加载这次工程，调用真实 Physics、world/scenery 和导出的模型。检查实例、箱顶碰撞、相邻地形。结果留在 checks。它不访问用户浏览器或用户存档。
5. `node tools/character-template.mjs` 执行已有 Character、mapRotations、SwordMount 和 PowerGrip 的独立检查。角色模板共用网格，骨骼各自独立，按 GLB 动作名和时间取样。它不创建站位、技能或行为状态。手部转动分层调用项目原有接口。剑归鞘和拔出仅测两个数学端点。

## 验收边界

- `private/catalog.json` 的条目来自现有只读注册表，记录当前打包哈希、原资源哈希、版本、素材 ID、来源、许可、可用图层、实测尺寸、材质、LOD、原点和碰撞意图。源代码接口固定在 checks/catalog.json。每次运行先后检查 973 个文件。
- Forge 编译、登记、分布、预制组、验证均来自原模块。Vite 只在专用目录使用缓存。Rapier 使用依赖包已提供的 ESM 入口。离线 Three.js 通过项目自带的 PNG/JPEG 解码加载嵌入图片。场景模块需要的 2D 画布调用仅记录指令。
- 在签入候选模型中，删除 Blender 自动加的重名材质数字后缀以匹配原树冠着色器。核对每个图像绑定。木材粗糙度图重新打包后有效的 G 通道逐像素一致，金属度系数为零。Fern_1 原始 GLB 的声明包围框过大，使用真实顶点实测并与现有注册表核对。远景楼阁只测该层索引引用的顶点。
- 两批的 15 条 Rapier 射线只验证箱顶和附近承托地面。工坊的 RAPIER_REQUIRED、RIDE_REQUIRED 和 ART_REVIEW 提示保留。全域走行、完整乘坐、灯光表现与正式准入需单独验收。没有改写正式资源、发布地图或签发安装包。
