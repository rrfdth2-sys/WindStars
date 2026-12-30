# Mirror K 高站接车与回程复验

本目录延续独立诊断版 b1a71eb，只有验收工具、命令和脱敏记录。正式地图、碰撞、角色、画质、车辆、用户数据和 APK 不作修改。上一份 80375fc6 记录来自另一构建和另一会话，本次不拼接。测试入口使用高站附近的普通地图选点。没有从客车站开始重跑。

## 不依赖游戏的独立复核

在本目录用 Python 3.12 执行 `python3 -B audit.py`。不得开启 Python 优化跳过断言。脚本按编号依次展开 `steps-*.jsonl.xz`，复算每个事件的 SHA-256 前缀、物理步序和车辆身份，核对输入、换向、制动、升降、道岔、双挡架、同车乘降和逐段距离。未完成阶段只审核已封存的记录区间。JSON 中的 `s` 为矿车沿轨里程，`dy` 为单步井台高差，升降不改变 `s`。不要把两项简单相加称为沿轨里程。

## 同版 CPU 回放

使用授权私有输入。原始主机、地图素材和合成存档一律不入库。以下环境变量均为绝对路径。

- `HERE` 是当前检查目录。`PERF` 是 b1a71eb 中的 checks/k-mirror-perf-android-20261230。
- `MOBILE` 是相同版本的隔离 mobile 目录，含 coach、web1、原 APK 和 signed.json。重建签名不同，须用当次已验的原授权输入。源码总摘要 5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49。APK SHA-256 为 6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723。
- `FOUR` 是 18fb2ae629ff6ad5d2290439dd1d649812dd09e1 的 checks/k-four-roundtrip-20261229。使用其中原生宿主、输入绑定与行车按钮适配器，经 SHA-256 校验后组合。旧版起点、旧路线、旧遥测不执行。`INPUTS` 是原 p0-128-four 的 inputs 目录，含受校验地块、植被数据。`OUT` 是全新私有测试父目录。
- Node 24.24.0、TypeScript 5.9.3、Three 0.180.0、Rapier 0.17.3、Vite 6.4.6 来自原工作区。只用本地数据。

```sh
set -eu
umask 077
mkdir "$OUT"
python3 -B "$HERE/high.py" "$MOBILE" "$PERF" "$FOUR" "$INPUTS" "$OUT/rise"
```

`high.py` 先核对 861 个源文件、87 个钉点和全部 101 个 APK 内资源。使用原 57 开关和真实 Rapier 地图，DOM 由 CPU 测试宿主提供，地图画布以坐标回调代替。角色从新档自然出生，仅调用一次地图的选择位置回调并通过“传送至”按钮确认，执行原 `chooseLanding`、干地与联锁检查。开始步行后没有读档、再次传送或改车位。原生指代 Node 下的游戏物理与菜单逻辑，不表示 Android 原生运行。调用按钮回调和摇杆、键盘输入均非可信浏览器输入。CPU 宿主不检查 GPU、触控布局或持久写盘，车站位置的 `platform.local.json` 在另一个内存 SaveBook 中生成，只能用于可选的独立 Web 菜单导入。

第一次试走直接选择站台中心，记录在 edge 文件。它只说明该落点靠近台阶，直接向西的一次尝试未进入召车区。然后以新空档选择东坡步行入口。两次数据隔离，主计数从正式试走的出生点开始。已发布的记录由 `seal.py` 在私有工作区筛去文件、存档与环境信息后封存。主记录不含首次试走的任何物理步。

如果要还原先前站台中央的独立 88 步试走，在私有 `$OUT` 中另建输入目录。这个负例应在召车按钮可用性断言处停止。原测试程序的 SHA-256 为 e45260c410d7ec0511c272fb6b44ad6072b78b89e149e53efe8060372a6d5b41。东坡主测试的相应 SHA-256 为 1f5f3219566a9885499a2d711f00a210bf061ce4832f0de79216c04182a2f7f6。两者均指临时组合出的 `*-driver/native.mjs`。主测试无需重跑此负例。

```sh
mkdir "$OUT/edge-source"
cp "$HERE/high.py" "$HERE/inputs.jsonl" "$OUT/edge-source/"
python3 -B - "$HERE" "$OUT/edge-source" <<'PY'
from pathlib import Path
import sys
d=Path(sys.argv[1])
s=(d/'start.mjs').read_text()
s=s.replace('[[-84.525,-182.91],[-84.2,-183.65],[-84.5,-184.75]]','[[-94.56,-194.12],[-93.87,-193.285],[-92.7,-192.15],[-89.55,-188.24]]')
i=s.index('for(const [name,x,z]');j=s.index('const beforeCall=',i)
s=s[:i]+'if(!offered76("call")){phase76="approach";move76(-94.56,-194.12,false,.14,440);tick(18)}\n'+s[j:]
s=s.replace('!beforeCall.mounted','!beforeCall.railBusy')
(Path(sys.argv[2])/'start.mjs').write_text(s)
PY
python3 -B "$OUT/edge-source/high.py" "$MOBILE" "$PERF" "$FOUR" "$INPUTS" "$OUT/run"
```

复验时请使用输出副本。已归档的原始记录不会自动改写。若需另存整套证据，把 `seal.py`、`audit.py`、`inputs.jsonl` 复制到新目录，在其中使用 `python3 -B seal.py "$OUT/rise" complete`，再执行 `python3 -B audit.py --record`。此步需要上面两个独立会话的原始输出。

## 可选的短 Web 复核

在原有 Chromium 和资源充足、独占锁空闲时执行一次。脚本不等待锁。返回 72 表示资源不足，73 表示锁占用。若运行，使用独立空目录、原署名 APK 内逐字节校验的资源和移动横屏模式。从齿轮导入上述单个合成站台档，再点击真实的召车和紧急停车。该段仅确认触屏行为，不重演漫长的行车，也不会证明 CPU 路线在浏览器或手机上全程通过。

```sh
python3 -B "$HERE/web.py" "$MOBILE" "$PERF" "$OUT/rise" "$CHROMIUM" "$OUT/browser"
```

浏览器命令退出码为零后，原始观测保存在 `$OUT/browser/touch.json`。只读复核已归档的这次结果可直接运行 `python3 -B audit-web.py`。该脚本读取 `web.json`、`platform-summary.json` 与 `initial.json`，只核对可信触摸、起点、车辆、急停和静止保持。文件控件的内部 click 由游戏按钮发起，真实输入证据使用导入按钮的触控和文件控件的 change。不要将重跑生成的另一份合成存档放到本次摘要下。

测试从未调用正式签发，未改变 main、develop、PR 1–6、G、B25、旧 APK 或玩家存档。可移除本独立检查分支的改动进行回退，游戏本体不需回滚。
