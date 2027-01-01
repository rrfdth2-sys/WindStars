# 复核本局

在本目录用 Python 3.11 或更新版本的标准库复算。保留断言，不要使用 `-O`。复算已有分片无需启动游戏或访问任何玩家档。

```bash
set -euo pipefail
sha256sum --strict --check SHA256SUMS
python3 -B audit.py | cmp - summary.json
python3 -B identity.py | cmp - identity.json
```

- [audit.py](audit.py) 依 [streams.json](streams.json) 中的顺序读取分片。校验压缩及解压摘要、长度、行数、步号、帧号、事件和输入前缀。仅 `chain` 为 `PASS` 时本局功能闭环才成立。严格逐步接地结果单独列出。
- [identity.py](identity.py) 需要本分支中相邻的 `k-878-silver-to-tide-20270101`、`k-878-south-to-tide-20270101` 和 `k-878-resident-attribution-20270101` 三个目录。它只复用基线身份、测试夹具、补丁与路线指令。复算行程只读本目录三条独立的新流。
- [seal.py](seal.py) 每 3,000 步封存物理和帧末流，超出 69,600 字节时在完整行之间继续二分。已有文件仅作逐字节比较。控制流在结束时封存。原始行不做舍入。分片中没有源游戏、测试档数据库、玩家目录或凭据。

## 三个时间序列

| 流 | 内容与范围 |
|---|---|
| physics | 每次生产求解后的观测。每步 1/60 模拟秒，第 37 步是唯一地图落点。其余为普通循环求解。角色坐标、胶囊、占用、游泳、血量、活动碰撞、求解恢复、挡架及井台读数逐步检查。|
| frames | 每次宿主帧末的原面板、站点、按钮、乘车状态、岔道锁、其他车辆、刚体和轨程。每帧包含 6 次原求解。轨速与按钮可用性只报告到帧末精度。|
| trip | 原菜单操作、按键、摇杆、阶段、资源及关闭摘要。控制回调均为原生 CPU 宿主的非可信事件，不代表真触屏。时间戳以实际求解步号为准。首个资源点在第 6 步，然后第 367 步起每隔 360 步记录，正常退出再记一次。|

`physics.lift` 数组按顺序为阶段、侧别、高度、垂直速度、单步升降量、许可、就绪、乘员快照、制动、控制权、承载实体、车辆沿轨里程、车体在台内、两端口、两门、两销、累计移动步数、带销移动数、两端对齐、差值。离车以实际控制器、胶囊、座位、离车回执和后续步行为准。列车 `frames.car` 前三列分别为服务 ID、里程和轨速。井台垂向位移与轨道里程分列。

下面可复核事件与任一窗口，不需要重跑。省略过滤条件可查看每条原记录。

```bash
python3 -B - <<'PY'
import json, lzma
catalog = json.load(open('streams.json'))
for stream in ('trip', 'physics', 'frames'):
    for piece in catalog[stream]['chunks']:
        with lzma.open(piece['file'], 'rt') as src:
            for line in src:
                row = json.loads(line)
                if (stream == 'trip' and row['event'] in ('resources','press','marker','closed')) or 7370 <= row['n'] <= 7450:
                    print(stream, line.rstrip())
PY
```

`resources.rss`、`heapUsed`、`heapTotal`、`external`、`arrayBuffers`、`smaps` 与 `wasm` 均为字节。Linux 的 `maxRSS` 为 KiB。各类内存存在重叠，不能相加。Rapier 和 Meshopt 取自实际导出内存的弱引用，读取时不枚举游戏实体。宿主每 12 帧读取一次原 280×280 小地图的像素缓冲并丢弃，复用 [B2 补丁](../k-878-resident-attribution-20270101/b2.patch)。本局另记录读出次数，采样 RSS 达 2.5 GiB 即停止。宿主保留原驱动的显式垃圾回收条件。进程耗时不反映 GPU、设备帧率或玩家等待时间。

## 有权使用同一私有构建时

下面仅说明独立复现实验所需的入口。已验证的包无需重复构建。使用 Node 24.24.0、配套 B2、锁定依赖、合法的原 878 开发输入和干净解压的原 123 项玩家包。只允许新空测试目录。原记录不可覆盖，也不能把另一次运行追加到本局。

```bash
set -euo pipefail
GUIDE=../k-878-silver-to-tide-20270101
PREV=../k-878-south-to-tide-20270101
# 仅在尚无这个确切构建时才执行下一行
python3 -B "$GUIDE/back-build.py" "$BASE_878_BUILD" "$OFFLINE_KIT" "$NEW_CANDIDATE"
python3 -B "$PREV/identity.py" "$BASE_878_BUILD/source/coach" "$UNTOUCHED_PLAYER" "$NEW_CANDIDATE" "$GUIDE" | cmp - "$PREV/identity.json"
python3 -B identity.py | cmp - identity.json
python3 -B run.py "$NEW_CANDIDATE/local-preview" "$B2" "$MODULES" "$NEW_WORK" < route.txt
python3 -B audit.py --raw "$NEW_WORK"
```

[run.py](run.py) 先验证全部 121 项和原 `play.mjs --verify` 的 101 项 Web 入口，再从原 `index.html` 载入已锁定的生产模块。[trip.mjs](trip.mjs) 仅在测试进程内接入 CPU 矩阵渲染、观察钩子、B2 小地图读出与资源探针。使用原固定步长和原求解器，不写角色、车位、座席、授权或游戏时钟。兼容宿主中在线构建查询返回无更新，Web Storage 指向新临时文件。摇杆按目标方位经原回调行走，未伪造地图空白位置的可信事件。原设置选择高档、动态关闭。没有执行真实浏览器、Windows 桌面、Android 或 GPU 测试。
