# 离线复核

## 只用本目录核对结果

在本目录用 Python 3.11 或更高版本执行。不要使用禁用断言的选项。无需网络、产品包和私有数据。

```sh
python3 -B verify.py
sha256sum --check SHA256SUMS
```

- `raw.json.gz.b64` 保存独立生成、两个构建各自的异常测试、另一目录的再次生成和一次原版路线预检 `rawA1`。预检不进入计时组。
- `routes.json.gz.b64` 保存原入口 A/B/A 的 3 条完整短路线。`turn.json.gz.b64` 保存仅测首个回调的反序 B/A/B。每个文件先 Base64 解码再解 gzip，所得字典的值为原始 JSON 字符串，保留换行和各次原始计时。逐次摘要见 `summary.json`。
- `labels` 按事件名、累计墙钟毫秒、累计主线程 CPU 毫秒、探针序号排列。`pulse` 为累计墙钟、线程 CPU、已记录事件数。首次探针间隔从导入前起算，结束处补一次，计算最大相邻差。`guideData.creation` 和 `validation` 分别为构造及其内部校验的墙钟和线程 CPU。`guideProofEnd` 记录额外的外观取证结束时间。
- `passes` 依次给出提交数、三角面和其中路牌相关提交数。`visible` 使用实际成牌数组中的零基序号，0 为 ring-west。`negative` 使用原始定义数组中的零基序号，0 为 mine-room。两处零号对应不同定义。`steps` 和 `queries` 是求解与分区监视器发布的累计量，单独的 `rayCount` 只记构造器里用于选挂点的 Three 射线。
- `timing.csv` 每行是一次独立启动。prepare 为导入前到开始构造，after 为构造结束后到就绪，probe 为其中额外的牌面取证开销。frame 为首次动画回调，active 为首组的下一回调，clockGap 为反序组从游戏 last 到实际首回调的时间。线程 CPU 与墙钟独立计量，峰值内存为整个进程的 KiB。
- 最初检查脚本曾误要求所有样本都有一次安装信息请求。源码在打开设置时触发该检查。完整路线确为一次，仅首帧的短测为零。复核器按入口分开断言，原样本未修改。首组与反序组分开汇总。

## 授权环境中复建

使用已核 DryBank 876 源树、原锁定依赖和已交付 Web。Node 24.24.0，Linux x64，已有 `@napi-rs/canvas` 0.1.100 及本地绑定。无需重编、下载、跑服务器或复制 Web。以下两个既有脚本在独立提交中，需按列出的相对位置可读。已按 Git blob 和本地 SHA-256 核对。

- [../p0-mobile-present-20261230/env.mjs](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)，Git blob `962aa6a7bebca9c11bff241812c0232791cc82b9`。
- [../p0-render-870-20261231/lists.mjs](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs)，Git blob `2e07b28f40b54d81013912f1b7d0e14fe80493b4`。

设置 SOURCE 为原 876 源码和 node_modules 的父目录，APP 为包含 play.mjs 和 web 的交付根，WORK 为全新私有可写目录，NODE_PATH 为已有本地 Canvas 模块的 node_modules 目录。所有路径用绝对路径。只在 WORK 写入。测试从交付目录读取原主模块，内存装载钩子为三维输出替换 CPU 宿主并加入观测点。合成空存储与玩家档隔离。

```sh
set -eu
umask 077
export NODE_PATH
mkdir -p "$WORK"
(cd "$APP" && node play.mjs --verify)
python3 -B host.py "$APP" "$WORK/dom"
host_start() {
  timeout 105s node --max-old-space-size=3120 --v8-pool-size=1 "$1" \
    "$WORK/dom" "$SOURCE/node_modules/three" "$WORK/$2.json" "$3" "$WORK/body.json" "$APP"
}
host_start scene.mjs generation generate
node --experimental-vm-modules audit.mjs "$SOURCE" "$APP" "$WORK/body.json" "$WORK/insertions.json"
sha256sum "$WORK/body.json" "$WORK/insertions.json"
```

`host.py` 只从实际交付 HTML 提取 177 个节点。与原 QA 描述相比仅 script 的 src 与预载 link 的 href 两个惰性属性不同，转换后核对整个描述摘要。归档的 `qa-trace.json` 是该既有描述匹配的元数据。实测 A/B/A 使用既有描述，后在全新目录用此方法重新生成。游戏主模块、动态导入和资源请求都走实际交付树，未采用旧 QA 模块的缓存数据。

|输出|字节|SHA-256|
|---|---:|---|
|body.json|557|`b51c0ed99d8f0ffed6e557f96dac83b780a21c4b9f0ddf86b37dc9aaa3a4d556`|
|insertions.json|9553|`a520f31194cf2bab3d704835b53ab80ef7c6fda4fdfc04d66c1278da02dd1a7e`|
|应用两处插入后的主模块|原长增加 8846|`e34639ab891192c0a9ebbb4b6a3b4c5bdb5e933b5281803bdf3acddd602103d7`|
|撤回后的原主模块|1253446|`0bfea5e22adc5f3ae0429e7d987c87ab01e35a744fb36b76ba938ec8852dc639`|

候选的私有表和差量使用独占创建。输出路径已存在时应换用空目录。新的运行环境若产生不同摘要，应保留原算法，不要改写 `reference.mjs` 去放行未知输入。差量为两个按 UTF-16 位置降序排列的插入操作，仅用于私有内存复核。关闭用默认参数 `assemble(...)`，不产生改动。只有最后一个参数严格为布尔 true 且通过门禁才生成候选。测试宿主 B 要求命中，否则报告失败。实际候选内部只要读取失败就调用原搜索。撤回用 `undo` 校验候选后剥离两处插入再核对原文摘要。严禁直接覆盖原交付目录。

若要回放功能和计时，沿用同一组变量和函数，串行执行以下可选步骤。命令保留生成表，输出使用新文件名。原已有另一路测试构建的记录仅作旁证，复核交付版无需重建旁证环境。

```sh
host_start scene.mjs reject fault
host_start drift.mjs divergence B
host_start scene.mjs a1 A
host_start scene.mjs b1 B
host_start scene.mjs a2 A
host_start first-turn.mjs b2 B
host_start first-turn.mjs a3 A
host_start first-turn.mjs b3 B
```

`fault` 对已绑定读取器和实际构造器的场景副本注入异常输入。`drift.mjs` 用同一内嵌 B 模块让副本分别走原路径与自动判定，正式场景、存储和角色不参加故障注入。它们都不会把测试用的关闭信号写到实际游戏里。
