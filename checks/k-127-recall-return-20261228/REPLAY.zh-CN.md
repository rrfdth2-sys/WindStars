# K 双补丁复核与撤销

## 无需私有游戏的离线复核

在本报告目录使用 Bash、sha256sum 和 Python 3.10+，W 指向游戏树外新建的私有空目录，使用绝对路径。先审阅下方附录。命令只在 W 中提取七段检查代码和两个原补丁，不运行游戏。禁用 Python 优化选项。

~~~sh
set -eu
umask 077
sha256sum -c SHA256SUMS
REPORT=$PWD
CHECKS=$(dirname "$REPORT")
T="$W/tools"
python3 -B - "$T" <<'PY'
from pathlib import Path
import sys,re
out=Path(sys.argv[1])
out.mkdir()
src=Path('REPLAY.zh-CN.md').read_text()
tools=re.findall(r"~~~python\n# file: ([a-z]+\.py)\n(.*?)\n~~~",src,re.S)
assert len(tools)==7 and sorted(k for k,_ in tools)==[x+'.py' for x in ('audit','bounds','export','fresh','native','stage','web')]
for name,body in tools:
    compile(body,name,'exec')
    (out/name).write_text(body+'\n')
PY
cp recall.patch return.patch "$T/"
python3 -B "$T/audit.py" "$CHECKS"
~~~

仅凭本目录可复算连续步号、换向及按钮窗口、制动、里程、活动账目、离地、最近点界值并拒绝 21 份故意损坏的内存样本。保留同级 73、75、东坡目录时还会逐行比较早期记录。完整几何最近点搜索、旧档逐键不变和原始车体字段比对需要私有材料。

## 从准确 K 重建同一候选

使用 [127 的固定构建器](../p0-127-motion-20261228/build.py)和 [127K 正反向记录](../p0-127-motion-20261228/replay.zh-CN.md)。从 [73](../m02-73-k-recall-20261228/REPLAY.zh-CN.md)、[75](../m02-75-k-walk-20261228/REPLAY.zh-CN.md)和[东坡](../m03-return-127k-20261228/REPLAY.zh-CN.md)沿用同一套授权输入及依赖。只取检查材料，别把这些目录中的其他候选应用到游戏。所有路径均为绝对路径。Linux 环境使用 Node 24.24.0、Python 3.12.16、Rapier 0.17.3，工具可用 Git、util-linux。源树与 W 所在文件系统需支持原构建器对公开资源和运行时的硬链接。

|变量|只读来源|
|---|---|
|A、K|A 为 R8-63 构建根。K 为独立纯 127/127K 根，含 coach、原依赖链接、flags.json 和 result.json。均须通过整树校验。|
|INPUTS、PUB、OBS、CSS、ENTRY|原场景输入目录、70 项静态资源、83/85 观察入口、原步行样式、R8-63 启动器目录。CORE 取一个可用空闲逻辑核。|
|M、OLD|[M02-63 检查](https://github.com/rrfdth2-sys/WindStars/tree/54946666744e73fb7a04f08e4ecc4f8946621537/checks/m02-63-tide-20261227)及 73 复核所用 WORK，供隔离回归和跑完后的高站冷启比较。|
|H、SEED|75 的 run3 私有宿主目录、原合成种子。启动阶段只用 H 的 yard.mjs、host.ts、input.json 三份固定模板。历史数值日志只由跑完后的导出器读取。|
|PACK、CHROME|[74 核验的 K 原包](https://github.com/rrfdth2-sys/WindStars/commit/66d5f1d5db87307197d0deb7baf4591e5cd93da3)与东坡检查同一 Linux Chromium。仅第二种入口需要 PACK。|
|G66|[只读轨线采样器](https://github.com/rrfdth2-sys/WindStars/blob/3c324550f2d7eea0e8542de2c7dc81fb419226a5/checks/m02-66-walk-20261227/geometry66.cjs)。不应用 66 补丁。|

接续同一 shell。W/candidate 应不存在。只复现候选与清单时到这里即可。无需 H、OLD、M、SEED、G66、PACK 或 CHROME。

~~~sh
Q="$CHECKS/m02-73-k-recall-20261228"
D="$CHECKS/m02-75-k-walk-20261228"
R="$CHECKS/m03-return-127k-20261228"
C="$CHECKS/p0-127-motion-20261228"
J="$W/candidate"
idle_rail_check() {
  chrt --idle 0 nice -n 19 ionice -c 3 taskset -c "$CORE" "$@"
}
idle_rail_check python3 -B "$C/patchcheck.py" "$A/coach" "$C/motion.patch" "$C/kinematic.patch" --expected 3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9 > "$W/chain.json"
cmp "$W/chain.json" "$REPORT/chain.json"
idle_rail_check python3 -B "$T/stage.py" "$K" "$J"
cmp "$J/stage.json" "$REPORT/stage.json"
(cd "$J/coach" && idle_rail_check node --v8-pool-size=1 node_modules/typescript/bin/tsc --noEmit --pretty false)
idle_rail_check python3 -B "$C/build.py" "$A" "$J" "$INPUTS" "$PUB" "$OBS" "$CSS" "$ENTRY" "$W/web" on
cmp "$REPORT/build.json" "$W/web/proof.json"
(cd "$W/web/runner" && node play.mjs --verify)
~~~

## 开关、断言和原菜单

先作原私测关闭 127/127K 的对照，再对比无私测开关的普通 Vite 输出。三个故意过期的文件都只在临时副本替换。末两组使用既有隔离夹具，不向本局送任何状态。

~~~sh
idle_rail_check python3 -B "$C/build.py" "$A" "$J" "$INPUTS" "$PUB" "$OBS" "$CSS" "$ENTRY" "$W/off" off
cmp "$REPORT/off.json" "$W/off/proof.json"
idle_rail_check python3 -B "$T/bounds.py" "$K" "$J" "$W" > "$W/bounds.json"
cmp "$REPORT/bounds.json" "$W/bounds.json"
idle_rail_check node "$R/menu.cjs" "$K/coach" "$J/coach" "$INPUTS/field-habitat-v1/districts.json" "$INPUTS/flora.json" > "$W/menu.json"
cmp "$REPORT/menu.json" "$W/menu.json"
idle_rail_check node --v8-pool-size=1 "$Q/logic.mjs" "$K/coach" "$J/coach" "$OLD" > "$W/logic.json"
cmp "$Q/logic.json" "$W/logic.json"
idle_rail_check python3 -B "$Q/regression.py" "$M" "$K" "$J" > "$W/regression.json"
cmp "$Q/regression.json" "$W/regression.json"
~~~

## 按生产入口检查

云端串行、离线。第一组复用构建器的启动脚本。第二组只读核实 K 包、原运行时与启动器，在 W 的副本仅替换清单摘要并走首次高画质入口。第三组再用该入口及单独的合成旧档实际收起、展开游记、选择和退出。临时浏览器配置在系统临时目录中，与个人浏览器完全隔离。不要用个人存档。锁被占用时等空闲再跑，不并发渲染。

~~~sh
render_one() {
  flock -n /tmp/windstars-render-serial.lock nice -n 19 ionice -c 3 python3 -B "$@"
}
(cd "$W/web/runner" && render_one "$T/web.py" "$R/web.mjs" "$CHROME" "$H/input.json" "$W/screens")
render_one "$T/fresh.py" "$PACK" "$W/web" "$CHROME" "$W/first-open"
(cd "$W/first-open" && render_one "$T/web.py" "$R/web.mjs" "$CHROME" "$H/input.json" "$W/desktop")
~~~

依次查看 W/screens/web.json、W/first-open/result.json、W/desktop/web.json。核对清单、控件、质量档、旧键、退出后的 HUD 及错误数组。截图摘要只作当次留证，不要求不同帧像素相同。保留渲染器显示的实际问题，不据软件渲染耗时计算硬件帧率。

## 单次低站至高站联测

先运行独立几何采样。新宿主只取 75 到 ore-upper 的 15 条指令，续接游记菜单和按箭头操作，站稳后用原控件。它从低站合成档正常恢复一次，随后禁止再次定位。历史轨迹不驱动本局。只接受 JOINT_RECORDED，遇到站位、控件或物理断言失败即停止，不能从途中续写。复现导出时采用 NumPy 2.3.5、SciPy 1.17.0、zlib 1.4。

~~~sh
test "$(sha256sum "$G66" | cut -d' ' -f1)" = a045496d8db23885af1c5d98f4dad6ff4a05147246945b8430546caaa46c8a0c
idle_rail_check node --v8-pool-size=1 "$G66" "$J/coach" "$W/geometry.local.json"
idle_rail_check python3 -B "$T/native.py" "$H" "$D" "$R" "$J" "$W/web" "$INPUTS" "$SEED" "$W/run"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
idle_rail_check python3 -B "$T/export.py" "$W" "$OLD" "$H" "$W/reduced"
cmp "$REPORT/trace.csv.gz" "$W/reduced/trace.csv.gz"
cmp "$REPORT/journey.json" "$W/reduced/journey.json"
~~~

gzip 使用零时间戳。压缩库不同须另核对解压后内容，保留差异。W/run 和完整几何留在私有环境。空白面板字段没有观测值，第 294 步以前部分字段未采集。表中 restore 为每次求解后恢复临时屏蔽，和启动读档分开统计。消息回调在求解步计数更新前发生，可比对应表格步号早一。按键时间指已完成的步号。

## 独立回退

最简单的回退是停用候选，原 K 从未被改写。要保留其中一项，可在已核对的临时候选 coach 内选以下一行指定要撤回的补丁，再执行检查和撤回。stage.json 记录两条回退链的全部整树摘要。撤回后旧元数据、清单和已构建网页不再代表该副本，重新生成单项时使用对应原版 stage.py 与构建器。

~~~sh
remove=recall
# remove=return
(cd "$J/coach" && git apply --no-index --reverse --check "$REPORT/$remove.patch" && git apply --no-index --reverse "$REPORT/$remove.patch")
~~~

## 附录 · 检查与复算代码

<details>
<summary>audit.py</summary>

~~~python
# file: audit.py
"""Offline numerical audit. Run in this report's directory. An optional argument locates earlier checks."""
from pathlib import Path
import csv, gzip, hashlib, itertools, json, math, sys
if not __debug__:raise RuntimeError('Assertions required')
here=Path.cwd()
def read(name):return json.loads((here/name).read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rows(p):
 with (gzip.open(p,'rt') if p.suffix=='.gz' else p.open()) as f:return list(csv.DictReader(f))
def match(a,b):assert abs(a-b)<1e-8,(a,b)
def xyz(r):return [float(r[k]) for k in 'xyz']
def ranges(a,k,v):
 return [[int(z[0]['n']),int(z[-1]['n'])] for u,g in itertools.groupby(a,lambda r:r[k]) if u==v and (z:=list(g))]
j=read('journey.json');stage=read('stage.json');prod=read('build.json');off=read('off.json')
m=read('web.json');b=read('bounds.json');fresh=read('fresh.json')
assert stage['source']==prod['source']==off['source']==j['source']==b['source']=='572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'
assert prod['manifest']==j['manifest']==m['manifest']==fresh['manifest']==b['on']['manifest']
dsk=read('desktop.json')
assert dsk['launcher']==fresh['candidateLauncher'] and dsk['high'] and dsk['summaryToggle']
for name in ['controls','errors','manifest','title','hud','reselect','afterExit','entryVerified','oldUnchanged','quality','fresh','entries']:
 assert dsk[name]==m[name],name
assert sha(here/'chain.json')=='6c4965a4cee3f17bc592dd8dec7178ed10099e87ecb668cb4e482574e635d673'
assert read('chain.json')['chain'][-1]['source']==stage['parent']
assert sha(here/'menu.json')=='745ac27843b14bd4e4b543685515348679b99d53f5871b5a653e1efb427ed997'
assert prod['manifest']=='8b9dba583514dd49f275ea385bf23f66282f9263ebbcdb74fa9223146bee26f4'
assert prod['launcher']==m['launcher'] and m['oldUnchanged'] and m['reselect'] and m['entryVerified'] and not m['errors']
assert m['hud']=='↑ 出梯沿坡向北 · 6 m' and '出梯' not in m['afterExit'] and '结束指引' in m['controls']
assert fresh['quality']==m['quality']==2 and fresh['fresh'] and not fresh['errors'] and fresh['eastChoices']==0 and fresh['clearDisabled']
assert fresh['onlyChangedLine']==13 and fresh['verifiedMembers']==126
assert prod['effective']==57 and off['effective']==55 and b['off']['gateConstantFalse'] and b['defaultByteEqual']
assert all(v['entries']==101 and v['storage']==30 and v['copyReject']==6 and v['unchangedAssets']==70 and v['verified'][-1]=='OK 101 '+v['manifest'] for v in (prod,off))
assert stage['files']==854 and stage['pins']==79 and len(stage['changed'])==4 and stage['duplicateChecks']==10
for k,h in stage['patches'].items():assert sha(here/(k+'.patch'))==h
h=[x[1] for x in stage['history']]
assert h[1]==h[5]==h[9]==j['source'] and h[0]==h[6] and h[2]==h[4]==h[8] and h[3]==h[7]==stage['parent']
assert j['oldKeys']==8 and j['fleet']==[5,2] and j['receiver']==[True]*3 and j['buffers']==[True]*2 and not j['bypass']
assert j['inputs'][-3:]==[[4764,'call'],[4799,'call'],[4831,'stop-tide']]
assert j['trace']==sha(here/'trace.csv.gz')
data=rows(here/'trace.csv.gz')
def check(a):
 assert len(a)==j['steps']==j['solves']==j['restores']==4849
 assert all(r['n']==r['solve']==r['restore']==str(n) for n,r in enumerate(a,1))
 assert ranges(a,'panel','0')[-1]==[310,4704]
 assert all(r['v']==a[293]['v'] and r['s']==a[293]['s'] for r in a[237:294])
 assert ranges(a,'mounted','1')==[[56,250]]
 assert ranges(a,'gear','-1')==[[137,309],[4705,4786]]
 assert ranges(a,'air','1')==[[1,3],*j['strictGroundFailures']]==[[1,3],[311,325],[1338,1340],[4525,4525]]
 assert ranges(a,'lift','1')==[[1931,2213]] and all(x['support']=='1' for x in a[1930:2214])
 assert ranges(a,'call','1')==[[4705,4764],[4787,4799]]
 assert ranges(a,'stop','1')==[[4765,4786],[4800,4831]]
 assert ranges(a,'calling','1')==[[4765,4786],[4800,4836]]
 assert ranges(a,'grant','1')==[[4800,4831]] and ranges(a,'fault','user-stop')==[[4832,4849]]
 assert ranges(a,'button','原地换向')==[[4705,4764]] and ranges(a,'button','换向中')==[[4765,4786]]
 assert ranges(a,'button','召车中')==[[4800,4831]] and ranges(a,'button','制动中')==[[4832,4836]]
 assert all(x['button']=='召唤潮汐矿车' for x in a[4786:4799])
 assert [int(i) for i,g in itertools.groupby(a,key=lambda r:r['segment'])]==[0,*range(1,23),0]
 assert [[int(z[0]['n']),int(z[-1]['n']),int(i)] for i,g in itertools.groupby(a[294:],key=lambda r:r['segment']) if (z:=list(g))]==j['legs']
 assert sum(x['call']=='1' and bool(x['cue']) for x in a)==j['overlapWithGuidanceSteps']==19
 assert all(bool(x['cue'])==(2290<=n<=4723) and x['ground']!=x['air'] for n,x in enumerate(a,1))
 assert all(r['arm']=='brake' and r['grant']=='' and r['calling']=='0' and r['gear']=='-1' for r in a[4704:4764])
 assert all(r['gear']=='1' for r in a[4786:])
 assert all(r['ground']=='1' for r in a[4723:])
 assert a[2289]['cue']==m['hud'] and all(x['cue'][0] in '↑↗→↘↓↙←↖' for x in a[2289:4723])
 assert a[293]['arm']=='brake' and a[293]['reason']=='BERTH'
 for n,x in enumerate(a[294:],295):
  assert x['wall']==x['wet']==x['overlap']==x['mounted']==x['bypass']=='0'
  assert x['cap']=='1' and 0<float(x['floorGap'])<.5 and x['buffers']=='2'
  assert int(x['active'])==106+int(x['wake'])-int(x['retire'])
  if n<=4799:assert float(x['s'])==j['berth'] and float(x['v'])==0 and all(x[k]==a[293][k] for k in ['carX','carY','carZ'])
  if x['panel']=='1':
   assert x['lock']=='main' and x['occupied']=='0'
   if n<=4799:assert x['arm']=='brake' and x['grant']==''
  else:assert not any(x[k] for k in ['gear','arm','button','lock'])
 assert sum(x['active']!='106' for x in a[294:])==j['strict106Count']==3216
 assert max(int(x['active']) for x in a[294:])==j['maxActive']==1498
 assert [[int(z[0]['n']),int(z[-1]['n'])] for hit,g in itertools.groupby(a[294:],key=lambda x:x['active']!='106') if hit and (z:=list(g))]==j['strict106Failures']
 assert int(a[-1]['wake'])==int(a[-1]['retire'])==2835 and int(a[-1]['active'])==106
 assert all(float(x['v'])==0 for x in a[4799:4806]) and float(a[4806]['v'])>0
 assert float(a[4830]['v'])>0 and a[4831]['grant']=='0' and float(a[4835]['v'])>0
 assert all(float(x['v'])==0 and float(x['s'])==j['endMetres']<j['signal'] and x['arm']=='brake' for x in a[4836:])
 assert all(xyz(x)==xyz(a[-1]) for x in a[j['settledFrom']-1:])
 match(math.dist(xyz(a[-1]),j['station']),j['gap'])
 for group in ['total','east','ride']:
  t=j[group];points=list(map(xyz,a[t['first']-1:t['last']]))
  ds=[math.dist(x,y) for x,y in zip(points,points[1:])]
  match(sum(ds),t['metres']);assert max(ds)<.25
 for group in ('east','closed'):
  geo=j['geometry'][group]
  pts=[xyz(x)[::2] for x in a[geo['fromStep']-1:geo['toStep']]]
  step=max(math.dist(a,b) for a,b in zip(pts,pts[1:]))
  match(step,geo['maxStepXZ'])
  for item in geo['paths'].values():
   d=math.dist(xyz(a[item['n']-1])[::2],item['refXZ'])
   match(d,item['sampleXZ']);match(d-(step+item['maxRefChord'])/2,item['minBoundXZ'])
   assert item['minBoundXZ']>0
check(data)
bad=[(238,'gear','1'),(1932,'support','0'),(2289,'solve','0'),(2301,'cue',''),(2700,'segment','9'),(3999,'z','0'),(4525,'air','0'),(4525,'ground','1'),(4650,'wet','1'),(4706,'call','0'),(4724,'cue','↑'),(4750,'s','2'),(4764,'arm','power'),(4770,'grant','1'),(4771,'stop','0'),(4786,'gear','1'),(4799,'button',''),(4807,'v','0'),(4832,'fault',''),(4832,'grant','1'),(4849,'v','1')]
for n,k,v in bad:
 a=data.copy();a[n-1]={**a[n-1],k:v}
 try:check(a)
 except AssertionError:continue
 raise ValueError((n,k))
print('Verified 4849 steps, 22 legs, 19-step button overlap, 23-step reversal and braking. Mutations rejected:',len(bad))
folder=Path(sys.argv[1]) if len(sys.argv)>1 else here.parent
d=folder/'m02-75-k-walk-20261228';r=folder/'m03-return-127k-20261228';q=folder/'m02-73-k-recall-20261228'
if not all(p.is_dir() for p in (d,r,q)):
 print('Optional earlier checks unavailable')
else:
 def compare(a,b,keys):
  assert len(a)==len(b)
  for x,y in zip(a,b):
   assert all(x[k]==y[k] for k in keys.split()),(x['n'],y['n'])
 compare(data[:294],rows(d/'low.csv'),'n x y z s v gear arm reason mounted cap ground lock occupied')
 old=sorted([x for tag in ['deep','mine','surface'] for x in rows(d/(tag+'.csv')) if int(x['n'])<=2289],key=lambda x:int(x['n']))
 compare(data[294:2289],old,'n x y z layer air wall support floorGap active')
 east=rows(r/'hud.csv.gz')[23:]
 compare(data[2288:4764],east,'x y z layer ground wall overlap cap call bypass')
 assert all(x['segment']==y['i'] for x,y in zip(data[2288:4764],east))
 assert sha(q/'logic.json')=='686c913b365a0ef512463009645bfc5c98a6767619e4b105ae54a1de80b0ccb6'
 assert sha(q/'regression.json')=='00209eb12357d9635dba5d43f21df72ebea9b20f4356cf7530936e75ddaf93d7'
 assert [int(x['n']) for x,y in zip(data[2288:4764],east) if x['active']!=y['active']]==list(range(2289,2300))
 hints=rows(r/'controls.csv')
 assert len(hints)==j['decisions']==406
 assert all(data[int(e['n'])+2265-1]['cue']==e['cue'] for e in hints)
 compare(data[-86:],rows(d/'train.csv')[-86:],'s v gear arm reason call stop calling grant fault button lock occupied')
 compare(data[-50:],rows(q/'high.csv')[-50:],'s v gear arm reason call stop calling grant fault occupied')
 print('Compared 2289 low/approach steps, 2476 east positions, 406 cues, 86 panel samples and 50 cold-call samples')
~~~

</details>

<details>
<summary>stage.py</summary>

~~~python
# file: stage.py
"""Verify both independent K patches in a new, private working directory."""
from pathlib import Path
from hashlib import sha256
import json, os, shutil, subprocess, sys
if not __debug__: raise RuntimeError("Assertions must be enabled")
here=Path(__file__).resolve().parent
K='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
A='d928e3c7ab7f320a4376b0fabd5a0af739fa59a89026a059e4587c36f6ead333'
B='d29b3d86e9e39021316d46ec528bbefec89befaba7c40e15039ccba51619454e'
patches={'recall':'fb624e3c3414b4df9cb4b6298ad30508ddb3a79fb0c7b4997346ec844a45a07f',
         'return':'7be39ba08d13d908a4431f5f8afe778f276935be319cfc5a8eeb8786a3b5877d'}
flags='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
builder='tools/m04-69.mjs'
runtime=['src/cartography/m02-world-ride.ts','src/cartography/rail-hold.ts','src/preview/m04-tour/guide.ts']
def sha(b):return sha256(b).hexdigest()
def inventory(root):
 d={}
 for top in root.iterdir():
  if top.name=='node_modules':continue
  for p in ([top] if top.is_file() else top.rglob('*')):
   assert not p.is_symlink()
   if p.is_file():d[p.relative_to(root).as_posix()]=p.read_bytes()
 assert len(d)==854
 return d
def digest(d):
 h=sha256()
 for path,b in sorted(d.items()):h.update(path.encode()+b'\0'+b+b'\0')
 return h.hexdigest()
def pins(d):
 v=json.loads(d[builder].decode().split('const proof=',1)[1].split('\nfunction attachRidge',1)[0])['files']
 assert all(sha(d[p])==s for p,s in v.items())
 return v
def stage(k,dest):
 os.umask(0o077)
 base=inventory(k/'coach')
 cfg=json.loads((k/'result.json').read_bytes())
 assert digest(base)==cfg['source']==K and len(cfg['observed']['effective'])==57
 assert sha((k/'flags.json').read_bytes())==flags
 assert not dest.exists() and not dest.is_relative_to(k)
 src={p:(here/(p+'.patch')).read_bytes() for p in patches}
 assert {p:sha(v) for p,v in src.items()}==patches
 dest.mkdir()
 root=dest/'coach'
 for name,b in base.items():
  file=root/name
  file.parent.mkdir(exist_ok=True,parents=True)
  file.write_bytes(b)
 history=[]
 def change(p,rev=False):
  cmd=['git','apply','--no-index','--whitespace=error-all']+(['--reverse'] if rev else [])
  def call(check=False,expect=0):
   r=subprocess.run(cmd+(['--check'] if check else [])+['-'],input=src[p],cwd=root,capture_output=True)
   assert r.returncode==expect,r.stderr
  call(True);call();call(True,1)
  tree=inventory(root)
  assert set(base)==set(tree)
  history.append([('-' if rev else '+')+p,digest(tree),len(pins(tree))])
  return tree
 one=change('recall')
 assert digest(one)==A
 both=change('return')
 assert digest(change('recall',True))==B and change('return',True)==base
 two=change('return')
 assert digest(two)==B and change('recall')==both
 assert change('return',True)==one and change('recall',True)==base
 assert change('return')==two and change('recall')==both
 delta={x:[sha(base[x]),sha(both[x])] for x in sorted(base) if base[x]!=both[x]}
 assert list(delta)==runtime+[builder]
 assert [both[p] for p in runtime]==[one[runtime[0]],one[runtime[1]],two[runtime[2]]]
 before=pins(base);after=pins(both)
 assert len(after)==79 and sorted(x for x in before.keys()|after.keys() if before.get(x)!=after.get(x))==runtime
 assert after=={**pins(one),runtime[2]:pins(two)[runtime[2]]}
 mod=root/'node_modules';mod.mkdir()
 for p in (k/'coach/node_modules').iterdir():
  if p.is_symlink(): (mod/p.name).symlink_to(p.resolve(strict=True))
 cfg.update(baseSource=K,source=digest(both),sourceDiff=delta)
 shutil.copyfile(k/'flags.json',dest/'flags.json')
 (dest/'result.json').write_text(json.dumps(cfg,indent=1)+'\n')
 proof=dict(parent=K,patches=patches,source=digest(both),files=len(both),changed=delta,flags=flags,
   effective=57,pins=len(after),history=history,duplicateChecks=len(history),orderIndependent=True,baselineUnchanged=inventory(k/'coach')==base)
 assert proof['baselineUnchanged']
 (dest/'stage.json').write_text(json.dumps(proof,indent=2)+'\n')
 print(proof['source'])
if __name__=='__main__':stage(*(Path(p).resolve() for p in sys.argv[1:]))
~~~

</details>

<details>
<summary>bounds.py</summary>

~~~python
# file: bounds.py
"""Prove the non-opt-in Vite output matches K. Check both private gates and reject stale pins."""
import json,os,subprocess,sys,re,shutil
from pathlib import Path
from stage import digest,inventory,sha,runtime,K,builder
if not __debug__:raise RuntimeError('Assertions required')
k,j,w=map(lambda v:Path(v).resolve(),sys.argv[1:])
os.umask(0o077)
def read(f):return json.loads(f.read_bytes())
def table(x):return {p.relative_to(x).as_posix():sha(p.read_bytes()) for p in sorted(x.rglob('*')) if p.is_file()}
def clean_build(root,out):
 assert not out.exists() and not any(root.glob('.env*'))
 subprocess.run(['node','--v8-pool-size=1','node_modules/vite/bin/vite.js','build','--config','vite.config.ts','--outDir',out,'--base','./'],check=True,cwd=root,env=dict(PATH=os.environ['PATH'],HOME=str(w),LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1'),stdout=subprocess.DEVNULL)
def scripts(d):return '\n'.join(f.read_text() for f in d.rglob('*.js'))
assert digest(inventory(k/'coach'))==K
expected=read(j/'stage.json')['source']
assert digest(inventory(j/'coach'))==expected
scratch=w/'guard-copy'
shutil.copytree(k/'coach',scratch,symlinks=True)
clean_build(scratch,w/'default-K')
if not (w/'default').exists():clean_build(j/'coach',w/'default')
same=table(w/'default-K')
assert len(same)==5 and same==table(w/'default')
assert not any(s in scripts(w/'default') for s in ['东坡绕行','原地换向','六境游记','m02-rail-controls','Unexpected S43'])
# No modification to the candidate or earlier copies. In this separate clone each stale module must fail at its own hash.
for x in [builder]+runtime:shutil.copyfile(j/'coach'/x,scratch/x)
probe="""import{tour69}from './tools/m04-69.mjs';import{readFileSync}from 'node:fs';
const env={...JSON.parse(readFileSync('../candidate/flags.json')),WS_M04_69:'1',WS_M02_UNIFIED:'1',
WS_M02_DISTRICT_SHA256:'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
WS_U01_FLORA_SHA256:'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c',
WS_M02_SHAFT_PIN:'4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40'};
try{console.log(tour69(env)[0].name)}catch(e){console.log(e.message.split('\\n')[0]);process.exitCode=1}"""
def check(reason='private-m04-69'):
 p=subprocess.run(['node','--input-type=module','-'],input=probe,text=True,cwd=scratch,capture_output=True)
 assert p.returncode==(reason!='private-m04-69') and p.stdout.strip()==reason,(p.returncode,p.stdout,p.stderr)
check()
for x in runtime:
 shutil.copyfile(k/'coach'/x,scratch/x)
 check(x)
 shutil.copyfile(j/'coach'/x,scratch/x)
check()
assert digest(inventory(scratch))==expected
# Extract from the actual minified button branch, never infer a gate from the presence of localized text.
def gate(mode):
 web=w/mode/'runner/web'
 b=read(w/mode/'proof.json')
 assert b['source']==expected and b['storage']==30 and b['copyReject']==6
 assert b['mounts']['makeM04Tour(']==1 and b['mounts']['m04tour.step(']==1
 observed=read(w/mode/'observed.json')['effective']
 assert len(observed)==(57 if mode=='web' else 55)
 for key in ('VITE_WS_PRIVATE_P0_RAIL_127','VITE_WS_PRIVATE_P0_TIDE_127K'):
  assert observed.get(key)==('1' if mode=='web' else None)
 assert scripts(web).count('东坡绕行')==1
 s=next((web/'assets').glob('m02-dual-entry-*.js')).read_text()
 p=s.index('?"原地换向"')
 name=re.search(r'\.direction===-1&&![\w$]+\(\)&&([\w$]+)\(\)',s[p-150:p])[1]
 start=s.index('function '+name+'(')
 gate=s[start:s.index('}',start)+1]
 if mode=='off':assert re.fullmatch(r'function [\w$]+\(\)\{return [\w$]+\.view\(\),!![\w$]+&&!1\}',gate)
 else:assert all(v in gate for v in ['.parked','.direction===-1','.reason==="BERTH"','.prev===','.v===0','.arm==="brake"'])
 return dict(manifest=b['manifest'],effective=len(observed),tourMounted=True,gateConstantFalse=mode=='off',buttonPredicateSHA256=sha(gate.encode()))
result=dict(source=expected,defaultFiles=same,defaultByteEqual=True,defaultPrivateMarkers=0,staleRejected=runtime,on=gate('web'),off=gate('off'))
assert digest(inventory(k/'coach'))==K and digest(inventory(j/'coach'))==expected
print(json.dumps(result,ensure_ascii=False,indent=2))
~~~

</details>

<details>
<summary>web.py</summary>

~~~python
# file: web.py
"""Replay the M03 production menu in an isolated profile, including both clear actions."""
from pathlib import Path
from hashlib import sha256
import sys,subprocess,os
if not __debug__:raise RuntimeError("Assertions required")
src,chrome,input_file,out=map(lambda p: Path(p).resolve(),sys.argv[1:])
assert sha256(src.read_bytes()).hexdigest()=='8c592c24e2589bb39fb9993dc0788e86554d5613479c5cce524c78d44237fd5c'
launcher=sha256(Path('play.mjs').read_bytes()).hexdigest()
desktop=launcher=='0e3aa9b13ef3717ca1605273088379c2931095187038b8c45bf72241c2ca58bb'
assert desktop or launcher=='123ab4143f6d03c22137df44d303d5be2aefd1d17effcb1902ae5c6db03c0d08'
body=src.read_text()
def before(anchor,code):
 global body
 assert body.count(anchor)==1
 body=body.replace(anchor,code+'\n'+anchor)
before("  const tour=ui(",'''  assert.equal(await ui('#wayNavigate').innerText(),'步行导航')
  await ui('#wayNavigate').click({timeout:105000})
  assert.equal(await ui('#wayNavigate').getAttribute('aria-pressed'),'true')''')
before("  const state=(await ctx.storageState()",'''  await option.click({timeout:105000})
  await page.waitForFunction(()=>document.querySelector('#route')?.textContent?.includes('出梯'),null,{timeout:105000})
  assert.equal(await ui('#route').innerText(),info.hud)
  await page.keyboard.press('m')
  await ui('#wayNavigate').waitFor({timeout:105000})
  const end=tour.locator('button').filter({hasText:'结束指引'})
  if(!(await end.isVisible()))await tour.locator('summary').click({timeout:105000})
  assert.equal(await end.count(),1)
  await end.click({timeout:105000})
  await page.waitForFunction(()=>!document.querySelector('dialog')?.open&&!document.querySelector('#route')?.textContent?.includes('出梯'),null,{timeout:105000})
  info.afterExit=await ui('#route').innerText()
  await page.keyboard.press('m')
  await ui('#wayClear').waitFor({timeout:105000})
  assert(await ui('#wayClear').isDisabled()&&await option.isVisible())
  info.controls.push('再选东坡','M','结束指引','M','确认入口恢复')
  info.entryVerified=page.url()===game.entry
  assert(info.entryVerified)''')
if desktop:
 assert body.count('game.openWorld({test:')==1
 body=body.replace('game.openWorld({test:', 'game.openWorld({high:true,test:')
 before('  await option.scrollIntoViewIfNeeded(','''  const heading=tour.locator('summary')
  assert.match(await heading.innerText(),/六境游记/)
  await heading.click({timeout:105000})
  assert.equal(await tour.getAttribute('open'),null)
  assert(!await option.isVisible())
  await heading.click({timeout:105000})
  assert.notEqual(await tour.getAttribute('open'),null)
  assert(await option.isVisible())
  info.summaryToggle=true
  info.high=true''')
tmp=out.parent/(out.name+'.mjs')
assert not tmp.exists() and not out.exists()
tmp.write_text(body)
subprocess.run(['node',tmp,chrome,input_file,out],check=True,timeout=950)
~~~

</details>

<details>
<summary>fresh.py</summary>

~~~python
# file: fresh.py
"""Original K launcher from the pinned archive, only the expected Web hash is changed."""
from pathlib import Path
import tempfile,os,subprocess,json,zipfile,sys,hashlib,shutil
if not __debug__:raise RuntimeError('Assertions required')
archive,web,chrome,out=map(lambda v: Path(v).resolve(),sys.argv[1:])
os.umask(0o077)
sha=lambda b:hashlib.sha256(b).hexdigest()
pack='28183860eaa97a407ce3a99107b8a0a19641535f1dc2ddba70a44deca30f3c5d'
assert sha(archive.read_bytes())==pack
assert sha(chrome.read_bytes())=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
prod=web/'runner'
on=json.loads((web/'proof.json').read_bytes())['manifest']
assert on=='8b9dba583514dd49f275ea385bf23f66282f9263ebbcdb74fa9223146bee26f4'
original='ea9cdc2033594a1835f7bce6ebffd2a6a4114c74378d2f351baf99a04af9e209'
with zipfile.ZipFile(archive) as z:
 root=archive.stem+'/'
 assert len(z.namelist())==127 and z.testzip() is None
 sums=z.read(root+'SHA256SUMS')
 assert sha(sums)=='c56f13529fe0f9b5f607e6b3f1ad0cc64c9229b51f4c12c10dafe8a3640bf5f3'
 for ln in sums.decode().splitlines():
  s,name=ln.split('  ',1)
  assert sha(z.read(root+name))==s
  if name.startswith('runtime/'):assert (prod/name).read_bytes()==z.read(root+name)
 cmd=z.read(root+'Play-High.cmd')
 assert sha(cmd)=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62' and b'node play.mjs --high' in cmd
 old=z.read(root+'play.mjs')
 assert sha(old)=='5f6685875121da7e6a5e2db9e458976d4d23a9932e500c8d3dc51abc0c45297a'
 assert old.count(original.encode())==1
 new=old.replace(original.encode(),on.encode())
 assert [i for i,(a,b) in enumerate(zip(old.splitlines(),new.splitlines(),strict=True),1) if a!=b]==[13]
out.mkdir()
for d in ['web','runtime']:shutil.copytree(prod/d,out/d,copy_function=os.link)
(out/'play.mjs').write_bytes(new)
(out/'check.mjs').write_text("""
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {openWorld,entry,expected} from './play.mjs'
const [directory,browser]=process.argv.slice(2)
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const {page,ctx,errors,seen,fresh}=await openWorld({high:true,test:{directory,browser,viewport:{width:960,height:600},args}})
try{
 const ui=s=>page.locator(s)
 assert(fresh&&page.url()===entry)
 await page.keyboard.press('m')
 await ui('#wayNavigate').waitFor({timeout:145000})
 const tour=ui('#wayList details[data-m04-tour="m04-six-walks"]')
 const branch=tour.locator('button').filter({hasText:'松岭南站'})
 const info={fresh,manifest:expected,files:seen.size,quality:await ui('#quality').evaluate(s=>s.selectedIndex),title:await ui('#title').innerText(),
  walk:await ui('#wayNavigate').getAttribute('aria-pressed'),tour:await tour.count(),eastChoices:await branch.count(),clearDisabled:await ui('#wayClear').isDisabled(),errors}
 assert(info.quality===2&&info.walk==='true'&&info.tour===1&&info.eastChoices===0&&info.clearDisabled)
 assert.deepEqual(errors,[])
 console.log('FRESH',info)
 writeFileSync('fresh.json',JSON.stringify(info,null,2)+'\\n')
}finally{await ctx.close()}
""")
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=out,text=True).strip()=='OK 101 '+on
with tempfile.TemporaryDirectory(prefix='ws-joint-') as tmp:
 subprocess.run(['node','check.mjs',tmp,chrome],cwd=out,check=True,timeout=950)
assert sha(archive.read_bytes())==pack and sha((out/'play.mjs').read_bytes())==sha(new)
proof=json.loads((out/'fresh.json').read_bytes())|dict(originalZip=pack,verifiedMembers=126,originalLauncher=sha(old),candidateLauncher=sha(new),onlyChangedLine=13,windowsCmdReadOnly=True)
(out/'result.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
~~~

</details>

<details>
<summary>native.py</summary>

~~~python
# file: native.py
"""Fresh low-platform run on both patches. Only the pinned M02-75 driver and M03 controls are reused."""
import json,os,subprocess,sys,shutil,time
from pathlib import Path
from stage import inventory,digest,sha,here
if not __debug__:raise RuntimeError('Enable assertions')
def run(h,d,r,j,web,inputs,seed,out):
 os.umask(0o077)
 assert not out.exists() and len(os.sched_getaffinity(0))==1
 assert os.getpriority(os.PRIO_PROCESS,0)==19 and os.sched_getscheduler(0)==os.SCHED_IDLE
 for k,s in [(h/'yard.mjs','b4ab8273b6c42bce690e73d679c49eeb683ac6809aef5930f5d7b8f5e19a25b3'),
             (h/'host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),
             (h/'input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'),
             (d/'commands.jsonl','4a7757efc9e7d464dc24fbb83afe9d714d86599c4610bea2b80000358658ec7e'),
             (r/'surface.mjs','d5c6a276278970f521e48718e540c7a7f9be2be7da8adecdd3f4ecd30ed5b520')]:
  assert sha(k.read_bytes())==s,k.name
 root=j/'coach'
 candidate='572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'
 manifest='8b9dba583514dd49f275ea385bf23f66282f9263ebbcdb74fa9223146bee26f4'
 assert digest(inventory(root))==json.loads((j/'result.json').read_bytes())['source']==candidate
 assert json.loads((web/'proof.json').read_bytes())['manifest']==manifest
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=web/'runner',text=True).strip()=='OK 101 '+manifest
 src=(h/'yard.mjs').read_text()
 nav=(r/'surface.mjs').read_text()
 def one(a,b):
  nonlocal src
  assert src.count(a)==1,a[:80]
  src=src.replace(a,b)
 def part(s,a,b):
  x=s.index(a);return s[x:s.index(b,x+1)]
 one('84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb',manifest)
 one(part(src,'const report = {lane,caseName:', '  scope: field'), 'const report = {lane,caseName:"joint",source:"'+candidate+'",changes:{},guided:true,\n')
 # Remove the unused high-station template before the sole ordinary low-station restore.
 one(part(src,'  const destination=[-94.5,','  const messages=[];'), '  report.scope="K joint, single low restore, native Rapier, simulated DOM";\n')
 one('  const seed=JSON.stringify(seedData);','  report.seedPosition=seedData.position;\n  const seed=JSON.stringify(seedData);')
 one('  append(...nodes) {','  append(...nodes) { (this.parts??=[]).push(...nodes);')
 one('  prepend() {}','  prepend(...args) {(this.parts??=[]).unshift(...args)}')
 one('snapshot().collected.length},noop);','snapshot().collected.length},text=>messages.push([report.ticks,text]));')
 one("const row={n,overlap:", """const tour=guide.snapshot()
 const row={n,nav:tour.leg??"",segment:tour.index,cue:guide.hint(p,io.read().yaw),stamps:tour.visited.length,overlap:""")
 # The same menu branch and steering law as M03. Its timeout is relative to the actual selection.
 menu=part(nav,'const entries=()=>','let done=false,readIndex=0')
 menu=menu.replace('const panel=list.parts[0],rows=', 'const panel=list.parts[0];assert(panel.open);const rows=')
 drive=part(nav,'   let held=false,run=false,seenHint=',"   if(guide.active()||stuck75||phys.wall)")
 drive=drive.replace('since=0','since=report.ticks').replace('report.ticks<5600','report.ticks-trip.pick<5600')
 assert 'stick75(' in drive and 'tick(16)' in drive
 one(" if(op==='turn'){", """ if(op==='arrows'){
   assert(stand75()&&!guide.active()&&!rail.calling()&&!ore75.moving&&ore75.station===1&&world.layer(game.p)==='L0')
   trip.pick=report.ticks
   const initialSeen=guide.snapshot().visited
"""+menu+drive+"""
   assert(!guide.active()&&!stuck75&&!phys.wall)
   assert.deepEqual(guide.snapshot().visited,initialSeen)
   assert(highReady75()&&tide().direction===-1&&control('call').textContent==='原地换向')
   assert(!guide.hint(game.p,io.read().yaw))
   return true
 }
 if(op==='turn'){
  assert(!guide.active()&&!guide.hint(game.p,io.read().yaw)&&!available('stop-tide'))""")
 one('let index75=0,done75=false',"""let done75=false
for(const cmd of JSON.parse(here('commands.json'))){
 assert(perform75(cmd),'Unexpected guard or pause at '+cmd[1])
}
assert(done75&&turn75&&dispatch75&&userStop75&&!guide.active()&&!rail.calling()&&!available('stop-tide'))
""")
 one(part(src,'const startWall75=Date.now()','trip.turn=turn75;'),'')
 assert src.count('game.warp(')==1 and 'game.warp=()=>assert.fail' in src and 'phys.warp=()=>assert.fail' in src
 for bad in ['__inject','__before121','setTranslation(','setEnabled(','setNextKinematic','shaft.request(','control.command(','.box(','transform(src,id)','setVelocity(','game.p.set(','game.p.copy(','game.p.add(']:assert bad not in src,bad
 actions=json.loads((d/'commands.jsonl').read_text().splitlines()[0])[:15]
 assert actions[-1][1]=='ore-upper'
 actions.extend([['arrows','east'],['wait','on-platform',24],['turn','align'],['dispatch','recall'],['finish','done']])
 out.mkdir()
 for name in ['host.ts','input.json']:shutil.copyfile(h/name,out/name)
 (out/'yard.mjs').write_text(src)
 (out/'commands.json').write_text(json.dumps(actions)+'\n')
 cmd=['node','--v8-pool-size=1',out/'yard.mjs',root,web/'runner/web',inputs/'field-habitat-v1/districts.json',inputs/'flora.json',seed]
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 start=time.monotonic()
 with (out/'run.log').open('x') as log:
  p=subprocess.run(cmd,cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=1550)
 print((out/'run.log').read_text()[-1250:],flush=True)
 p.check_returncode()
 assert json.loads((out/'complete.local.json').read_bytes())['state']=='JOINT_RECORDED'
 assert digest(inventory(root))==candidate and sha((out/'yard.mjs').read_bytes())==sha(src.encode())
 print('verified',candidate,round(time.monotonic()-start,2))
if __name__=='__main__':run(*(Path(x).resolve() for x in sys.argv[1:]))
~~~

</details>

<details>
<summary>export.py</summary>

~~~python
# file: export.py
"""Read-only reduction of one completed private host run. Export numerical evidence only."""
from pathlib import Path
from hashlib import sha256
from itertools import groupby
from collections import Counter
import csv,io,gzip,json,math,sys
import numpy as np
from scipy.spatial import cKDTree
if not __debug__:raise RuntimeError('Assertions required')
def read(p):return json.loads(p.read_bytes())
def sha(p):return sha256(p.read_bytes()).hexdigest()
def lines(p):return [json.loads(s) for s in p.read_bytes().splitlines()]
def write(p,o):p.write_text(json.dumps(o,ensure_ascii=False,indent=1,allow_nan=False)+'\n')
def spans(a,fn):
 return [[v[0]['n'],v[-1]['n']] for hit,group in groupby(a,fn) if hit and (v:=list(group))]
def intervals(a):
 return [[v[0]['n'],v[-1]['n'],k] for k,group in groupby(a,lambda r:r['segment']) if (v:=list(group))]
def nearest(feet,offset,paths):
 a=np.array(feet)[:,::2]
 chord=lambda pts:max((math.dist(v,u) for u,v in zip(pts,pts[1:])),default=0.)
 step=chord(a)
 ret={}
 for key,v in paths.items():
  z=np.array(v)[:,::2]
  distances,ix=cKDTree(z).query(a)
  i=int(np.argmin(distances));idx=int(ix[i]);d=float(distances[i]);b=chord(z)
  lower=d-(b+step)/2
  assert lower>0 and b<.021,(key,lower)
  ret[key]=dict(n=i+offset,refIndex=idx,refXZ=z[idx].tolist(),count=len(v),sampleXZ=d,maxRefChord=b,minBoundXZ=lower)
 return dict(fromStep=offset,toStep=offset+len(feet)-1,maxStepXZ=step,paths=ret)
def export(w,old,h,out):
 run=w/'run'
 rep=read(run/'complete.local.json')
 t=rep['trip']
 stage=read(w/'candidate/stage.json')
 b=read(w/'web/proof.json')
 assert rep['state']=='JOINT_RECORDED' and rep['source']==b['source']==stage['source']
 assert rep['inputs']['manifest']==b['manifest'] and rep['flags']==read(w/'web/observed.json')['effective']
 assert rep['bootstrap']['restored'] and not rep['bootstrap']['empty'] and not rep['bootstrap']['publicRoute']
 assert rep['bootstrap']['authority']=='native-services-only' and rep['seedPosition']['layer']=='L-2'
 probe=rep['probe']
 assert [probe[k] for k in ('quality','rig','clips')]==[2,65,28]
 ticks=rep['ticks'];turn=t['turn'];call=t['dispatch'];pick=t['pick']
 assert t['solves']==ticks==t['solver']['steps']==t['solver']['restored']==t['sealed']['steps']
 assert not t['solver']['bypass'] and not t['sealed']['fallback']
 assert t['fleet']==[5,2] and t['receiver']==[True]*3 and t['sealed']['buffers']==[True]*2
 assert t['sealed']['total']==7784 and t['health']==100 and t['keys']==8
 assert t['home']==1.8000000000000007 and t['signal']==2.55 and not t['airOpen']
 lo=lines(run/'ticks.local.jsonl');lp=lines(run/'lowpos.local.jsonl');p=lines(run/'path.local.jsonl')
 assert len(lo)==len(lp)==294 and [x[0] for x in lp]==list(range(1,295))
 assert [r['n'] for r in lo+p]==list(range(1,ticks+1))
 assert lp[-1][1]==t['start75']['p']
 at=lambda n:p[n-295]
 # These comparisons happen only after the world closes. No historical trace drives the host.
 assert all(sha(run/n)==sha(h/n) for n in ('ticks.local.jsonl','lowpos.local.jsonl'))
 assert pick==2289
 ref75=lines(h/'path.local.jsonl')
 assert all(all(u[k]==v for k,v in q.items()) for u,q in zip(p[:pick-294],ref75[:pick-294],strict=True))
 assert t['inputs'][:6]==[[24,'board'],[64,'KeyW',True],[107,'KeyW',False],[107,'KeyS',True],[238,'KeyS',False],[250,'exit']]
 assert [e for e in t['inputs'] if e[1]=='KeyF']==[[1930,'KeyF',True],[1930,'KeyF',False]]
 assert spans(p,lambda r:r['ore'][2])==[[1931,2213]]
 assert all(at(n)['ore'][3:6]==[True]*3 for n in range(1931,2214)) and at(2214)['ore'][0]==1
 assert t['inputs'][-3:]==[[turn,'call'],[call,'call'],[call+32,'stop-tide']]
 assert call-turn==35 and ticks-call==50
 assert len(t['menu'])==1 and '东坡绕行' in t['menu'][0]
 assert any('已到松岭南站' in msg for _,msg in t['messages'])
 assert any('已换向并制动' in msg for _,msg in t['messages'])
 assert not t['airOpen']
 seq=intervals(p)
 assert [q[2] for q in seq]==[0,*range(1,23),0]
 arrival=seq[-1][0]
 assert arrival==turn-40 and seq[1][0]==pick+1
 assert spans(p,lambda r:r['nav']=='home')==[[pick+1,arrival-1]]
 assert at(pick)['layer']=='L0'
 assert at(arrival)['gap']<.35 and at(arrival)['ground']
 assert all(at(n)['p']==at(turn)['p'] and at(n)['velocity']==[0,0,0] for n in range(turn-24,ticks+1))
 assert all(at(n)['call'] and at(n)['button']=='原地换向' for n in range(arrival,turn+1))
 assert all(at(n)['button']=='换向中' and at(n)['stop'] and not at(n)['call'] and at(n)['calling'] for n in range(turn+1,turn+23))
 assert all(at(n)['button']=='召唤潮汐矿车' and at(n)['call'] and not at(n)['stop'] and not at(n)['calling'] for n in range(turn+23,call+1))
 assert at(call+32)['stop'] and at(call+32)['car'][2]>0
 assert at(call+33)['fault']=='user-stop' and at(call+33)['grant'] is False
 assert at(call+38)['car'][2]==0 and at(call+37)['car'][2]>0
 assert all(at(n)['car']==at(ticks)['car'] and not at(n)['call'] and not at(n)['stop'] and at(n)['arm']=='brake' for n in range(call+38,ticks+1))
 first=next(r['n'] for r in p if r['call'])
 motion=next(r['n'] for r in p if r['car'][2]>0)
 assert first==arrival-19 and motion==call+8
 assert all(at(n)['button']=='原地换向' and at(n)['call'] and at(n)['segment']==22 and not at(n)['calling'] and not at(n)['grant'] for n in range(first,arrival))
 for r in p:
  n=r['n']
  assert r['body']==t['body'] and r['parent']==t['parent'] and r['car'][0]=='m02.ridge-tide'
  assert r['sg'][:3]==[n,n,0] and r['sg'][4:]==[True,True] and r['sg'][3]==106+r['wake']-r['retire']
  assert r['health']==100 and r['cap'] and not (r['busy'] or r['mounted'] or r['water'] or r['wall'])
  assert r['overlap'] is None and r['floor'] and r['ground']!=r['air'] and r['ds']<.25
  assert not r['stamps'] and bool(r['segment'])==bool(r['cue'])
  if n<=call:
   assert r['car'][1:]==[t['home'],0] and r['carPos']==lo[-1]['body']
  if r['role']:
   assert r['lock']==r['selected']=='main' and r['proved'] and not (r['moving'] or r['occupied'] or r['pending'])
   assert r['owner'] is None and r['side']=='low' and r['ports']==[True,True] and r['gate']==r['pins']==[True,False]
   assert r['gear']==(-1 if n<turn+23 else 1)
   if n<=call:assert r['arm']=='brake' and r['grant'] is None
  else:assert all(k not in r for k in ['gear','arm','lock']) and not (r['call'] or r['stop'])
  if n>=arrival:assert r['role'] and r['gap']<.35 and r['ground'] and not r['hidden']
 fields='s v gear arm reason call stop calling age grant fault locked selected occupied frame body'.split()
 cold=[q for q in lines(old/'high3/ticks.local.jsonl') if q['n']>48]
 assert len(cold)==50
 for q,r in zip(cold,p[call-294:],strict=True):
  v=r|dict(s=r['car'][1],v=r['car'][2],body=r['carPos'],frame=r['button'],locked=r['lock'])
  assert all(q[k]==v[k] for k in fields)
 for x,y in zip(p[turn-295:],ref75[4110-295:],strict=True):
  assert all(x[k]==y[k] for k in ('car','carPos','gear','arm','reason','call','stop','calling','age','grant','fault','lock','selected','occupied','button','stage'))
 sticks=lines(run/'stick.local.jsonl')
 arrows=[q for q in sticks if q[0]>pick and q[3]!='pointerup']
 assert [q[0] for q in arrows]==list(range(pick+1,arrival,6))
 assert sticks[-1][0]==arrival and sticks[-1][3]=='pointerup'
 for (n,x,y,kind,u,v),(i,cue,fast,amp) in zip(arrows,t['decisions'],strict=True):
  assert n==i and at(n)['cue']==cue
  ang='↑↗→↘↓↙←↖'.index(cue[0])*math.pi/4
  assert abs(x-math.sin(ang)*amp)<1e-12 and abs(y-math.cos(ang)*amp)<1e-12
  m=int(cue.split()[-2])
  assert fast==(m>4 and not any(k in cue for k in ['缓行','中线','小转弯','站台','放慢'])) and amp==(.52 if m<=1 else 1)
 assert sha(w/'geometry.local.json')=='6028ccebc6f9e1dbfc05536427772ccee6387a99187b6725cddc20bd15840cf6'
 geom=read(w/'geometry.local.json')
 closed=geom['paths']['closed']
 assert (closed['lo'],closed['hi'],len(closed['v']))==(0,5.8,291)
 refs={k:v['v'] for k,v in geom['paths'].items()}
 assert len(refs)==8
 foot=[lp[-1][1]]+[r['p'] for r in p]
 geo=dict(geometry66=sha(w/'geometry.local.json'),east=nearest(foot[pick-294:turn-293],pick,refs),
          closed=nearest(foot,294,dict(closed=refs['closed'],bar=[geom['bar']],port=[geom['port']])))
 out.mkdir()
 # A single, sequential, redacted CSV. Empty panel fields mean no reading.
 buf=io.StringIO()
 cw=csv.writer(buf,lineterminator='\n')
 cw.writerow('n x y z ground air cap mounted layer wall wet overlap floorGap active wake retire buffers solve restore bypass lift support segment cue panel s v carX carY carZ gear arm reason button call stop calling grant fault lock occupied'.split())
 def emit(v):cw.writerow([int(x) if type(x) is bool else x for x in v])
 for r,(n,xyz,g,a) in zip(lo,lp,strict=True):
  assert r['n']==n and r['solves']==r['restored']==n
  emit([n,*xyz,g,a,r['cap'],r['mounted'],r.get('layer'),None,None,None,None,None,None,None,None,n,n,None,None,None,0,'',r['visible'],r['s'],r['v'],*r.get('body',[None]*3),r.get('gear'),r.get('arm'),r.get('reason'),None,0,None,0,None,None,r.get('lock'),r.get('occupied')])
 for r in p:
  s=r['sg']
  emit([r['n'],*r['p'],r['ground'],r['air'],r['cap'],r['mounted'],r['layer'],r['wall'],r['water'],r['overlap'] is not None,r['floor'][1],s[3],r['wake'],r['retire'],sum(s[4:]),*s[:3],r['ore'][2],r['ore'][5],r['segment'],r['cue'],r['role'],*r['car'][1:3],*r['carPos'],r.get('gear'),r.get('arm'),r.get('reason'),r.get('button'),r['call'],r['stop'],r['calling'],r.get('grant'),r.get('fault'),r.get('lock'),r.get('occupied')])
 (out/'trace.csv.gz').write_bytes(gzip.compress(buf.getvalue().encode(),compresslevel=9,mtime=0))
 def compact(a,b):return {'first':a,'last':b,'metres':at(b)['total']-(at(a)['total'] if a!=294 else 0)}
 air=spans(p,lambda x:x['air'])
 off=spans(p,lambda x:x['sg'][3]!=106)
 proof=dict(source=rep['source'],manifest=b['manifest'],host=sha(run/'yard.mjs'),trace=sha(out/'trace.csv.gz'),
  mode='Single L-2 synthetic restore, Rapier 0.17.3 at 1/60 s, simulated DOM and stock inputs. No renderer.',
  inventory=t['inventory'],quality=probe['quality'],bones=probe['rig'],clips=probe['clips'],
  steps=ticks,solves=t['solves'],restores=t['solver']['restored'],bypass=t['solver']['bypass'],fleet=t['fleet'],sealed=t['sealed']['total'],
  buffers=t['sealed']['buffers'],receiver=t['receiver'],oldKeys=t['keys'],copySaves=t['saves'],health=t['health'],
  startLayer=rep['seedPosition']['layer'],authority=rep['bootstrap']['authority'],marks=t['marks'],inputs=t['inputs'],
  pick=pick,menu=t['menu'],decisions=len(t['decisions']),sticks=dict(Counter(x[3] for x in sticks)),legs=seq,
  firstAction=first,firstGap=at(first)['gap'],overlapWithGuidanceSteps=arrival-first,exit=arrival,turn=turn,aligned=turn+23,dispatch=call,motion=motion,stop=call+32,revoke=call+33,rest=call+38,
  berth=t['home'],signal=t['signal'],endMetres=at(ticks)['car'][1],station=t['start75']['high'],gap=at(turn)['gap'],
  finalBodySame=True,offPanel=spans(p,lambda x:not x['role']),panelBeforeDispatch=sum(r['role'] for r in p if r['n']<=call),
  ride=compact(1930,2214),total=compact(294,turn),east=compact(pick,turn),onFoot=at(turn)['total']-at(2214)['total']+at(1930)['total'],
  strideMax=max((r['ds'],r['n']) for r in p),settledFrom=1+max(r['n'] for r in p if r['p']!=at(turn)['p']),
  strictGroundFailures=air,strict106Failures=off,strict106Count=sum(y-x+1 for x,y in off),maxActive=max(r['sg'][3] for r in p),
  wake=at(ticks)['wake'],retired=at(ticks)['retire'],wall=0,water=0,overlap=0,floorMissing=0,
  checkpoints=[[s['n'],s['label'],s['evt'],s['layer'],s['walk']] for s in t['segments']],
  messages=[[n,msg] for n,msg in t['messages'] if '松岭南站' in msg or '换向' in msg or '召车' in msg or '制动' in msg or '停车' in msg],
  compare=dict(v75LowRows=294,v75CommonThrough=pick,v75TurnThroughHold=ticks-turn+1,v73AfterCall=50,fields=fields,differences=[]),
  geometry=geo,privateLogHashes={n:sha(run/n) for n in ['ticks.local.jsonl','lowpos.local.jsonl','path.local.jsonl','stick.local.jsonl','sealed.local.jsonl','commands.json']})
 write(out/'journey.json',proof)
 print(json.dumps({k:v for k,v in proof.items() if k not in ['geometry','privateLogHashes','inputs','checkpoints','inventory','station']},ensure_ascii=False,indent=1))
if __name__=='__main__':export(*(Path(x).resolve() for x in sys.argv[1:]))
~~~

</details>
