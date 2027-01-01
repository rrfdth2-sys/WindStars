# 877 静态提交复核

## 只用本目录重算

在本目录执行以下命令。Python 仅依赖标准库，无游戏、GPU、原素材或设备要求。两条命令均只读。

```bash
sha256sum --quiet -c SHA256SUMS
python3 -B verify.py
```

[verify.py](verify.py) 按 [inputs.json](inputs.json) 的顺序拼合 Base64 分片，解压 XZ，核字节数和 SHA-256，再计算 [owners.csv](owners.csv)、[passes.csv](passes.csv)、[bench.csv](bench.csv) 和 [summary.json](summary.json)，逐字节对照。lists.json 是去掉对象名、层级文本、附加标签和精确物件坐标后的有序记录，未改变逐条命令。保留几何摘要、会话内标识、16 米格等价编号、目标洞深分段、受控观察相机与空档路线。trial.json 直接保留检查进程的原始结果。没有模型、贴图、真实存档或录屏。

- `records[stage]` 每条依次是通道，对象 ID，源材质 ID 和观察状态号，派发材质 ID 和观察状态号，几何 ID，材质组号，起点，计数，实例数，三角面，世界矩阵等价编号，平移相对首次记录是否改变。实例数已乘入三角面。点和线也计一次调用，三角面为零。没有将其视为空网格。不同通道分开统计。
- `meta` 记录对象首次派发时所在场景根的首次挂载来源、父级编号、材质和网格类型、LOD、动态标记、钩子、层、阴影等。原构造调用锚点在 [census.mjs](census.mjs)，只在内存中挂只读观察。既有 48 米颜色烘焙后的根归 bake48，无法从成品回推每一小块原建筑。未挂到明确来源的根保留 late。按 m02、p0-59 识别的后挂铁路根单列 late-rail，调色单列 grade。rail-ridge 和 rail-lab 指 `m02.ridge-tide`、`m02.ridge-tide.exchange.physical-lab`。
- `mats[id.state]` 依次记录类型、面向、透明、alphaTest 开启、alphaHash、深度测试及写入、混合、模板、偏移、线框、贴图、顶点色、颜色、透明度、版本、脱敏名称、平面着色及两种自定义着色器标志。状态号标识本轮观测字段组合，无法代表每个着色器内部状态或 Uniform。阴影派发材质与源材质分开。
- `owners.csv` 每个机位按来源分行。objects 去重，其余列以提交为单位。动态标签、观测到矩阵变化的 varyPose、LOD 等特征可重叠。opaqueScreen 只收普通单材质、正手变换、开启视锥、前面、不透明、深度测试及写入、正常混合、无特殊钩子、无动态或 LOD 祖先且观察矩阵不变的对象。按通道、源与派发材质及状态、投影和接影、层、顺序值、拓扑、父级分组，各组减去一次得到 sameParentOverlap。再加入 16 米立方格得到 same16mCellOverlap。两个指标互不相加，均未批准自动合并。
- `trial.json` 的 acks 包含每个通道的逐件 ID、命中及顺序摘要和间接纹理版本变化。A/B/A 对照只切换该固定姿态的可见提交分组，第三次 A 与第一次 A 必须完全相等。B 用 r180 的 BatchedMesh、原版索引和非索引 WebGLBufferRenderer 生成命令，multiDraw 接收端仅计数。无上下文，无法探测扩展、编译着色器或测驱动。未计入任何假想 GPU 节约。
- 试件的 84 个槽先逐项核对源几何、实际材质对象、变换、投影和接影属性，再把间接序号展开映回原件核对集合。expanded 摘要引用原件世界矩阵。入槽矩阵另逐项与 Math.fround(原矩阵) 对比。不能把 expanded 一致理解为着色器浮点结果一致。不透明次序变化见 sameMemberOrder 和 sameFullOrder。其余对象间相对顺序和透明列表另核。两轮宿主均提示加载了多份 Three，原因是游戏使用编译内置库，命令核对使用独立的锁定 r180 模块。未消除实现或跨库差异。
- B 额外几何数组 26,496 B、矩阵纹理 7,424 B、间接纹理 408 B、指令数组 672 B。以上是各对象引用的缓冲区容量，勿与瞬时进程内存增加相加。summary.changes 每条为机位、渲染段、间接纹理版本增长次数、按每次完整数据区折算的字节。洞内落点有 4 次、折算 212 B。驱动是否实际上传及传输量均未测。
- 时间只覆盖遍历、视锥、排序、阴影列表和 JS 命令生成。A/B/A 核验与一组预热后，再按 ABBA、BAAB 交替三轮。每次复用固定姿态，不额外推进模拟。计时段不做摘要。线程毫秒取 Node 的 process.threadCpuUsage，墙钟取 performance.now，按各自时钟记录。主画面和倒影在不同时间段采样，不能组成实测帧时间。场景构造发生在第 48 步前，试件在第 48 步首次对照前才创建，两个进程的 boot 和 maxRSS 不可当作 A/B 启动和常驻差。
- 参照 [原 877 WebGL 日志](../p0-877-journal-straight-20270101/dock.jsonl.gz.b64) 中同一稳定包第 48、54 步，位置、动画、提交、面数、碰撞和激活相符。另列 [空间树的历史实绘](../p0-877-ranges-play-20270101/browser.csv) 为跨版本旁证。同号可比步的第 103 步，本轮原版列表 1,309 / 2,833,162，另一版浏览器 1,307 / 2,833,138。没有从两个版本的日志推导帧率、像素、物理等效或因果。七个取样点仅能交叉核对原有总量，洞穴试件 B 未做 WebGL。

## 在有授权的开发环境重建观测

复用[原 877 恢复说明](../p0-877-journal-straight-20270101/REPLAY.zh-CN.md)的 MERGED 目录与原 70 项公共资源目录 ART。APP 为 MERGED 下的原可玩目录。仅在空白检查路径再现，禁止将输出指向玩家目录。S 为当前工作目录，H、HELPERS 和 OUT 指向三个新目录，BASE 为带原依赖的工作副本，宿主 Node v24.24.0，Three r180，@napi-rs/canvas 0.1.100。原三维列表可取[已校验 lists.mjs](../p0-876-unified-source-20270101/lists.mjs)。ENV 指向 [aac67d8 原 env.mjs](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)。下列两处替换仅将宿主指到原版资源根及固定 CSS，不改产品。

```bash
set -eu
umask 077
S="$PWD"
APP="$MERGED/WindStars-Journal-Straight-20270101"
mkdir "$H" "$HELPERS" "$OUT"
mkdir "$H/original" "$H/trial"
python3 -B - "$ENV" "$HELPERS/env.mjs" <<'PY'
import hashlib,sys
from pathlib import Path
data=Path(sys.argv[1]).read_bytes()
for a,b in [(b"const root=join(dir,'web')",b"const root=resolve(process.argv[6],'web')"),(b'assets/index-7VF0IE2q.css',b'assets/index-DEWQLl1Z.css')]:
 assert data.count(a)==1
 data=data.replace(a,b)
assert hashlib.sha256(data).hexdigest()=='9f70e312b833e681e4a7a699cb58ed2420f87554b2246d67e9f26617a2d58fc3'
with Path(sys.argv[2]).open('xb')as f:f.write(data)
PY
cp "$S/../p0-876-unified-source-20270101/lists.mjs" "$HELPERS/lists.mjs"
python3 -B "$S/../p0-877-journal-straight-20270101/dom.py" "$APP/web/index.html" "$H/dom.json"
export HOME="$H" TMPDIR="$H" NODE_PATH="$BASE/node_modules" LANG=C.UTF-8
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
node "$APP/play.mjs" --verify
timeout 165s node --max-old-space-size=3000 --v8-pool-size=1 "$S/census.mjs" "$H" "$BASE/node_modules/three" "$HELPERS" "$H/original" "$APP" > "$H/original/trace.log" 2>&1
timeout 165s node --max-old-space-size=3000 --v8-pool-size=1 "$S/bench.mjs" "$H" "$BASE/node_modules/three" "$HELPERS" "$H/trial" "$APP" > "$H/trial/trace.log" 2>&1
python3 -B "$S/archive.py" "$H" "$MERGED" "$ART" "$OUT"
cp "$S/verify.py" "$OUT/verify.py"
python3 -B "$OUT/verify.py" --create
```

本地新观测使用 --create，已有归档可直接用首节命令复核。新计时的日志、位置及版本偏差须另行解释，不能覆盖本次证据。若需回退，只要使用原启动器，不载入独立 QA 模块。试件未写入游戏文件、配置或存档。
