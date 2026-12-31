# 校验与独立恢复

## 公开记录

在本分支的当前检查目录运行。使用 Python 3.12，保留父级已有的 p0-render-870-20261231 记录，开启断言。

~~~sh
sha256sum -c SHA256SUMS
python3 -B verify.py
~~~

[verify.py](verify.py) 对照父提交 f3bc215a0d8bfcad926f110547d5454e7d84defa 的批次、原始顶点端点证据和通道计数。公开数据可核对逐批判定、计数、判定变化、回退和运行边界。完整对象序列与原始几何保留在私有恢复输入中。

- [events.csv](events.csv) 每行是一轮累计绘制。序号 0 为初次渲染，序号 1–36 是 100 毫秒受控输入回调。A、B 各自记录调用和面数，candidates 仅计本轮已识别树木，kept 包括默认回退，default 是其子集。没有从这些数推算墙钟。
- [views.json](views.json) 每个通道先 A 后 B，每侧依次为绘制次数、三角面、提交过的对象数。all 对对象跨通道去重。poses 为相机和平面列表摘要，commands 对 B 的同次输入和预期、实际保留序列分别取 SHA-256。normalizedExpected 与 normalizedActual 取自两进程规范化后的有序多重集合。其他对象排序差异另列。
- [decisions.csv](decisions.csv) 正号为整批不提交，负号为保留。绝对值 1、2、3 分别指主画面、倒影、阴影。preIndex 与 keptIndex 是当帧有效绘制列表中从零开始的下标，省下的绘制没有 keptIndex。minimumSeparationMm 是原批次内各实例最佳分离平面外距中的最小值，向下取整到毫米。实际比较使用未量化值。顶点检验计入叶片风摆正、负两端。
- [rail.json](rail.json) 的 slot 只记录该次运行中的几何和材质编号。匿名构件不可仅凭这个编号跨进程识别。names 是排序后的末级名称序列摘要。
- [guards.json](guards.json) 的每条记录为场景、判定、原始函数调用次数。0 表示保护回退，null 表示晚到未登记对象或试件已卸载。该用例组独立于原生游戏路线。
- [lease.json](lease.json) 为独占渲染锁的一次真实申请回执。退出码 73，未启动浏览器，不轮询。没有实绘采样。

## 恢复两套原始输入

[独立回读摘要](restore.json)已去除私有位置。两个 ZIP 都只保存于私有空间。第一个是既有 454818c 离线包，第二个包含上一阶段的完整源码、原始 A 与本次 B、原生与 Web 夹具、启动器差异和全部复核脚本。原包依赖按文件名和 SHA-256 匹配，不重复存储。没有携带浏览器配置、玩家档或密钥。

| 归档 | 字节 | SHA-256 |
|---|---:|---|
| WindStars-Mirror-K-454818c-Offline-Private-20261231.zip | 94,851,558 | `49791cb44e4caf10076cda719913d0028e0a5cfb2ac4c8882a568aec813f823f` |
| WindStars-454818c-NearTree-870-HOLD-Private-20261231.zip | 6,613,835 | `e02e595d4aafd6d86c48f33ff6cf325abac98bdb00261c28843038ea59b33700` |

在新的私有目录解压两包。KIT 为含 bundle.json 的目录，BASEZIP 指向第一个原 ZIP，PACK 指向第二个解压目录，NEW 是尚不存在的输出目录。建议四个位置都使用绝对路径。Linux x64，Node 24.24.0。

~~~sh
set -eu
umask 077
cd "$PACK/checks/p0-near-tree-870-20261231"
python3 -B pack.py verify "$KIT" "$BASEZIP" "$NEW"
~~~

从保存的文件版本回读后已在新目录执行。核对原包 5,984 项和其中 3,234 个依赖文件、870 项窗座源码、两个 101 项 Web 清单、原启动器和实测四份汇总文件。122 件入口与资源中的 95 件来自原包，另 27 件来自本次快照。node play.mjs --verify 只进行原入口校验。恢复过程重新跑了原 GLB 的 48 项边界夹具，重新解析原始 A 和 B 列表，与首次本地恢复的回执逐字节一致。没有再次跑游戏或启动浏览器。

## 如需另行采样

原生运行入口沿用原版 CPU 宿主和随包 r180 的分派逻辑。该流程需要全新输出文件，以下命令从上面的检查目录运行。

~~~sh
export NODE_PATH="$KIT/node_modules"
nice -n 10 taskset -c 7 node --v8-pool-size=1 drive.mjs "$NEW/original/A" "$KIT/node_modules/three" "$NEW/fresh.json"
mkdir "$NEW/compare"
python3 -B reduce.py "$NEW/prior/raw/raw2.json" "$NEW/fresh.json" "$NEW/compare"
~~~

不同进程的 Three 临时编号和摘要可能变化，不能要求新捕获与已存 B 的字节完全相同。上述原生重放只比较有效提交，不作 GPU 计时。启用试件的唯一挂载点在 [drive.mjs](drive.mjs) 和等待验证的 [probe.mjs](probe.mjs)。不调用 enable 即使用原始提交，调用 disable 恢复原方法。无产品文件引用它们。

[once.py](once.py) 只在另行安排并能取得独占锁、可用内存与磁盘满足条件时使用。需要与回执同摘要的云端 Chromium。本次没有执行以下浏览器主体。预定夹具只在一次新建的离线触控上下文中运行原 play.mjs 的 openWorld 高档入口，通过 Three 开发观察事件取得渲染器，使用星图地标按钮进行位置切换。每个可用通道独立做同一帧 A1、B、A2 的像素比较，主光源与调色随主场景一起重绘。反射先在原目标上独立对照，再以最后一张反射贴图供主场景比较。计时另用自然回调，每侧三个短样本，只能用于初筛。预定数据尚不存在，挂载与读回兼容性同样待验。

~~~sh
python3 -B once.py "$PACK/seat" "$CHROMIUM" "$NEW/app" "$NEW/web-new"
~~~

上述 Web 重绘会增加该观测帧的渲染统计。静止像素和原生提交的通过不能替代连续转镜、快速切入、换级、实机和净耗时验收。
