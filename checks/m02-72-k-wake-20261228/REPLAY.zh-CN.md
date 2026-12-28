# M02-72 · 复核与回退

## 输入

这组诊断接续 [M02-71](../m02-71-k-web-20261228/README.zh-CN.md) 的提交 `69270ccc738d8ea357e0941dc7d0a9c942337fb1`。K 仅为 R8-63 加 127、127K。未加载西岔提示、128 或其他候选。原版 55、K 57 个有效开关，原生从 K 的源码直接加载，保持原高档、65 骨、28 动作。SSR 采用原有 101 项资源清单和固定合成输入，无 GPU、音频、浏览器或安卓设备。各试验只有正常读档的一次出生定位，此后任何角色、物理传送均触发失败。车辆、井设备、锁、存档不通过测试钩子改写。

原生入口依赖[原短测生成器](../p0-127-motion-20261228/run.py)和[西岔宿主生成器](https://github.com/rrfdth2-sys/WindStars/blob/ca950b8acd3c2c965456f309b016d6f921be4cf4/checks/p0-127k-west-20261228/west.py)及[对应的场景文件](https://github.com/rrfdth2-sys/WindStars/blob/ca950b8acd3c2c965456f309b016d6f921be4cf4/checks/p0-127k-west-20261228/west.mjs)。只复用已校验的原生初始化、正常读档、输入、固定步、每步姿态与退出逻辑。新场景在单独工作目录生成，原西岔试验和所有旧断言原样保留。运行时检验 `run.py`、两个 west 文件、原宿主、两份 854 文件源码、世界、植被、模型、8 个旧键和生效配置，最终重新计算 K 的整树摘要。

## 授权环境中的短测

使用 Python 3.12.16、Node 24.24.0、Rapier 0.17.3。CHECKS 是本分支 checks 目录，W 是上面链接的 west.py、west.mjs 所在目录。A 和 K 各包含 coach 与 result.json，A 另含原版资源。SHORT 为原始短测模板，INPUTS 为原始输入目录，SEED 为固定合成档。WORK 是源码树外的私有空目录。CORE 取允许使用的一枚空闲逻辑核。单核运行，SCHED_IDLE、nice 19、空闲 I/O，模拟每 8 个固定步在宿主限速，目标约四分之一核。启动加载也在空闲调度下。无渲染锁请求，不得作为速度基准。一次只跑一个场景。

```sh
set -eu
umask 077
T="$CHECKS/m02-72-k-wake-20261228"
C="$CHECKS/p0-127-motion-20261228"
run_local_rail() {
  chrt --idle 0 nice -n 19 ionice -c 3 taskset -c "$CORE" python3 -B "$T/native.py" \
    "$C" "$W" "$A" "$K" "$SHORT" "$INPUTS" "$SEED" "$WORK/$1" "$1"
}
run_local_rail rider
run_local_rail wake
```

只需复核乘员时执行第一项。高站场景在原有合成站台正常读档，第 150 步后点召车，至 4,350 步即止。它没有恢复到半空中。低站场景 232 步，两次上、下车并在其间正常步行。两者均用模拟 DOM 触发原按钮回调，键盘走原输入处理，不能替代真触屏、真实渲染和设备验收。

## 只读提取

WEB71 和 BASEWEB 分别为已完成记录写入的 K、A 的本地浏览器观察目录，K67 是旧原生记录目录。没有这些私有输入时使用已脱敏的数值和离线核验器。提取路径必须尚不存在。重跑时耗、主机记录摘要可能不同。

```sh
python3 -B "$T/extract.py" "$K/coach" "$WEB71" "$WORK/rider" "$WORK/export"
python3 -B "$T/legacy.py" "$K/coach" "$K67" "$BASEWEB" "$WEB71" "$WORK/export/legacy.json"
```

初次低站加载在第 0 步因观察器查了外部未初始化的 Rapier 模块而停止。现从游戏实际使用的 Vite SSR 模块核对世界实例与版本。初次井内观察器在第 0 步因 JS 片段与下一行括号连读，触发求解器身份断言，已补语句边界。两次均未承认任何有效步，断言均保留，重启各自用全新目录。

## 冻结及回退

全部变更只在检查目录及进度记录。停用观察器或回退本分支证据提交即可。原 B25、G、正式地图、main、develop、PR 1–6、NO-GO 双挡架、0–5.8 米及 Android 签发保持冻结。未新增轨道，未降画质。原始日志、浏览器资料、私包、存档、资源和游戏源码不入库。
