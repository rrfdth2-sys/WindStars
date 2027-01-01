# 入口、复查与复测

## 证据复核

本目录位于上一轮 [9b693874](https://github.com/rrfdth2-sys/WindStars/tree/9b69387468623d40dca0309fcd86be6299e8d4db/checks/p0-876-drybank-board-mounts-20270101) 之上。只读复核需要该目录内的 `build.json` 和 `raw.json.gz.b64`。Python 3.11 以上版本无需额外依赖。

```sh
python3 -B verify.py
python3 -B route.py
sha256sum --check SHA256SUMS
```

`locations.gz.b64` 单独记录 Node V8 的观测位置预检。只在已有 `scene.mjs` 宿主截取初始化部分，在不影响选点代码行列的后续位置用等宽的渲染器别名，构造完成后退出。另对场景副本的几何使用空 drawRange，确认同一套观测点能看到 216 次原查询。此负例中，空结果与未设置值可能比较相等，不能单独用相等性判断命中。复核必须同时看到完整输入摘要、六项 map 的逐项身份、真实 get 分支、无射线回退和五个初始隐藏的牌面。预检不参与 Web 结果或耗时。

## 启动方式

只用于手中已有完整 DryBank 876 和独立私有差量的授权环境。保留原目录。Node 24.24.0 已测试，依赖 Node 的 `module.registerHooks`。APP 指向包含 `play.mjs`、`runtime` 与 `web` 的原目录，DELTA 指向 9,553 字节的私有 JSON。两个路径均使用绝对路径。差量 SHA-256 为 `a520f31194cf2bab3d704835b53ab80ef7c6fda4fdfc04d66c1278da02dd1a7e`。无法匹配时停止，不换用其他构建。

以下三个命令只进行完整性检查，不开浏览器。

```sh
node board.mjs "$APP"
node board.mjs "$APP" --verify-boards "$DELTA"
node check.mjs "$APP" "$DELTA"
```

需要人工检查时，单独选择一个入口，先退出前一个窗口。原版和候选都走原启动器的高档设置，桌面版本使用系统已安装的浏览器。每次入口新建专用临时 profile，不访问原玩家档，不迁移存档。手动使用时系统临时目录可能保留此次测试数据。

```sh
node board.mjs "$APP" --stock
node board.mjs "$APP" --boards "$DELTA"
node witness.mjs "$APP" "$DELTA"
```

最后一条供检查运行时是否命中。命令窗口输出 HIT、ORIGINAL SEARCH 或 UNVERIFIED。前两条不装载浏览器观测点，单凭入口字节摘要不能确认真实设备取表成功。停止使用独立入口、重新打开原版启动器即可回退。切勿覆盖交付目录，也不要把候选叠加到其他补丁或重新打包的主模块上。

## 实测链与门禁

- `board.mjs` 先锁定原启动器、原 101 项 Web 清单及主模块。调用原 `validate` 核查浏览器运行库。在 Node 进程内加载特定摘要的启动器副本，仅更换测试档目录、在导航前提供可选观察回调，并在原逐项校验完成后调用 `serve`。附加入口本身的宿主源码也有单独摘要。原离线请求白名单、哈希校验及服务工作线程禁用全部保留。没有新设监听端口。
- 仅接收原始摘要、目标文件和编码均匹配的两处插入。验证目标摘要和逆序撤回后的逐字节原文。仅明确传入布尔 true 的内部路径启用候选。八个损坏、错配和重复应用反例必须失败。对全部 101 项模拟响应复算，开启前后只有一项字节不同。其余 100 项连同角色与地图资产维持原摘要。
- `probe.mjs` 只在观测模式安装不暂停的 V8 条件记录点。以实际浏览器反馈的脚本源码计算 SHA-256，命中表、原查询、选点结果和牌面构造用 User Timing 留证。原模块不插入计时代码。检查命中时同时要求输入键和原始字节数一致、六项属于当前定义对象且选择相同、五牌的姿态、法线、两种几何与材质和纹理参数与上轮原算法一致。纹理的字体栅格与实际显示须另看画面，不能由 JS 参数推断。
- `observe.mjs` 记录导航时钟、首个就绪属性变化、浏览器支持的长任务和长动画帧，以及被动输入事件和原有只读观察口。没有设置游戏时间、人物坐标、碰撞、成功标记或用户档。网页实际运行的逻辑仍可能在校验不匹配时保守回退。
- 游戏入口时序含软件 GPU、观测开销和浏览器调度。导航到就绪取 `performance.now()` 相对文档时间原点。最长主线程任务用 Long Tasks，长动画帧与其 blockingDuration 单列。第一次受信键入至地图 DOM 打开可观测，随后两个 rAF 是呈现机会估计。没有物理显示器出光时间。首个可信动作不计原启动器的自动画质设置。不能从这组数据推断 GPU 完成时间、设备 FPS，或比较真实 A/B 整体启动增益。

## 采样与独立交叉核验

`chromium.gz.b64` 是 gzip 压缩的 UTF-8 JSON 再作 Base64。包含 `run/meta.json` 和 `run/web.jsonl` 两个字段，值均为原始记录文本。可以不写盘读取时序。

```sh
python3 -B - <<'PY'
from pathlib import Path
import base64,gzip,json
data=json.loads(gzip.decompress(base64.decodebytes(Path('chromium.gz.b64').read_bytes())))
events=list(map(json.loads,data['run/web.jsonl'].splitlines()))
print([e for e in events if e['kind'] in ('loadedJS','ready')])
print([(e['tag'],e['t'])for e in events if e['kind']=='witness'])
print([(e['step'],e['route'],e['renderer']) for e in events if e['kind']=='frame' and e['step']in (278,279,345,346)])
PY
```

- 时间字段 `t`、`at`、`updated`、`stamp` 和 Performance API 的 `start` 使用页面时钟。宿主的 `wall` 是收到或转录记录时的毫秒数。启动过程的观测点在就绪后集中读取。不要用 `wall` 或 `phase` 计算选点时间。截图读回耗时也不能当作帧时。
- `verify.py` 检查 13 项自动门槛。截图一项仅检查采集是否成功。另用 `route.py` 复核七处观测点、逐次选择与负结果、可信按键和触控顺序、切换前后站位、原 HUD 与提交变化。子帧原始事件只在固定步计数发生变化时采样。按键和页面状态来自独立来源。
- 有私有原始 PNG 和差量时，用下方命令从头复查 `route.json` 的附加数据。Pillow 只读原图，坐标为左闭右开。方向提示亮色像素取 R ≥ 145、G ≥ 133 且 R − B > 10，另统计至少一通道绝对差 ≥ 45 的像素。原图 SHA-256 用于确认文件未变，不能证明三维世界的牌面文字可读。两张图的游戏时间及动画帧不同，只检查提示及邻近固定墙面。角色朝向字段来自 `controlYaw`，没有记录相机矩阵。
- `route.py` 先验证私有 JSON 与内部六行表的两个摘要，然后复算牌面法线反向的 0.226 米贴墙偏移、角色距离和有符号背侧位置。以私有输入核验全部样本，公共证据只保留距离结果及哈希。另四个有效点离本段样本均超过 19 米。脚本不推断遮挡或正面文字可读性。

```sh
python3 -B route.py --private "$DELTA" "$SHOT_DIR" | cmp - route.json
python3 -B readback.py "$APP" "$QA_ZIP" "$FRESH_EMPTY_PATH" | cmp - readback.json
```

`SHOT_DIR` 含原始 `plaque-on.png` 及 `plaque-off.png`，需匹配 [摘要中 shots](summary.json)。`QA_ZIP` 为独立取回的增量，不含游戏本体。`FRESH_EMPTY_PATH` 必须是新目录路径且不存在。回读脚本只展开八个小文件，在新目录执行 Node 语法与入口验证。复算与已保存 JSON 做字节比较时，须用相同的文件名和 Node 版本。需要在私有目录从源重新生成增量时执行 `python3 -B pack.py "$APP" "$DELTA" "$FRESH_BUILD_PATH"`。所用 Python 与 zlib 版本可能影响 ZIP 的压缩字节，包内文件的逐项摘要须一致。窗口触发的 Windows 交互仍需设备验证。

本次启用路径是 `game.mjs` 对 `prepare(..., true).launch(...)` 的调用，沿用交付包的受控测试参数。桌面拖放批处理走带界面的浏览器分支，未在云端假冒通过。诊断模式依赖 V8 的具体断点位置，版本变动或提示 UNVERIFIED 时不要默认命中。

## 受控复跑

`once.py` 只接受原来核实的云端 Chromium。TMPDIR 放在专用临时目录。先检查余盘、内存、驱动语法和完整性，仅以非阻塞方式申请一次共享锁。若已有其他渲染器便退出。预留清理窗口，按键无论成功失败均请求松开，最后关闭本次页面与上下文，释放租约。不使用任何其他工作的浏览器资料目录。

```sh
python3 -B once.py "$APP" "$CHROMIUM" "$DELTA" "$NEW_RUN_DIR" "$UTC_CUTOFF"
```

NEW_RUN_DIR 必须为尚不存在的新目录，UTC_CUTOFF 传绝对带时区 ISO 时间，最大会话为 1,230 秒。不同会话独立建档，共用同一把排他锁。实际测量所用截止时间和可用资源见 `lease.json`。Windows 批处理、实际硬件、Android 与其他构建均不在该脚本验证范围内。
