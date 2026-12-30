# 北岸短程核验方法

## 无需私有输入的复核

在本目录用 Python 3.10 或更高版本运行 `python3 -B audit.py`，保留断言。脚本解压下列原始行，检查 SHA-256、事件/输入顺序、守卫、沿线里程和步行距离，重新计算并比对 [metrics.json](metrics.json)。独立的部分记录只校验前缀，未计入完成会话。

| 分段 | 含首尾求解步 |
|---|---|
| [01](steps-01.jsonl.xz) | 26–775 |
| [02](steps-02.jsonl.xz) | 776–1,525 |
| [03](steps-03.jsonl.xz) | 1,526–2,275 |
| [04](steps-04.jsonl.xz) | 2,276–2,745 |

解压后按编号连接的 SHA-256 为 `19654d0b32cbef438ea6af0c37f1c9e77e5f0747c426dfe335fc3145ce140463`。[起点](start.json) 含默认解锁、站台目标、原车和其他车辆初态摘要。[输入](inputs.jsonl) 用当步结束后的动作编号。`n` 表示已求解步数，`id` 是事件点，`leg` 是上一个事件至该点的区间标签。正常 60 Hz 固定步，未修改游戏计时。

- `car` 为服务地图 ID、带方向线路坐标、带符号速度、选中路径段数。往返距离按相邻坐标差的绝对值求和。面板 `motion` 的第二项会在倒行时减小，不作为累计路程。
- `body` 为碰撞体句柄编码及中心坐标，`rail` 为当前可见服务的车架基点。角色离开面板范围时，属于该面板的信息记空，仍从全局车列和原碰撞体读取位置。每步核对同一个活跃、实体、非传感器对象。其他四车按完整 SHA-256 在运行时比对，原始行存前 16 个十六进制字符。
- `actor` 依次为召车中、控制权占用、已入座。`cap` 是玩家步行胶囊状态，`g` 是接地标记。入座期间步行胶囊关闭，不以接地标记宣称站立。步行距离只算第 2,462–2,587 步的 XZ 折线，未计入跨栏姿态。
- `guard` 顺次记录归属数、车辆数、升降机数、全量回退次数、活动数和两挡架状态。`closed` 记录接收端关闭、挡架启用、实心、无授权、无贯通进路、无供车体接入。`solve` 是求解、还原、旁路累计数。

## 受权工作区的可重复运行

依赖前序 [Android 诊断版](../k-mirror-perf-android-20261230)、[CPU 适配器](https://github.com/rrfdth2-sys/WindStars/tree/18fb2ae629ff6ad5d2290439dd1d649812dd09e1/checks/k-four-roundtrip-20261229) 和 [地下落点候选](../k-mirror-rider-audit-20261230) 的受权私有输入。脚本核验既有文件摘要，未附源码树、用户存档、构建包、浏览器档或签名材料。

在本目录设置环境变量。W 为 437291b 的私有 mobile 目录，F 为已授权 Four 输入根目录，D 为只应用 landing.patch 的 861 份源码目录，B 为 b68cb9c 既有 Web 构建根目录。R 为新的隔离输出父目录。N 为按 [18fb2ae 的复核文档](https://github.com/rrfdth2-sys/WindStars/blob/18fb2ae629ff6ad5d2290439dd1d649812dd09e1/checks/k-four-roundtrip-20261229/REPLAY.zh-CN.md) 第一段提取代码块所得 tools 目录。该文档内嵌的 prepare.py、bindings.ts、native.mjs 已与本次适配输入逐字节核对。使用既有 Node 24 运行环境。

```sh
EM=../k-mirror-perf-android-20261230
N="$EXTRACTED_FOUR/tools"
EQ=../k-mirror-rider-audit-20261230
python3 -B identity.py "$W" "$EM" "$D" "$B" "$F"
python3 -B onward.py "$W" "$EM" "$N" "$F/inputs" "$D" "$R/north03" "$EQ"
```

[onward.py](onward.py) 固定适配器摘要，并从已有菜单验证入口组装 [onward.mjs](onward.mjs)。从原地图确认一次站台坐标，车辆完全由游戏自己的召车、后退、制动逻辑驱动。第 2 次后退由当前实测速度估算刹停位置，模拟驾驶者择机松手并点击制动。没有写入估算值。新原始行位于 `$R/north03/optional`。可独立对比 `steps.jsonl` 和上述哈希。仅归档原始三次尝试时使用 `audit.py --collect`，日常复核无须创建或重跑中止会话。

[两次中止](aborted.json) 均从空白档开始。第一次观察器全场遍历触发保护，第 57 步在召车前终止，改用一次局部点查询。第二次测试的再起步观察上限 240 步，第 2,290 步车仍在倒行，未点制动，改为最多 400 步。两个前缀分别有 32 和 2,265 行，与最终独立会话开头逐字节一致。没有接续旧会话、恢复运行时状态或更改游戏的回退判断。

[web.py](web.py) 和 [drive.mjs](drive.mjs) 提供一次非阻塞的触屏复测入口。Z 为 8f747dd 由 land-web.py 创建的原脚本所在私有目录，仅使用已校验脚本前缀，不复制该浏览器档。CHROME 为同一受权 Chromium 可执行文件。下列命令只做语法与清单检查。实际尝试已在锁忙时结束，后续有独占窗口再使用新目录运行去掉 `--check` 的命令。未经实跑的触控脚本仍可能需要适配，不能据此判定触控结果。

```sh
python3 -B web.py "$B" "$Z" "$R/ride" "$CHROME" --check
```
