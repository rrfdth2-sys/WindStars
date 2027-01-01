# 证据复核及撤回

本目录的默认结果为 **HOLD / OFF**。只有原生 QA 的 B2 会在内存中选择独立计算分支。结束该进程即撤回。A1 和 A3 不导入试件，原交付文件没有被替换。复核本次数据无需私有包、浏览器、安装依赖、运行游戏或访问网络。

## 核对归档

保留 LF，进入本目录，使用带断言的 Python 3.12 和 Bash。

```bash
set -eu
set -o pipefail
sha256sum --check SHA256SUMS
python3 -B verify.py | cmp - summary.json
python3 -B verify.py --csv | cmp - frames.csv
```

[raw.json](raw.json)的 A1、B2 和 A3 各对应两个分片。先按编号拼接 Base64 文本，再解码和 gzip 解压，每臂得到一份原进程输出。文件仅包含 QA 事件、时间、匿名局部状态、计数和摘要，无可玩的资产、用户档或设备凭据。例如读取三臂的两个地下首回调可用下列命令。

```bash
python3 -B - <<'PY'
import base64, gzip, hashlib, json
from pathlib import Path
for arm,meta in json.loads(Path('raw.json').read_text()).items():
    joined=b''.join(Path(f'{arm}.{i}.gz.b64').read_bytes() for i in (1,2))
    raw=gzip.decompress(base64.b64decode(joined))
    assert len(raw)==meta['bytes'] and hashlib.sha256(raw).hexdigest()==meta['sha256']
    data=json.loads(raw)
    for idx in (7,19):
        row=data['frames'][idx]
        print(arm,idx,row['layer'],row['steps'],row['cpu'],row['ms'],
              next(t for t in row['profile'] if t[0]=='grass'),len(row['surface']['added']))
PY
```

[verify.py](verify.py) 检查原始哈希、控制顺序、计时段、每步恢复、状态和地被摘要。按实际相机重建 7×7 格的有序窗口，分别记录仍驻留、路径首见、历史坐标重新生成的数量与字节。复算无需访问原几何文件，原数组由运行时逐格做 SHA-256。离线验证不能凭摘要恢复顶点，更不能恢复像素。脚本断言了本次采集的部分具体结果，不应当作其他设备的性能门槛。

## 记录口径

- [route.mjs](route.mjs) 复用 [0036ea5 的原生宿主](../p0-876-drybank-frame-cpu-20270101/native.mjs)和[相邻计时点](../p0-876-drybank-frame-cpu-20270101/instrument.mjs)。只使用 CPU 提交列表，无矩阵试件。操控和计时脚本经过内存替换后的 runner 哈希三臂相同，A1 和 A3 的原应用观察脚本哈希相同。A1 首次采集时调用恒等函数仅传入源码，归档包装器给恒等函数多传一个被忽略的关闭标志，使 B2 可以显式启用。该差异位于 runner 之外。原编译入口、载入清单、替换后入口和插桩后哈希分别保留。
- 原启动器验证 Web 清单 101 项。原生宿主从既有干净目录加载 63 项，用独立空内存存储和替代 DOM，已安装版本查询返回 204。宿主按钮点击、键鼠回调由脚本发出，地图仍走原合法地标和落点检查。角色、碰撞与联锁未写入测试成功状态。每臂出生后经设置页确认高档和关闭自适应。出生不计时，状态和绘制摘要仍核对。
- 游戏回调的 CPU 为 `process.threadCpuUsage()` 用户态与内核态之和，墙钟为 `performance.now()`。游戏循环里的计时标记及每次提交的整数记录开销在回调内。拍快照、摘要、控制输入处理和事件循环等待在外。地标按钮的同步执行另存 `travel`。旧舍入精度可能使短区间的 CPU 记为零。每个 profile 元组为阶段、CPU、墙钟，单位 ms。仅保留 fixed、eco、grass、主矩阵、主投影、主阴影和适用的镜面矩阵，几项合计小于完整回调。P50/P95 取排序后向上取整的秩。
- `tiles` 每行是首见快照、格键、位置/色泽/摇摆的连续原始字节摘要、提交前属性顶点数、生成时完整顶点数、包围球。原入口在本路线两种数目均相同。每顶点 7 个 Float32，共 28 B。每个回调重读驻留几何，记录 `drawRange`、图层、矩阵与完整数目。独立记录材质着色器、深度/面向、时间、昼夜、阵风、角色、相机和投影。
- `surface.totals` 是分通道的地被计数，`passes` 为全场。地被流记录格键、起点、绘制数、实例数和完整属性摘要。活动格是各通道有序并集，镜面先于主画面。无交叠信息丢失的镜面和无镜面主画面可按格键、顶点数、距离重新计算前缀哈希。镜面和主画面同时有草时，主画面单独比较运行时有序摘要，不用并集反推主画面。崖壁若使用同材质却不在窗口会记为 `other`，样本均为 0。
- 全场另按每笔提交九个整数记有序摘要，依次为 renderOrder、材质分组、起点、绘制数、实例数、透明标志、面向、写深度和深度测试。没有传入易漂移的对象 ID，也不代表每个材质或纹理的完整内容。顺序差异原样保留。锁定 Three 的列表阶段没有实际光栅、显卡提交、资源上传或真实着色器编译。
- [guards.mjs](guards.mjs) 为独立受控验证，原地形和路径用明确的合成函数替代。掩码触发位置、故障、随机状态和分支计数可在 [guards.json](guards.json) 查阅，不能混充完整世界计时或真实设备输入。

## 已授权环境的独立重放

以下步骤只供已有私有输入时核对，日常只需本页开头的离线复核。Linux x64，Node 24.24.0，Python 3.12，原锁定 Three 0.180.0、Rapier 0.17.3、@napi-rs/canvas 0.1.100。无需安装或解包。DB 为原 DryBank 104,604,866 B 归档，STOCK 为含 play.mjs、web 和 runtime 的同版干净目录，T3 为锁定 three 包目录，NODE_PATH 含既有 Canvas 绑定。HELPERS 含以下四个既有文件。所有输入使用绝对路径。

| 文件 | 校验来源 |
|---|---|
| env.mjs | [aac67d80](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs) |
| lists.mjs | [f3bc215a](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs) |
| host.py | [9b693874](https://github.com/rrfdth2-sys/WindStars/blob/9b69387468623d40dca0309fcd86be6299e8d4db/checks/p0-876-drybank-board-mounts-20270101/host.py) |
| qa-trace.json | [9b693874](https://github.com/rrfdth2-sys/WindStars/blob/9b69387468623d40dca0309fcd86be6299e8d4db/checks/p0-876-drybank-board-mounts-20270101/qa-trace.json) |

[inputs.py](inputs.py) 先调用同分支的[原宿主输入核对](../p0-876-drybank-frame-cpu-20270101/inputs.py)，再从原归档只读检查 876 文件和源模块。候选入口只允许单一编译脚本的原始和目标摘要，错误或多处匹配直接拒绝。未在原 URL 加载网页。宿主兼容层只写新的临时目录，原包和归档证据均只读。

```bash
set -eu
set -o pipefail
umask 077
export NODE_PATH
D=$(mktemp -d)
python3 -B inputs.py "$DB" "$STOCK" "$HELPERS" | cmp - inputs.json
python3 -B "$HELPERS/host.py" "$STOCK" "$D/root"
ln -s "$STOCK/web" "$D/root/web"
node --v8-pool-size=1 guards.mjs "$STOCK" | cmp - guards.json
for arm in A1 B2 A3
do
  timeout --kill-after=5s 155s nice -n 9 taskset -c 7 node \
    --max-old-space-size=3000 --v8-pool-size=1 route.mjs \
    "$STOCK" "$D/root" "$T3" "$HELPERS" "$D/$arm.json" "$arm"
done
mkdir "$D/out"
python3 -B pack.py "$D" "$D/out"
```

原采集复用已经核验的 DOM 与 web 映射。本例在新目录重建同样的宿主映射，要求 CPU 7 可用。新采集的时长、内存及全场顺序可能与本归档不同。复核时保留这些差异，不要用新输出替换已有原始记录。
