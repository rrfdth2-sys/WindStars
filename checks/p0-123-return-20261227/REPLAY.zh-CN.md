# P0-123 复核

从本文件所在的 checks 子目录运行。用 Python 3.12，保持断言开启。仓库不含私有源包、原始地图、模型、逐步坐标、存档或可运行分发包。

## 不需要私有文件的复算

```bash
set -euo pipefail
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - measurements.json
python3 -B sensitivity.py | cmp - sensitivity.json
python3 -B negative.py
```

最后一项要求 30 个特意篡改的用例全部被拒。包括在两个相邻步间移动一次查询，保持总数不变。四份 A3、B3、B4、A4 文件的 frames 行依次存储整步墙钟、整步线程 CPU、求解墙钟、全量索引数、查询数、步末建树数、按需请求数、显式建树数、延后计数、控制器数、各次索引的墙钟和线程 CPU 二元组。时间均为微秒，汇总改为毫秒。原始记录的 SHA-256 用于核对特定次实测，新运行的计时和原始摘要自然会变化。

## 授权云端的私有重放

只对已校验的 63 源包使用，依赖原环境 Node 24.24.0、已锁定的 node_modules 和 Git。所有变量使用绝对路径。S 指向 63 私有候选根目录，含 coach、runner/web、result.json、flags.json。I 是 63 的区划与植物输入根目录，Y 是 P0-121 的 boundary 私测目录，含固定 yard.mjs、host.ts 和 input.json。SEED 是原 69 站点种子，RAW65 是 65 的完整私测压缩记录目录。D 是尚不存在且位于源码和检查目录之外的私有输出目录。运行前确认共享资源空闲，不并行跑场景。

```bash
set -euo pipefail
umask 077
export GOMAXPROCS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 RAYON_NUM_THREADS=1 UV_THREADPOOL_SIZE=1
W="$S/runner/web"
T="$W/v01f/return-closed.json"
python3 -B census.py "$T" | cmp - census.json
python3 -B deck.py "$T" | cmp - deck.json
nice -n 19 python3 -B separation.py "$T" "$RAW65" | cmp - separation.json
python3 -B prepare.py "$S" "$D"
python3 -B lift.py "$D/lift.mjs"
python3 -B keep.py --make "$D/keep.mjs"
for mode in A B off
do
  root="$D/coach"
  if [ "$mode" = A ]; then root="$S/coach"; fi
  nice -n 19 node geometry.mjs "$root" "$W" "$I" "$mode" "$D/geom-$mode.json"
  if [ "$mode" != off ]; then
    nice -n 19 node "$D/keep.mjs" "$root" "$W" "$I" "$mode" "$D/keep-$mode.json"
    nice -n 19 node "$D/lift.mjs" "$root" "$W" "$I" "$mode" "$D/lift-$mode.json"
  fi
done
nice -n 19 node interfaces.mjs "$D/coach" "$W" "$I" B "$D/interfaces.json"
python3 -B verify_geometry.py "$D" | cmp - geometry.json
python3 -B verify_lift.py "$D" | cmp - lift.json
python3 -B keep.py "$D" | cmp - keep.json
python3 -B driver.py "$Y" "$S" "$D/coach" "$I" "$SEED" "$D" A3 B3 B4 A4
python3 -B export.py "$D" "$D"
python3 -B - "$D" > "$D/new-measurements.json" <<'PY'
from pathlib import Path
import verify,json,sys
verify.rig()
p=Path(sys.argv[1])
data=[json.loads((p/(k+'.json')).read_bytes()) for k in ['A3','B3','B4','A4']]
print(json.dumps(verify.run(data),indent=2))
PY
```

prepare.py 只在新目录应用运行补丁并做无输出类型检查。生成的 result.json 仅向组件提供摘要和 SSR 开关。driver.py 复用已固定的原生输入和既有障碍注入边界，关闭调用栈收集，加入只读计数及计时。私有运行的场景记录不应上传。

## 生产构建与撤回

P 指向 70 个原静态文件的根目录，O 是原 69/83–85 的 observe.mjs，CSS 是 103 的 walk.css。脚本校验所有输入，在新目录验证运行差分和构建文件锁。正式目录不写入。使用上面的环境和 D。

```bash
for mode in on off reverse
do
  python3 -B production.py "$S" "$I" "$P" "$O" "$CSS" "$D/build-$mode" "$mode"
done
python3 -B - "$D" <<'PY'
from pathlib import Path
import json,sys
for mode,entry in json.loads(Path('production.json').read_bytes()).items():
    assert json.loads((Path(sys.argv[1])/('build-'+mode)/'proof.json').read_bytes())==entry
print('build checks passed')
PY
```

reverse 在全新副本中按相反顺序撤去两份补丁，重建后将原固定资产和 CSS 在内存中组合比较。开关关闭只能恢复物理行为。若要逐字节恢复，应使用原包或完整撤回后的构建。三个模式都不授予任何路线，也不启动浏览器。
