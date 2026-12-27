# 北环试停复核

## 只读复算

在此分支检出本目录和相邻的原 108、103 检查目录。使用 Python 3.12，保留断言。在本目录执行以下命令，无需游戏、浏览器、网络或额外 Python 包。

```sh
sha256sum -c SHA256SUMS
python3 -B native.py
python3 -B web.py
python3 -B timing.py
python3 -B check.py
```

[总复核](check.py)按 Git 对象核对八份继承证据和前两轮未再编辑的 17 份文件。旧版进度及说明按各轮回读记录单独留档。随后比对原 108、正向构建和独立反向构建的摘要，复算四组正常轨迹、五种中止、反向、原巡航、横屏上下车和同会话返登。最后只修改内存中的记录，验证 34 种反例都不能通过。这些反例没有再启动游戏。

[输入表](touch.json)按顺序记录步号、事件、控件、可信标志、指针类型、滑杆值、视口横纵坐标、页面毫秒、原车里程与速度、控件文字。触控来自浏览器自动化。原生宿主里的模拟点击与此次真实浏览器事件分开统计。

横屏 TSV 每个显示帧一行，s 和 v 取原车调度数组，角色走远时也不改取其他车。step 是累计物理步号。fixed、steps 和 solves 是该帧新增固定步、运行步与求解次数。shown 是 [文字及布局](labels.json) 的 labels 下标，0 表示没有采集该类提示。每个标签含文字与 layouts 下标。rect 是左上右下 CSS 像素坐标。hits 计中心及四个内部点的命中数。[横屏校验](web.py)根据实测端点沿原跨栏轨迹逐步求车栏距离。每个方向有 10 个实采过渡帧，其余按原动作曲线复算。独立复算只用于核对，不会设置角色或车辆状态。

## 在既有授权云端重建

下列参数对应已存在的材料。复算上述数据不需要调用这部分。构建与重新采样均使用新的私有输出目录，禁止把产生的私有目录加入提交。

| 变量 | 输入 |
| --- | --- |
| A | 原 103 工作目录，含 private/merge 和 private/drivers |
| B | 7310308a 的原 108 工作目录，含 private/candidate 和 private/drivers |
| L | 103 步行样式与已交付回读件工作目录 |
| H | checks/unified-96-speed53-20261227，含 integrate.py |
| U | checks/unified-69-8385-20261227，含 observe.mjs |
| S | 57 原工作目录，含 local/moving |
| W | 52 的 local 目录，含合成站台档及原依赖配方 |
| P | 新建的独立空输出目录 |
| X | 已授权 Chromium 158.0.8127.0 |

```sh
export PYTHONPATH="$H"
export PYTHONDONTWRITEBYTECODE=1
python3 -B build.py candidate "$B" "$A" "$L" "$W" "$U" "$P"
cmp "$P/candidate/result.json" build.json
python3 -B prepare.py "$A" "$B" "$L" "$U" "$H" "$P"
python3 -B touch.py "$B" "$P"
cmp "$P/drivers.json" drivers.json
node "$P/drivers/native.mjs" "$W" "$P/candidate" "$P/native"
python3 -B moving.py "$S" "$P"
cmp "$P/moving.json" moving.json
python3 -B build.py reverse "$B" "$A" "$L" "$W" "$U" "$P"
cmp "$P/reverse/result.json" reverse.json
python3 -B scope.py "$A" "$B" "$L" "$P"
cmp "$P/scope.json" scope.json
```

[单次触控入口](window.py)在无其他活跃试跑且可用内存充足时启动，使用原离线启动器。下面是本次启动及导出步骤，仅在需要另测并且具备独立空目录时使用。浏览器操作时间可能导致不同的测量结果。导出器在检查原始帧、事件、浏览器关闭日志与截图摘要后才提取脱敏数据。

```sh
python3 -B window.py "$P" "$W" "$X"
mkdir "$P/export"
python3 -B export.py "$B" "$P" "$W/walk" "$P/export"
```

导出新原生数据可在独立空目录中复制 native.py、physics.py 和 build.json，再从该目录执行 `python3 -B native.py "$P"`。导出新横屏数据时把 web.py、physics.py、native.py 和 build.json 复制到新的 export 目录，从中执行 `python3 -B web.py "$B/checks/unified-103-stop57-20261227" "$A/checks/unified-101-stop55-20261227/geometry.json" record`。校验器保留了此次具体输入顺序、位置与采样要求。新采样不符时须保留实际差异，不能用推算补成一次通过。
