# 103 与 57 复核方法

## 只核对已提交证据

在本目录使用 Python 3.11 以上及 Node.js 24，保留断言。首次提交的原校验器在同一分支的相邻目录 `../unified-101-stop55-20261227`。复算使用临时目录，不启动游戏。

```sh
sha256sum -c SHA256SUMS
python3 -B audit.py
python3 -B check.py
```

[逐帧复核](audit.py)固定原 103 的几何参数、触控校验器、分段最近距离算法与反例脚本摘要。对原校验器的里程、驱动身份和提示要求逐项替换，加入车速、触摸、可见性和倒车拒绝检查。两种边栏净空复算都读取现场记录的上下车端点，再依原 62 步动作轮廓插值。步骤包含 16 步准备、36 步跨越和 10 步落稳。浏览器每帧记录一次，不能从帧数推断每个物理步均独立采到角色姿态。实测帧与轮廓的偏差和两种求解的差值分别检查。

逐帧表用制表符分隔。s、v 始终取调度器里原列车的车心里程和速度。角色走远后乘车面板可能隐藏或指向其他服务，此时以原车数组为准。now 为本次页面的 performance.now() 毫秒值。shown 为 [labels.json](labels.json) 内 labels 的下标，0 表示未采集该类提示，其余值对应显示文字与 layouts 的下标。rect 和 ink 依次是面板输出框、文字框的左上右下边界，单位为 CSS 像素。各按钮的 hit 值来自中心点命中测试。按钮以浏览器实际收到的事件为准。输入数组依次记录步号、事件种类、目标、isTrusted、指针类型、滑条值、视口 X 和 Y、事件时页面毫秒值。游戏时间按 60 个固定步折算为一秒，不能与软件渲染的墙钟响应时间混用。

## 已授权工作区的构建与回退

下列命令描述私有工作目录内的复现方式。仓库只提供脚本、摘要及脱敏观测。无需把游戏、模型、存档或浏览器资料再传出。所有输出路径均使用独立空目录，生成脚本和复核脚本不写入原 103、96 或 57。

| 变量 | 既有材料 |
| --- | --- |
| A | d9e8fafc 的 103 原工作目录，含 private/merge/candidate 和 private/drivers |
| B | aa0fac12 的步行诊断工作目录，含原始回读件及 435 字节 walk.css |
| C | 275d8b36 的 57 工作目录，含 local/on/coach |
| D | 56 的原工作目录，含 checks/m02-56-69/touch.json |
| H | 103 祖先中的 checks/unified-96-speed53-20261227 |
| U | 103 祖先中的 checks/unified-69-8385-20261227 |
| W | 52 的 local 目录，含原合成站台档、固定输入与依赖摘要 |
| Z | 原 96 私测 ZIP，只核对摘要 |
| P | 为本次独立创建的空输出目录 |
| X | 已授权 Chromium 158.0.8127.0 可执行文件 |

```sh
export PYTHONPATH="$H"
python3 -B build.py candidate "$A" "$B" "$C" "$H" "$U" "$W" "$Z" "$P"
python3 -B scope.py "$A" "$B" "$C" "$P"
python3 -B drivers.py "$A" "$H" "$P"
```

[构建](build.py)使用原始 window.patch 和两处锁值更新。原 103 及新候选都在构建后按已交付方式插入同一 CSS。仅改变一个开关无法完整恢复源码和已交付首页。反向构建从候选的独立副本撤销上述差分，对比 854 项源、原始 101 项 Web、加样式后的 101 项 Web、17 个启动组件及启动器。原 96 包另核对。以下命令不启动浏览器。

```sh
python3 -B build.py reverse "$A" "$B" "$C" "$H" "$U" "$W" "$Z" "$P"
```

## 唯一一次真实入口

以下为本轮原命令。重放会另启真实浏览器，复核本轮证据不需要执行。驱动沿用 103 已适配的 M02-56 面板驾驶、触控摇杆、近距离返登和关页旧键检查。只在全新离线目录提供由 52 正常空档步行生成的六个合成旧键。原离线启动器加载候选，未设置车辆状态、世界时钟、角色位置或天气。使用浏览器触摸输入，未直接调用车辆控制函数。未用截图驱动操作。

```sh
python3 -B "$P/drivers/guard.py" "$P/drivers/again.mjs" "$P/candidate" "$W/walk" "$X" "$P/touch" 844 > "$P/guard.jsonl"
python3 -B "$P/drivers/legacy.py" "$P/touch" > "$P/closed.json"
mkdir "$P/export"
python3 -B export.py "$P" "$W/walk" "$P/export"
python3 -B audit.py "$A/checks/unified-101-stop55-20261227" "$P/export" record
```

浏览器入口限新目录且只开一次，其他软件浏览器活跃时先让行。制动触发依据为实际可见提示和按钮命中。第一段无需预定停车里程。回乘后倒车经过反向建议，恢复常规「后退」字样再继续按住约 1.2 游戏秒，之后手动制动和请求下车。摇杆往返沿用 56 对角色实际位置的只读测量来控制松手和返程方向。没有向角色写位置。新环境采样的运行时序与停车点可能不同，需保留实际结果。

## 原始记录与交付件复查

已有本次原始记录后，用下列命令核对生效网页、回退网页和两份旧包中的运行内容，复查差分方向和两种错配。它只执行启动器的 `--verify` 检查。不会启动第二次游戏。对照材料包括 [56 拒绝记录](https://github.com/rrfdth2-sys/WindStars/blob/275d8b363d0c0fbdac9fcae68dc559fcd7050e29/checks/m02-56-69/touch.json) 和 [57 勘测表](https://github.com/rrfdth2-sys/WindStars/blob/275d8b363d0c0fbdac9fcae68dc559fcd7050e29/checks/m02-57-69/survey.json)。重跑生成的新数据不会与本次原始记录逐字节相同。

```sh
python3 -B postflight.py "$A" "$B" "$C" "$D" "$Z" "$P"
```

两次前序提交均在此独立分支按 Git 对象回读。第一轮 5 项见 [初次回读](stage1-readback.json)，第二轮 16 项见 [触控记录回读](stage2-readback.json)。本目录的 [SHA256SUMS](SHA256SUMS) 覆盖本轮校验表以外的所有文件。
