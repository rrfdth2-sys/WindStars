# 复核方法

## 只读重算

在本目录执行。需要 Python 3.11 或更新版本，无第三方 Python 依赖。保留断言。清单覆盖本目录中除清单自身的全部文件。

```sh
sha256sum -c SHA256SUMS
python3 -B check.py
```

可在最后传入原 59 的 `checks/m02-59-call` 目录。程序会拼接三张运动表，核对运动、乘降及制动摘要，再逐一对应本次 Web 点击后的车位、速度、累计距离、分段及模型坐标。[原生复核](check_native.py)还逐步重推四种进站速度下的制动过程和探索离车、返登时间。负例只在内存中修改回执。

[输入清单](upstream.json)和[观测对照输入](proof-inputs.json)使用对应提交的 Git blob 标识。第一轮和第二轮回读表锁定当时版本，第三轮追加说明、进度及游记检查后，以末次提交中的清单为准。计时文件每行一个固定步，前四列依次为总步号、索引增量、提示可见和活跃数。其余列为整步及五个区段的墙钟与线程 CPU 微秒数，按相同物理步号对齐。综合数值与机时有关，不以重跑时毫秒完全相等为通过条件。

## 授权云端复跑

需要既有完整合成档、源树及依赖。Git 中的脱敏差分不含私有运行材料，无需下载资源。原环境为 Linux、Python 3.12、Node 24.24，构建版本见 [build.json](build.json)。准备绝对路径并导出以下环境变量。不要在旧记录目录中生成新文件。

| 变量 | 已有输入或新输出 |
| --- | --- |
| `Z` / `N` | 精确 61 及 110 的验证根，分别含 `private-final` 和 `private` |
| `B` / `O` / `G` | 60（108 + 59）、108（103 + 57）、103（101 + 55）验证根 |
| `S` / `F` / `T` | 59 根、57 根、52 的 `local` 目录 |
| `H` / `U` / `Y` | 96 + 53、69 + 83/85、103 入口与 105 样式各自的具体检查目录 |
| `CHROME` / `SEED` | 已核验的离线 Chromium 可执行文件与银岭旧合成档 |
| `CORE` | 同一允许运行的逻辑 CPU，本次为 3 |
| `P` | 新建空白的私有工作目录。保存衍生产物、诊断记录和临时浏览器配置 |
| `R` | 新建的复跑脚本目录。只复制本目录的 Python、MJS、join.patch、build.json、upstream.json、proof-inputs.json 及两份 stage 回读文件 |

这些脚本会核对固定摘要并拒绝重复写入。按顺序执行，浏览器测试仅使用单独合成配置，避免与其他测试并跑。

```sh
set -eu
umask 077
export PYTHONPATH="$Z/checks/m02-60-hint-20261227:$B/checks/unified-108-call59-20261227:$H"
export PYTHONDONTWRITEBYTECODE=1
python3 -B "$R/join.py" candidate
cmp "$P/candidate/result.json" "$R/build.json"
python3 -B "$R/station.py" prepare full brake leave deny
python3 -B "$R/audit_join.py" station
python3 -B "$R/rider.py" prepare ride
python3 -B "$R/review_rider.py" "$P"
python3 -B "$R/compare.py"
python3 -B "$R/probe.py" prepare idle-108 idle-61 idle-join
python3 -B "$R/probe.py" time-108-a time-61-a time-join-a time-join-b time-61-b time-108-b
python3 -B "$R/timing.py" "$P"
python3 -B "$R/join.py" reverse
python3 -B "$R/audit_join.py" reverse web
python3 -B "$R/bridge.py" prepare test
python3 -B "$R/audit_join.py" silver
```

历史提交的只读检查针对该次保存的批次数、摘要和样本。新运行的浏览器批次和调度数值可不同，应用相应运行脚本核验其自身记录。只把经检查的合成轨迹与摘要用于对照。未经处理的用户数据、源树、浏览器配置、图片、可执行文件、运行包均不随本目录分发。
