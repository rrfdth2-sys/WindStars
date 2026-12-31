# 离线核验步骤

从本阶段目录执行校验，Python 需要启用断言。机器上的原生夹具只用于模拟、时序与数据结构，不提供设备图像证据。

```bash
set -eu
sha256sum -c SHA256SUMS
python3 -B analyze.py | cmp - summary.json
node check-report.mjs native-cpu-only.json
node check-core.mjs
```

复建 Windows 预览包时，先按 [RECOVER.zh-CN.md](RECOVER.zh-CN.md) 验证私有原件。若确需重现原生实验，在同一复建路径继续。HOST 指向 [原有 CPUOnly 宿主](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)，脚本会校验 SHA-256 `c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086`。路径均用绝对路径。复测请保留自己的新证据，不要覆盖已提交样本。

```bash
set -eu
umask 077
cd "$SCRIPTS"
for kind in stock native
do
  python3 -B build.py "$REC/base" "$REC/build" "$WORK" "$kind"
done
export NODE_PATH="$REC/build/node_modules"
export OMP_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
for arm in A1 B A2
do
  kind=stock
  if [ "$arm" = B ]; then kind=native; fi
  timeout 175s nice -n 13 taskset -c 7 node --v8-pool-size=1 --max-old-space-size=3240 native.mjs "$WORK/$kind" "$WORK/actual.json" "$WORK/$arm.json" "$arm" "$HOST"
done
node check-report.mjs "$WORK/actual.json"
node check-save.mjs "$WORK/actual.json" "$WORK/io"
nice -n 13 taskset -c 8 node --v8-pool-size=1 replay-cost.mjs "$WORK/actual.json" "$WORK/overhead.json"
python3 -B fault.py "$AUDIT/WindStars-CloudBrook-876-Trace-Private-20261231" "$WORK/actual.json" "$WORK/faults"
```

绑核编号适用于本次 0–8 号核的容器。机器过慢时 10 秒截止可能早于跨区，应报告窗口不足。原生宿主的时钟和空绘制特性有意与真实浏览器分开。完整原始样本已留档，无需为复算而运行原生路线。

one-web.py 与 check-web.mjs 仅用于已有的指定 Linux Chromium 文件和独占锁。该入口未在本次获得实绘许可窗口。collect.py 是本次一次性脱敏汇集脚本，要求已保存的私有包和独立回读身份。只读验证用 analyze.py 即可。
