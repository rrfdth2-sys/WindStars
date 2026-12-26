# 复验与范围

## 无须游戏数据

在本目录执行 `python3 -B audit.py`，按每一行原始微秒数复算统计、逐步比对计数、核对校验清单。脚本成功表示证据一致，发布仍为 HOLD。CSV 每行对应一步，第一行是列名。列为墙钟、线程 CPU、Rapier 内层求解耗时（均为微秒）、查询次数和全树重建增量。后者对应用累计值求差，剔除启动时已建的一棵树，保留显式和步进更新。原生求解每步恰好一次。

- 原生各组顺序均为 A1、B1、B2、A2。A 是原 69，B 是仅应用本补丁的 78。每趟独立进程，固定在同一对逻辑 CPU。每一相位把同侧两趟的单步汇总，按升序取第 ceil(0.95 × n) 项，输出毫秒。results.json 各相位的 span 为两端均包含的步号，ABBA 保留逐趟的墙钟和线程 CPU。草原前 30 步和站台前 24 步只用于落稳，仍保留在 CSV。Q、W 从真实按键开始划段，站停只取车速为零的关门和开门静止段。
- 草原沿用 74 的完整地图计时驱动，查询记录 sealed-cells 读数的逐步差分。站台沿用 67 的原生服务和实际乘降控制器，记录查询管线十种方法外层调用。两种口径分别做 A/B 比对，不能互相作差。站台第 390、391 步的查询差异明确留在原始表及复算断言里。控制器、物理循环及地图仍取 69 或单补丁候选。
- 生产入口分别用原版与候选的 play.mjs 启动。两个独立新档按先 A 后 B 运行，480 × 300、DPR 1、画质 2、Linux Chromium 158 软件 WebGL。entry.json 只含脱敏计数、耗时和相对位移。Web 的 cpu 字段为 JS 整帧回调耗时，原生的 cpu 使用 process.threadCpuUsage。Web 每帧六步是实测现象，未改写时钟、帧间隔或步长。每段帧数很少，勿外推真机帧率。两次入口期间，独立核上另有构建、源头核查或安全功能测试。
- 原生站台使用与 69 生产站台测试同源的合成存档，只提供站台起点。未预放已到站列车。按正常召车按钮行驶 692 步，停稳后开板，真实控制器行走、落座、起身、离车并收板。非渲染原生测试未解码贴图，模型和贴图在生产 Web 中核验。未跑草原到站台的全程、真实个人档或载客往返。

## 持有受控原输入时

Node 24.24.0、Python 3.12、Git、原锁定依赖，使用新的同盘临时目录 W。每个变量均为绝对路径。D 为本目录，T74 为独立提交 `8ad71135eb29cd02c9ce06d4703205493188f8ee` 对应的 74-r8 目录，仅复用已锁定测试工具。K 为原 57 的 r8-unified-20261226。BASE 为原 69 的 on 构建目录，STAGE 为其含 package-proof.json 的启动器父目录。DR 为 70 的原始 A 组驱动目录，N65 为 65 的 native，N67 为 67 的 seal。REC 和 SEED 为原恢复资料和合成起点。CHROME 为本机离线浏览器。所有生成目录必须不存在，禁止原地编辑硬链接。

```bash
set -euo pipefail
umask 077
mkdir "$W"
cd "$W"
P="$W/driver"
python3 "$D/prepare.py" "$T74" "$P"
for mode in on off; do
  node "$P/build.mjs" "$K" "$BASE" "$REC" "$W/$mode" "$mode"
done
python3 "$D/prepare.py" "$T74" "$P" "$W/on" "$W/stage"
python3 "$P/stage.py" "$STAGE" "$W/on" "$W/stage"
python3 "$D/prepare.py" "$T74" "$P" "$W/on" "$W/stage" ready
node "$D/survey.mjs" "$P"
node "$D/trace.mjs" "$P"
for arm in A B; do
  root="$BASE"
  pack="$STAGE/WindStars-R8-69"
  if [[ $arm = B ]]; then root="$W/on"; pack="$W/stage/WindStars-R8-78"; fi
  node "$pack/play.mjs" --verify
  taskset -c 0-4 node "$P/entry.mjs" "${arm}1" "$pack" "$W/entry-${arm}1" "$CHROME"
  node "$P/survey.mjs" "$arm" survey "$K" "$DR" "$root" "$REC" "$SEED" "$W/scan$arm"
  taskset -c 6,7 node "$D/station.mjs" "$arm" safety "$K" "$N67" "$N65" "$root" "$REC" "$SEED" "$W/safety-$arm"
done
for lane in grass station repeat; do
  for id in A1 B1 B2 A2; do
    arm=${id:0:1}
    root="$BASE"
    if [[ $arm = B ]]; then root="$W/on"; fi
    if [[ $lane = station ]]; then
      taskset -c 6,7 node "$D/station.mjs" "$arm" station "$K" "$N67" "$N65" "$root" "$REC" "$SEED" "$W/$lane-$id"
    else
      taskset -c 6,7 node "$P/replay.mjs" "$arm" grass "$K" "$DR" "$root" "$REC" "$SEED" "$W/$lane-$id"
    fi
  done
done
for arm in A B; do
  root="$BASE"
  if [[ $arm = B ]]; then root="$W/on"; fi
  taskset -c 6,7 node "$P/trace.mjs" "$arm" station "$K" "$N67" "$N65" "$root" "$REC" "$SEED" "$W/trace-$arm"
done
mkdir "$W/output"
python3 -B - "$W" <<'PYTRACE'
import json,sys
from pathlib import Path
w=Path(sys.argv[1])
d={}
for arm in 'AB':
 r=json.loads((w/('trace-'+arm)/'private.json').read_bytes())
 ref=json.loads((w/('station-'+arm+'1')/'private.json').read_bytes())
 assert r['ticks']==395 and all(x['reads']==y['reads'] and x['full']==y['full'] and x.get('heads')==y.get('heads') and x.get('shapes')==y.get('shapes') for x,y in zip(r['samples'],ref['samples']))
 d[arm]=dict(ticks=r['ticks'],driver=r['test'],source=r['source'],counters=r['trace78'],matchingReferenceTicks=395)
(w/'output/trace.json').write_text(json.dumps(d,indent=1)+chr(10))
PYTRACE
python3 -B "$D/inventory.py" "$BASE" "$W" > "$W/output/inventory.json"
python3 -B "$D/export.py" "$W" "$W/output" entry grass station repeat safety
cp "$D/audit.py" "$D/tie-on-69.patch" "$W/output/"
for mode in on off; do cp "$W/$mode/verification.json" "$W/output/$mode.json"; done
python3 -B "$W/output/audit.py" --compute > "$W/output/results.json"
```

实测时间会随主机负载变化。对回退使用原 69，或先逆向撤销补丁再构建 off。私有目录、驱动中的世界数据和种子不进入仓库。
