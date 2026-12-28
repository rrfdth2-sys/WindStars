# 127K Four 复核及撤销

## 只核对公开记录

在本目录开 Bash。W 指向本项目及源码目录之外的绝对路径，选一个空的私人工作目录。工具为 Python 3.12、sha256sum。以下命令只读分支里的补丁和脱敏记录，不启动游戏、下载内容或读取存档。保留 Python 断言。

~~~sh
set -eu
umask 077
REPORT="$PWD"
S="$W/tools"
sha256sum -c --quiet SHA256SUMS
python3 -B - "$S" <<'PY'
from pathlib import Path
import re,shutil,sys
d=Path(sys.argv[1])
d.mkdir()
parts=re.findall(r"~~~(?:python|js)\n# file: ([a-z]+\.(?:py|mjs|cjs))\n(.*?)\n~~~",Path('REPLAY.zh-CN.md').read_text(),re.S)
assert len(parts)==10 and len({k for k,_ in parts})==10
for k,source in parts:(d/k).write_text(source)
for name in ('quay','prism','landing','handoff'):shutil.copyfile(name+'.patch',d/(name+'.patch'))
PY
python3 -B "$S/verify.py" "$REPORT"
~~~

三个 .jsonl.gz 文件均为 UTF-8 JSON Lines。开头为构建、入口、匿名合成输入摘要和浏览器环境，结尾为旧键逐项比较、加载文件数及错误数。input 是只读事件观察，point 是实际坐标命中检查，state 是采样，map 是菜单内容。n、sim 为本局求解序号，不能据此推算帧率。命令文件给出请求的输入，执行结果以事件和状态为准。

## 重建独立副本

复建需持有原授权的私有游戏及依赖。[f95b5e8 复建说明](../k-127-recall-return-20261228/REPLAY.zh-CN.md)中只重建底座和两个既有补丁，不必再跑历史游戏。J 指父版候选根，含 coach、result.json、flags.json，摘要以 572114b3 开头。沿用上游 A、C、INPUTS、PUB、OBS、CSS、ENTRY、CORE 等绝对路径及版本。W、S、REPORT 仍用本页变量。云端使用 Linux、Node.js 24.24.0、Git 和 util-linux。生产构建器要求运行资源可用硬链接。

~~~sh
idle_rail_check() {
  chrt --idle 0 nice -n 19 ionice -c 3 taskset -c "$CORE" "$@"
}
N="$W/candidate"
idle_rail_check python3 -B "$S/merge.py" "$J" "$N" "$INPUTS"
cmp "$N/stage.json" "$REPORT/stage.json"
(cd "$N/coach" && idle_rail_check node --v8-pool-size=1 node_modules/typescript/bin/tsc --noEmit --pretty false)
idle_rail_check python3 -B "$C/build.py" "$A" "$N" "$INPUTS" "$PUB" "$OBS" "$CSS" "$ENTRY" "$W/web" on
cmp "$W/web/proof.json" "$REPORT/build.json"
(cd "$W/web/runner" && node play.mjs --verify)
mkdir "$W/extra"
idle_rail_check python3 -B "$S/rollback.py" "$N" "$W/withdraw" "$W/extra"
cmp "$W/extra/rollback.json" "$REPORT/rollback.json"
~~~

合并器校验原始补丁、全部源树、构建器逐项摘要、真实入口转换。未改上游 build.py 或 observe.mjs 的断言。stage.json 中 H、Q、L、P 依次表示站台、茶棚、镇北和矿厅，大写应用，小写撤销。key 是当下已应用集合的排序，与实际执行顺序分开。rollback.json 的 refused 只表示在错误顺序下预期拒绝。

**部署回退**可直接关闭新版，改从原私包启动。保留两个独立 Profile，避免混放文件。**源码回退**只在新复制的综合源码树 coach 目录执行。独立撤销任选 handoff、landing 或 prism。若要撤回全部，执行下列四步。请从还原后的源码重新生成其匹配的元数据和构建，勿将本版摘要用于其他组合。

~~~sh
for patch in handoff landing prism quay
do
  git apply --no-index --check --reverse "$REPORT/$patch.patch"
  git apply --no-index --reverse "$REPORT/$patch.patch"
done
~~~

## 隔离控制器和菜单

需要父版 K、M、Q、OLD、H、SEED、PACK、CHROME。M 是文件夹 m02-63-tide-20261227，含 controller.mjs 和 raw。TRACE 指父版 trace.csv.gz。T 是 [397ac4d 的茶棚检查目录](https://github.com/rrfdth2-sys/WindStars/tree/397ac4d66299073f3e222dac8a7994a90fd7cccb/checks/m04-quay-127k-20261228)。F 指 [f91586a 的 REPLAY](https://github.com/rrfdth2-sys/WindStars/blob/f91586af527a90b1028204625917492769a54073/checks/k-127-boarding-return-20261228/REPLAY.zh-CN.md) 第一节提取好的脚本，含原父版 stage.py。先按该说明从 C/web.mjs 运行一次 header.py 还原 F/touch.mjs 中固定的合成输入声明。不要改用玩家档。

~~~sh
U="$W/unit"
idle_rail_check python3 -B "$S/units.py" "$F" "$T" "$Q" "$M" "$K" "$J" "$N" "$OLD" "$TRACE" "$INPUTS" "$U"
for f in logic peers regression
do
  cmp "$U/gates/$f.json" "$REPORT/$f.json"
done
cmp "$U/menu.json" "$REPORT/menu.json"
~~~

旧 19 个位置仅用于隔离判定，单独提取实际生产的车场、两辆车、共享车位和控制判断。菜单夹具复用真实模块、简化标签与历史脚步样本。摆位只测生产选排表达式及输入不变性。夹具不连到游戏。

## 生产网页短验

prepare.py 只读旧 K 压缩包。新启动器沿用原命令，只改变名称、资料目录和清单摘要。driver.py 只改网页外部的观察脚本，限制到三个合成起点。测试使用实际启动器的隔离测试入口，窗口为 844 × 390，触摸、按键由 Chromium 产生。BROWSER_CORES 取云端允许的 CPU 列表。没有通过测试权限写回游戏内部对象。

~~~sh
idle_rail_check python3 -B "$S/prepare.py" "$PACK" "$W/web" "$CHROME" "$W/entry"
cmp "$W/web/entry.json" "$REPORT/entry.json"
python3 -B "$S/driver.py" "$F/touch.mjs" "$S/touch.mjs"
node --check "$S/touch.mjs"
export CHROMIUM_BIN="$CHROME" WS_INPUT="$H/input.json" WS_SEED="$SEED"
for lane in station tea prism
do
  export WS_CASE="$lane" WS_OUT="$W/$lane"
  mkdir "$WS_OUT"
  cp "$REPORT/$lane-commands.jsonl" "$WS_OUT/commands.jsonl"
  (cd "$W/entry" && flock -n /tmp/windstars-render-serial.lock nice -n 19 ionice -c 3 taskset -c "$BROWSER_CORES" node --v8-pool-size=1 "$S/touch.mjs") > "$WS_OUT/run.log" 2>&1
done
idle_rail_check python3 -B "$S/export.py" "$W" "$U" "$W/extra" station tea prism
~~~

网页使用自然时钟。重试时地表位置、步数及触摸时机可能不同。若出现 halt、没有走到中心或旧触摸没产生可信 click，保留实际结果并单独评估，不能借旧记录补齐。另局不要求摘要相同。

## 私包离线复现

仅原授权持有人可在私有目录本地运行。使用本分支的原始记录，检查实际入口匹配后封装。包仅包含已通过的网页、运行组件、启动器、操作指引、两张历史路线图和仅含摘要的清单，不含测试档、用户 Profile 或源树。下面步骤不执行上传。交付回执不参与 ZIP 的内容生成。

~~~sh
mkdir "$W/package-check"
cp "$REPORT/"*.json "$REPORT/"*.patch "$REPORT/"*.jsonl.gz "$W/package-check/"
idle_rail_check python3 -B "$S/pack.py" "$PACK" "$W/entry" "$W/package-check" "$W/delivery"
cmp "$W/package-check/archive.json" "$REPORT/archive.json"
~~~

Python 3.12.16、zlib 1.4、固定 ZIP 成员顺序和时间用于本次字节级复现。版本不同的压缩库可能产生不同的压缩字节。解压后核对 SHA256SUMS，再运行 node play.mjs --verify。

## 脚本


~~~python
# file: merge.py
"""Assemble a private tree only from the four pinned diffs. No source root modification."""
from pathlib import Path
import sys,json,shutil,subprocess,hashlib,os
if not __debug__:raise RuntimeError('Keep assertions on')
here=Path(__file__).resolve().parent
j,n,inputs=map(lambda v:Path(v).resolve(),sys.argv[1:])
source=j/'coach'; r=n/'coach'
assert not n.exists() and not n.is_relative_to(j)
os.umask(0o077)
def sha(a):return hashlib.sha256(a).hexdigest()
def files(d):
 o={}
 for t in d.iterdir():
  if t.name=='node_modules':continue
  for f in ([t] if t.is_file() else t.rglob('*')):
   assert not f.is_symlink()
   if f.is_file():o[str(f.relative_to(d))]=f.read_bytes()
 return o
def digest(data):
 h=hashlib.sha256()
 for k,b in sorted(data.items()):h.update(k.encode()+b'\0'+b+b'\0')
 return h.hexdigest()
builder='tools/m04-69.mjs'
def pins(data):
 p=json.loads(data[builder].decode().split('const proof=',1)[1].split('\nfunction attachRidge',1)[0])['files']
 assert all(sha(data[k])==v for k,v in p.items())
 return p
base=files(source)
parent='572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'
meta=json.loads((j/'result.json').read_bytes())
assert len(base)==854 and digest(base)==parent==meta['source'] and len(pins(base))==79
assert len(meta['observed']['effective'])==57
flags=sha((j/'flags.json').read_bytes())
assert flags=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
parts={"handoff":{"commit":"f91586af527a90b1028204625917492769a54073","sha256":"bdda4104d1bff8c237415e083879e5dc4f5a89dd24ee55fcc3e00ee6a57a008c","path":"checks/k-127-boarding-return-20261228/handoff.patch"},"quay":{"commit":"397ac4d66299073f3e222dac8a7994a90fd7cccb","sha256":"474434fa221c5ae8a6ff2190d2a2b5e595115464079ada7632145fe832f044d8","path":"checks/m04-quay-127k-20261228/quay.patch"},"landing":{"commit":"089b3fc5b98fedbd7c1140785c65266cd6f7ddd9","sha256":"768ea3231e387f8dc6c4d581fb6724cd10a550a735714e0c379ef9db51922328","path":"checks/m04-prop11-127k-20261228/landing.patch"},"prism":{"commit":"b91cbdd22ddd2ec762b08216f72befaafeeb05ac","sha256":"576957397ad78a76a7fdcfa7c9c95a5f95874e1d4d6f39aa182f20faa6f79197","path":"checks/m04-prism-127k-20261228/prism.patch"}}
for key,v in parts.items():assert sha((here/(key+'.patch')).read_bytes())==v['sha256']
n.mkdir()
shutil.copytree(source,r,symlinks=True)
shutil.copyfile(j/'flags.json',n/'flags.json')
seen={'':parent,'H':'452efaa36b4cad6b8058add8f0173dbf739f7fa6186bb55888b27af346d1e937',
 'Q':'839c49a1a71ab1a818a5dc03d752d61ef85e645fce4a49cc5de691c0e5e5bab1',
 'L':'5c118030e74feb0cd1a8dc3a0d537dc69ae5f1fc0bbe53cbec2041c54d989a22',
 'LQ':'2339bb937e6b1e8871d07f8bf7cfb8c8e7ede690dee116ac865225a2ec3d3548',
 'PQ':'7e0ca54eb6e667f194c8952f7c3679b4045ee6230b790c196cf3d349801a7883',
 'LPQ':'77e5a5d31892c6f1077c1b16b1e1f34b0ed6ea853fa81fd09c87921a2ce81366'}
order=dict(zip("HQLP",parts))
stack=set();hist=[]
def step(label):
 rev=label.islower(); key=label.upper()
 assert rev==(key in stack)
 if rev:stack.remove(key)
 else:stack.add(key)
 assert 'P' not in stack or 'Q' in stack
 cmd=['git','apply','--no-index','--whitespace=error-all']+(['--reverse'] if rev else [])
 p=here/(order[key]+'.patch')
 subprocess.run(cmd+['--check',p],check=True,cwd=r)
 subprocess.run(cmd+[p],check=True,cwd=r)
 assert subprocess.run(cmd+['--check',p],cwd=r,stderr=subprocess.DEVNULL).returncode!=0
 now=files(r);val=digest(now);pin=pins(now)
 assert len(now)==854+2*('Q' in stack)+('P' in stack)
 assert len(pin)==len(now)-854+79+('L' in stack)
 status=''.join(sorted(stack))
 assert val==seen.setdefault(status,val),(status,val)
 hist.append(dict(action=label,key=status,source=val,files=len(now),pins=len(pin)))
 return now
# Verify disjoint edits, both orders, selective reversal and restored dependencies.
for token in 'HQLPhlLpPplqQq':now=step(token)
assert now==base
for token in 'QPpLPlLHlLhH':now=step(token)
assert stack==set(order)
for token in 'hplq':now=step(token)
assert now==base
for token in 'QPLH':now=step(token)
assert len(hist)>20 and files(source)==base
delta={k:[sha(base[k]) if k in base else None,sha(now[k])] for k in sorted(now) if base.get(k)!=now[k]}
assert set(delta)=={builder,'src/cartography/m02-world-ride.ts','src/valley.ts','src/preview/m04-d/ridge.ts',*['src/preview/m04-tour/'+k+'.ts' for k in ('prism','tea','tea-art')]}
assert set(pins(base))<=set(pins(now))
assert all(pins(now)[k]==sha(now[k]) for k in delta if k!=builder)
entry=json.loads(subprocess.check_output(['node',here/'entry.mjs',j,n,inputs]))
assert meta['observed']['transformedMain']==entry['original']
meta['observed']['transformedMain']=entry['candidate']
meta.update(baseSource=parent,source=digest(now),sourceDiff=delta,sourceFiles=len(now))
(n/'result.json').write_text(json.dumps(meta,indent=1)+'\n')
proof=dict(parent=parent,source=digest(now),files=len(now),effective=57,pins=len(pins(now)),entry=entry,flags=flags,
 patches=parts,changed=delta,order=order,history=hist,duplicateRejected=len(hist),parentUnchanged=True)
(n/'stage.json').write_text(json.dumps(proof,indent=1)+'\n')
print(proof['source'],entry,flush=True)


~~~

~~~js
# file: entry.mjs
// Compare actual transformed entry from each verified plugin. Never emit its private contents.
import {readFileSync as read} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from 'node:url';
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const [parent,child,assets]=process.argv.slice(2).map(p=>resolve(p))
const sha=s=>createHash('sha256').update(s).digest('hex')
async function entry(root,on){
 process.chdir(root+'/coach')
 const {tour69}=await import(pathToFileURL(resolve("tools/m04-69.mjs")))
 const disk=assets+'/field-habitat-v1/districts.json',flora=assets+'/flora.json',flags=JSON.parse(read('../flags.json'))
 if(!on){delete flags.VITE_WS_PRIVATE_P0_RAIL_127;delete flags.VITE_WS_PRIVATE_P0_TIDE_127K}
 const env={...flags,WS_M04_69:"1",WS_M02_UNIFIED:"1",WS_M02_DISTRICTS:disk,
 WS_M02_DISTRICT_SHA256:sha(read(disk)),WS_U01_FLORA_SHA256:sha(read(flora)),
 WS_M02_SHAFT_PIN:"4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40"}
 const file=resolve("src/main.ts"),p=tour69(env)[0]
 const transformed=await p.transform(read(file,'utf8'),file)
 p.buildEnd()
 return transformed
}
const a=await entry(parent,true),b=await entry(child,true),off=await entry(child,false)
const original='2099242cc741cd1706f806566ca4bc74336c96b250908a0344f6b3a2fffabd52'
const handoff='cef8af3347f418acf96598c3d878737b4cf4dfb3e94e679b10da72bdae1dfd32'
const tea='005d42aa5bd3542e4fc8b2f5125b678b957626a5e1be195fdb8a54fc88fc0654'
const town='74f4cebb2a700675aa922eab3063b9cc0ec059d257c6a6ba97e4d15c57be9b53'
function walkback(code){
 const template='    assets.far.scene,\n    assets.scenery.scene,'
 const first=code.replace(template+'\n    book.data.position,',template)
 const second=first.replace('from "./preview/m04-tour/tea";','from "./preview/m04-tour/guide";')
      .replace('collected.length},toast,()=>found.includes(3),m04d.visual,assets.scenery.scene);','collected.length},toast);')
 return [sha(first),sha(second)]
}
assert.equal(sha(a),original)
assert.equal(sha(off),town)
assert.deepEqual(walkback(off),[tea,original])
assert.equal(walkback(b)[1],handoff)
const delta=b.split('\n').filter(x=>x.includes('readTideFoot'))
assert.equal(delta.length,3)
assert.equal(b.split('\n').filter(x=>!delta.includes(x)).join('\n'),off)
console.log(JSON.stringify({original,candidate:sha(b),off:sha(off),lines:delta.length,sha256:sha(delta.join('\n')),handoff,tea,town}))


~~~

~~~python
# file: prepare.py
"""Original K launcher from the pinned archive, separate profile and label."""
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
assert on=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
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
 assert new.count(b'R8-63 127K World Private')==3 and new.count(b'R8-63-127K-World-Private')==1
 new=new.replace(b'R8-63 127K World Private',b'R8-63 127K Four World Private').replace(b'R8-63-127K-World-Private',b'R8-63-127K-Four-World-Private')
 assert [i for i,(a,b) in enumerate(zip(old.splitlines(),new.splitlines(),strict=True),1) if a!=b]==[1,13,57,69,130]
out.mkdir()
for d in ['web','runtime']:shutil.copytree(prod/d,out/d,copy_function=os.link)
(out/'play.mjs').write_bytes(new)
(out/'Play-High.cmd').write_bytes(cmd)
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=out,text=True).strip()=='OK 101 '+on
assert sha(archive.read_bytes())==pack and sha((out/'play.mjs').read_bytes())==sha(new)
proof=dict(manifest=on,originalZip=pack,verifiedMembers=126,originalLauncher=sha(old),candidateLauncher=sha(new),changedLines=[1,13,57,69,130],cmd=sha(cmd),profile='WindStars/R8-63-127K-Four-World-Private/Profile')
(web/'entry.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
print(proof)



~~~

~~~python
# file: driver.py
"""Derive the input-only Chromium test from the previous published script after header restoration."""
from pathlib import Path
import json,hashlib,sys
src,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert __debug__ and hashlib.sha256(src.read_bytes()).hexdigest()=='6d154ad69ba7633c88d028f9922118a62af6841290d569831efa3971f29e00ea'
s=src.read_text()
def one(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
one("assert.equal(mode,'touch')","assert(['station','tea','prism'].includes(mode))")
one("data.prefs.quality=2","""if(mode==='tea')data.position={region:'windstars.base.site.meadow',layer:'L0',xyz:[0,0,0],yaw:0}
if(mode==='prism')data.position={region:'windstars.base.network.prism-atrium',layer:'L-1',xyz:[2.2,0,-2.2],yaw:0}
data.prefs.quality=2""")
one('f44e4bab812328eae4cc4487bdeb7581033df22a361289c549f67babc4ad3dc4','c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06')
one("const target=k=>k===","""const tea=ui('#wayList details[data-m04-quay]'),prism=ui('#wayList details[data-m04-prism]')
 const sub={tea:[tea,'看茶罐'],prism:[prism,'找守灯人的旧瓶'],endtea:[tea,'结束茶棚指引'],endprism:[prism,'结束寻瓶']}
 const target=k=>sub[k]?sub[k][0].locator('button').filter({hasText:sub[k][1]}):k===""")
one('const meta={manifest:','const meta={mode,manifest:')
one('action:b?.dataset?.m02&&b.textContent','action:b?.tagName==="BUTTON"?b.textContent.slice(0,42):undefined')
one("const ps=hero.p","""const ps=hero.p
   const panels=[...document.querySelectorAll('#wayList details')].filter(x=>x.dataset.m04Quay||x.dataset.m04Prism||x.dataset.m04Tour)
    .map(x=>({panel:x.dataset.m04Quay||x.dataset.m04Prism||x.dataset.m04Tour,open:x.open,summary:x.querySelector('summary')?.textContent,buttons:[...x.querySelectorAll('button')].map(b=>b.textContent)}))""")
one('return {n:p.steps,p:ps','return {panels:query("dialog")?.open?panels:[],n:p.steps,p:ps')
one('assert(orig.p.every((v,i)=>Math.abs(v-[-93.87,29.068896,-193.285][i])<.1))',"""const start={station:[-93.87,29.068896,-193.285],tea:[0,18.298,115],prism:[-113.8,-9.688,-93.2]}
 assert(orig.p.every((v,i)=>Math.abs(v-start[mode][i])<.35))""")
one("summary:await tour.locator('summary').innerText()","summary:await tour.locator('summary').textContent()")
one('if(line===lines.length){await new Promise(r=>setTimeout(r,480));continue}',"if(line===lines.length)throw Error('missing finish')")
one('console.log(\'AWAIT\',line)',"console.log('BATCH',line)")
one("timeout:180000","timeout:95000")
out.write_text(s)
print('Touch driver',hashlib.sha256(out.read_bytes()).hexdigest())


~~~

~~~python
# file: units.py
"""Repeat the gate and map tests against this candidate, comparing the same controller and fixtures."""
import hashlib,subprocess,sys,shutil,json,os
from pathlib import Path
if not __debug__:raise RuntimeError('Assertions required')
f,t,q,m,k,j,n,old,trace,inputs,d=map(lambda p:Path(p).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def sub(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
assert sha(f/'unit.py')=='9893f1405b525f95a7d3977a1b10ac165429e5775c4778b8698cb8f3fbf4e9ed'
assert sha(f/'peers.py')=='92fd3513fec2c67db015fb037498343070059a764f9150b3db8c6646c4312e9b'
assert sha(f/'stage.py')=='1cf50f713f251e409e12b515455df67c8846a6224fa31bb4e644735730993745'
assert sha(t/'menu.cjs')=='96e268118107996b72a4c717e4ba882619d63c0607224acb89f3454e7ff31db3'
assert sha(t/'tea-xyz.csv.gz')=='c5d7be6c3c6c9010367fd7ebca1630af6fc1f72044160560f1ede1e1ac484e63'
d.mkdir()
for x in ('extra.mjs','peers.mjs','peercheck.mjs','peers.py'):shutil.copyfile(f/x,d/x)
# Original 854-file baselines remain pinned by whole-tree digest. Only the integrated tree has 857 files.
(d/'stage.py').write_text(sub((f/'stage.py').read_text(),'assert len(d)==854','assert len(d) in (854,857)'))
test=sub((f/'unit.py').read_text(),'452efaa36b4cad6b8058add8f0173dbf739f7fa6186bb55888b27af346d1e937','701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae')
test=sub(test,' assert pairs[name][1]==before',' if name not in pairs:pairs[name]=[before,before]\n assert pairs[name][1]==before')
(d/'unit.py').write_text(test)
def call(*args):
 return subprocess.check_output(args,cwd=d)
a=json.loads(call(sys.executable,'-B',d/'unit.py',q,m,k,j,n,old,trace,d/'gates'))
print(a,flush=True)
print(call(sys.executable,'-B',d/'peers.py',k,d/'gates',old).decode(),flush=True)
assert sha(d/'gates'/'logic.mjs')=='208a8880c626fa993ef3bb91ef2f4e2526d5bcde65c639fe3075ca4e37daa224'
assert sha(d/'gates'/'peer-unit.mjs')=='dedbd99107633ccc57c31d96e609f5ed856c730277c4a6fbf6d8912143b4deb1'
for tag,pin in [('logic','bc22fe6981e89b471db733e318161f9180de03979685e71a4b96d9c0acf8f12b'),('peers','366a7fa91b3ed2604aa0ea093736aeb4709b1fcc8ceb1ddeedb9fde55186eb4b'),('regression','9cb89273facd7b0766b4fb8663bba6818b652d01dfdc053fb0f2e5fc3127270a')]:
 assert sha(d/'gates'/(tag+'.json'))==pin
shutil.copyfile(n/'stage.json',d/'stage.json')
shutil.copyfile(t/'tea-xyz.csv.gz',d/'tea-xyz.csv.gz')
menu=sub((t/'menu.cjs').read_text(),'return {tea,six,select}',"return {tea,six,select,prism:div.parts.find(x=>x.dataset.m04Prism)}")
menu=sub(menu,' console.log(JSON.stringify({scope:',(here/'extras.cjs').read_text()+'\n console.log(JSON.stringify({scope:')
(d/'menu.cjs').write_text(menu)
v=call('node','--v8-pool-size=1',d/'menu.cjs',j/'coach',n/'coach',inputs/'field-habitat-v1/districts.json',inputs/'flora.json')
assert json.loads(v)['checks'][:9]==read(t/'menu.json')['checks'] and len(json.loads(v)['checks'])==26
(d/'menu.json').write_bytes(v)
print('UI gates, navigation and placement cases',len(json.loads(v)['checks']))


~~~

~~~js
# file: extras.cjs
 // Test the same compiled factory, in a separate UI-only fixture.
 const ring={x:-113.8,y:-9.688,z:-93.2}
 for(const first of ['tea','prism']){
   const {menu,tour,state}=setup()
   for(const name of [first,first==='tea'?'prism':'tea']){
     const below=name==='prism',p=below?ring:start
     state.level=below?'L-1':'L0'
     const m=menu(p)
     assert.equal(!!m.prism,below)
     assert.equal(!!m.tea,!below)
     m.select(below?'找守灯人的旧瓶':'看茶罐',below?m.prism:m.tea)
     assert.equal(tour.snapshot().leg,name)
     const hint=tour.hint(p,0)
     assert(hint.includes(below?'走过金环':'沿草原向东'))
     tour.step(p,true,0,false)
     state.level=below?'L0':'L-1'
     tour.step(p,true,0,false)
     assert(!tour.active()&&!tour.snapshot().leg)
     record({first,selected:name,hint,layerTransfer:'cleared'})
   }
 }
 for(const why of ['clear','busy','jump','height','close']){
   const {tour,menu,state}=setup();state.level='L-1'
   assert(!menu({...ring,y:ring.y+1}).prism)
   assert(!menu({...ring,z:ring.z+1}).prism)
   const m=menu(ring);m.select('找守灯人的旧瓶',m.prism)
   const open=menu(ring);assert(!open.tea&&open.prism)
   if(why==='clear')tour.clear()
   else if(why==='close')open.select('结束寻瓶',open.prism)
   else tour.step(why==='height'?{...ring,y:ring.y+.4}:why==='jump'?{...ring,x:ring.x+1}:ring,true,0,why==='busy')
   assert(!tour.active()&&!tour.snapshot().prism&&!tour.snapshot().leg)
   record({prismCancel:why})
 }
 // Read the actual production placement expression, without changing the world.
 const valley=read(join(root,'src/valley.ts'),'utf8')
 assert.equal(createHash('sha256').update(valley).digest('hex'),'af27cc2110e8af5410ba4e7c8c14ec2c0fd39cbac36e97d081b45076f0ceed3c')
 const begin=valley.indexOf('  const reserved = saved?.layer'),end=valley.indexOf('      let o = group(scene, x + k',begin)
 assert(begin>0&&end>begin)
 const locations=Function('saved','const a=[];\n'+valley.slice(begin,end)+'if(north)a.push([x+k*1.36,z,offset]);}}\nreturn a')
 for(const [x,z,layer,site,expected] of [[7.32,-11,'L0','quay',77],[3.5,-11,'L0','quay',77],[8.4,-11,'L0','quay',77],
 [8.41,-11,'L0','quay',75],[7.32,-10,'L0','quay',75],[7.32,-11,'L0','meadow',75],[7.32,-11,'L-1','quay',75]]){
   const saved={layer,region:'windstars.base.site.'+site,xyz:[x,0,z]},old=JSON.stringify(saved)
   const result=locations(saved)
   assert.equal(JSON.stringify(saved),old)
   assert.deepEqual(result,Array.from({length:3},(_,i)=>[42.6+1.36*i,expected,[.46,.59,.42][i]+.016]))
   record({placement:[x,z,layer,site],selectedZ:expected})
 }
 assert.equal(locations(undefined)[0][1],75)
 record({placement:'absent',selectedZ:75})


~~~

~~~python
# file: verify.py
"""Standalone check. Only reads the branch's sanitized files or archived numeric traces."""
from pathlib import Path
import sys,json,hashlib,gzip,collections
if not __debug__:raise RuntimeError('Keep assertions on')
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda p:json.loads(p.read_bytes())
parent='572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'
root='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
web='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
launcher='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749'
def structural(d):
 a,b,c=map(lambda k:read(d/(k+'.json')),('stage','build','entry'))
 assert a['source']==b['source']==root and a['parent']==parent and a['files']==b['sourceFiles']==857
 assert len(a['changed'])==7 and a['entry']['lines']==3 and a['pins']==83 and a['parentUnchanged']
 assert len(a['patches'])==4
 for k,proof in a['patches'].items():
  assert sha((d/(k+'.patch')).read_bytes())==proof['sha256']
 levels=set();checks={'':parent}
 for p in a['history']:
  k=p['action'];op=k.upper()
  if k.isupper():levels.add(k)
  else:levels.remove(op)
  assert p['key']==''.join(sorted(levels)) and ('P' not in levels or 'Q' in levels)
  assert p['source']==checks.setdefault(p['key'],p['source'])
  assert p['files']==854+2*('Q' in levels)+('P' in levels)
  assert p['pins']==79+2*('Q' in levels)+('P' in levels)+('L' in levels)
 assert levels==set('HPLQ') and checks['HLPQ']==root
 assert len(a['history'])==a['duplicateRejected']
 assert b['manifest']==c['manifest']==web and b['observed'] and b['verified'][-1]=='OK 101 '+web
 assert (b['entries'],b['unchangedAssets'],b['storage'],b['copyReject'])==(101,70,30,6)
 assert b['effective']==57 and b['chunks']==b['reachable']==29 and all(v==1 for v in b['mounts'].values())
 assert c['candidateLauncher']==launcher and c['verifiedMembers']==126
 assert c['profile']=='WindStars/R8-63-127K-Four-World-Private/Profile' and c['changedLines']==[1,13,57,69,130]
 g=read(d/'logic.json')['candidate'];u=read(d/'peers.json')['results']
 v=read(d/'regression.json')['candidate']
 assert len(g['oldWindow']['checked'])==19 and len(g['handoff'])==6 and all(a['freshAccepted'] for a in g['handoff'])
 assert all(z[0]==4705+i and z[2:]==['等候站稳',False,0] for i,z in enumerate(g['oldWindow']['checked']))
 assert len(g['beforeDispatch'])==33 and len(g['denials']['beforeAndLastTickAndFreshRetry'])==63
 assert len(u)==56 and all(all(x[2:]) for x in u) and v['revokeExact']==27
 assert g['returned'][3:5]==[-1,'brake'] and all(x['locked']=='等候站稳' and x['j']=='原地换向' for x in g['handoff'] if x['mode']=='returned')
 m=read(d/'menu.json')['checks']
 assert len(m)==26 and all(y['layerTransfer']=='cleared' for y in m[9:13])
 assert [i['selected'] for i in m[9:13]]==['tea','prism','prism','tea']
 assert [i['selectedZ'] for i in m[-8:]]==[77,77,77,75,75,75,75,75]
 return dict(files=a['files'],pins=a['pins'],checks=a['duplicateRejected'],combinations=len(checks),oldWindow=19,turnCases=63,peerGates=len(u),menus=len(m),revoked=v['revokeExact'])
def check(d,name):
 raw=gzip.decompress((d/(name+'.jsonl.gz')).read_bytes())
 rows=list(map(json.loads,raw.splitlines()))
 first,last=rows[0],rows[-1]
 assert first['kind']=='meta' and first['mode']==name and first['check']==101 and first['manifest']==web and first['launcher']==launcher
 assert not first['fresh'] and first['offline'] and first['viewport']==dict(width=844,height=390)
 assert last['kind']=='done' and last['kept']==[True]*8 and last['entry'] and last['seen']>=80 and not last['errors']
 assert not any(x['kind']=='halt' for x in rows)
 points=[x for x in rows if x['kind']=='point']
 assert all(x['hit'] and x['w']>0 and x['h']>0 for x in points)
 events=[x for x in rows if x['kind']=='input']
 assert events and all(x['trusted'] for x in events)
 clicks=[x for x in events if x['ev']=='click']
 for click in clicks:
  assert click['type']=='touch'
  assert any(x['ev']=='pointerdown' and x['primary'] and x['pointer']==click['pointer'] and x['sim']<=click['sim'] for x in events)
 states=[x for x in rows if x['kind']=='state']
 assert all(x['n']<=y['n'] for x,y in zip(states,states[1:]))
 x=states[0]
 assert x['quality']==2 and not x['auto'] and all(not t['busy'] and t['quality']==2 and not t['auto'] for t in states)
 assert all(t['fleet']==[5,2] and t['yard']==x['yard'] and t['stock'][:2]==x['stock'][:2] for t in states)
 assert x['yard'][2:]==[True,True] and all(not t['fallback'] for t in states)
 def pick(k):return next(t for t in states if t['tag']==k)
 def clicked(s):return next(t for t in clicks if s in t.get('action',''))
 assert clicked('步行导航')
 menus=[t for t in states if t['dialog'] and t['panels']]
 assert menus and all(sum(a['panel']=='m04-six-walks' for a in t['panels'])==1 for t in menus)
 r=dict(raw=sha(raw),first=x['n'],last=states[-1]['n'],observations=len(states),inputs=len(events),hits=len(points),trustedTouchClicks=len(clicks),seen=last['seen'],kept=len(last['kept']),errors=0,fixture=first['initial'],version=first['version'],screen=first['viewport'],high=True,adaptive=False)
 if name=='station':
  assert all(len(t['panels'])==1 for t in menus)
  assert clicked('东坡绕行')
  stale,valid=[t for t in clicks if t['id']=='call']
  early,held,fresh=[t for t in events if t['ev']=='pointerdown' and t['id']=='call']
  assert early['disabled'] and held['disabled'] and not fresh['disabled']
  assert held['pointer']==stale['pointer']!=fresh['pointer']==valid['pointer']
  assert not stale['disabled'] and stale['sim']<valid['sim']
  assert '按东坡' in pick('check:wait')['hint'] and '松开移动' in pick('center:')['hint']
  assert pick('center:')['call']['disabled'] and not pick('up:')['call']['disabled']
  assert all(t['stock'][2][1:3]==x['stock'][2][1:3] and not t['tide']['calling'] for t in states if t['n']<=pick('check:no-call')['n'])
  moving=pick('check:moving'); stop=pick('tap:stop-tide');end=pick('check:stopped')
  assert moving['tide']['calling'] and moving['stock'][2][2]>0 and stop['stock'][2][2]>0 and clicked('紧急停车')['call']
  assert len({t['tide']['body'] for t in states})==1
  assert end['stock'][2][2]==0 and end['tide']['fault']=='user-stop' and not end['tide']['calling']
  assert all(t['stock'][2][1]==end['stock'][2][1] for t in states if t['n']>=pick('stationary:')['n'])
  return r|dict(held=held['sim'],movingLock=pick('center:')['n'],stale=stale['sim'],fresh=valid['sim'],brake=clicked('紧急停车')['sim'],speedBefore=stop['stock'][2][2],stopped=pick('stationary:')['n'],stopM=end['stock'][2][1])
 panel,begin,cancel,hint=('lantern-tea','看茶罐','结束茶棚指引','沿草原向东') if name=='tea' else ('amber-compass','找守灯人的旧瓶','结束寻瓶','走过金环')
 assert len(menus)>=4 and all({p['panel'] for p in t['panels']}=={panel,'m04-six-walks'} for t in menus)
 assert all(any('已访 0/6' in p['summary'] for p in t['panels']) for t in menus)
 labels=lambda t:[s for p in t['panels'] if p['panel']==panel for s in p['buttons']]
 assert any(begin in b for b in labels(menus[0])) and any(cancel in b for b in labels(menus[-2])) and any(begin in b for b in labels(menus[-1]))
 assert clicked(begin)['sim']<clicked(cancel)['sim'] and hint in pick('check:active')['hud'] and hint not in pick('check:idle')['hud']
 assert not states[-1]['dialog'] and all(t['stock']==x['stock'] for t in states)
 return r|dict(panel=panel,select=clicked(begin)['sim'],exit=clicked(cancel)['sim'],hint=pick('check:active')['hud'],idle=pick('check:idle')['hud'])
def summarize(d):
 a=structural(d)
 b={k:check(d,k) for k in ['station','tea','prism']}
 assert len({x['fixture'] for x in b.values()})==3
 return dict(source=root,manifest=web,launcher=launcher,structure=a,runs=b)
if __name__=='__main__':
 d=Path(sys.argv[1])
 a=summarize(d)
 assert read(d/'evidence.json')==a
 for line in (d/'SHA256SUMS').read_text().splitlines():
  h,name=line.split('  ',1)
  assert Path(name).name==name and sha((d/name).read_bytes())==h,name
 rebuilt=read(d/'rebuild.json')
 assert rebuilt['entriesMatched']==120 and rebuilt['manifest']==web and rebuilt['source']==root and rebuilt['launcher']==launcher
 for k,val in rebuilt['independentChecks'].items():assert sha((d/Path(k).name).read_bytes())==val
 rr=read(d/'rollback.json')
 assert rr['rollback']==parent and rr['full']==root and rr['unchanged']
 assert [x['action'] for x in rr['actions'] if x['refused']]==['q','P']
 assert rr['actions'][-1]['source']==root
 ar=read(d/'archive.json');lib=read(d/'delivery.json')
 assert ar['verified']==['OK 101 '+web]*2 and ar['web']==web and ar['launcher']==launcher
 assert ar['allFilesMatch'] and ar['repeatedZipIdentical'] and ar['originalKUnchanged']
 assert ar['sha256']==lib['sha256']=='57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4'
 assert ar['bytes']==lib['size']==17924106 and ar['entries']==lib['independentReadback']['zipCrcChecked']==127
 assert lib['created'] and not lib['previousReplaced'] and all(lib['independentReadback'].values())
 print(json.dumps(a,ensure_ascii=False,indent=1))


~~~

~~~python
# file: rollback.py
"""Check selective rollback on a separate candidate copy, without touching the tested source."""
from pathlib import Path
import sys,runpy,json,hashlib,shutil,subprocess,os
assert __debug__
here=Path(__file__).resolve().parent
n,d,report=map(lambda p:Path(p).resolve(),sys.argv[1:])
os.umask(0o077)
proof=json.loads((n/'stage.json').read_bytes())
assert proof['source']=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
def sha(b):return hashlib.sha256(b).hexdigest()
def check(root):
 a={}
 for t in root.iterdir():
  if t.name=='node_modules':continue
  for f in ([t] if t.is_file() else t.rglob('*')):
   assert not f.is_symlink()
   if f.is_file():a[f.relative_to(root).as_posix()]=f.read_bytes()
 pins=json.loads(a['tools/m04-69.mjs'].decode().split('const proof=',1)[1].split('\nfunction attachRidge',1)[0])['files']
 assert all(sha(a[k])==v for k,v in pins.items())
 digest=hashlib.sha256()
 for k,b in sorted(a.items()):digest.update(k.encode()+b'\0'+b+b'\0')
 return dict(source=digest.hexdigest(),pins=len(pins),files=len(a))
assert check(n/'coach')['source']==proof['source'] and not d.exists()
shutil.copytree(n/'coach',d,symlinks=True)
log=[]
known={p['key']:p['source'] for p in proof['history']}
stack=set('HQLP')
def action(token,refuse=False):
 k=token.upper()
 label=proof['order'][k]
 patch=here/(label+'.patch')
 assert sha(patch.read_bytes())==proof['patches'][label]['sha256']
 rev=token.islower()
 assert rev==(k in stack)
 cmd=['git','apply','--no-index','--whitespace=error-all']+(['--reverse'] if rev else [])
 if refuse:
  assert subprocess.run(cmd+['--check',patch],cwd=d,stderr=subprocess.DEVNULL).returncode!=0
 else:
  subprocess.run(cmd+['--check',patch],cwd=d,check=True)
  subprocess.run(cmd+[patch],cwd=d,check=True)
  if rev:stack.remove(k)
  else:stack.add(k)
 key=''.join(sorted(stack))
 result=check(d)
 assert known.setdefault(key,result['source'])==result['source']
 log.append(dict(action=token,key=key,refused=refuse,**result))
action('q',True)
# Remove and reapply H, L and P separately, then remove P before Q.
for code in 'hHlLpPpqQPhlpq':action(code)
assert not stack and check(d)['source']==proof['parent']
action('P',True)
for code in 'LHQP':action(code)
assert check(d)==check(n/'coach') and check(d)['source']==proof['source']
receipt=dict(keys=proof['order'],actions=log,full=proof['source'],rollback=proof['parent'],protectedDependency='prism depends on quay',unchanged=True)
(report/'rollback.json').write_text(json.dumps(receipt,indent=1)+'\n')
print('Selective reverse/restore actions',len(log),'full',receipt['full'])


~~~

~~~python
# file: export.py
"""Only allowlisted, synthetic records. Do not publish launchers, fixtures or package bytes."""
from verify import *
import shutil
here=Path(__file__).resolve().parent
w,u,d=map(lambda p:Path(p).resolve(),sys.argv[1:4])
def keep(name,content):
 assert name==Path(name).name
 if isinstance(content,Path):content=content.read_bytes()
 assert not any(s in content for s in [b'/workspace/',b'/home/',b'/tmp/',b'file://',b'windstars.save.',b'windstars.backup.',b'BEGIN PRIVATE KEY',b'credential',b'localStorage',b'github_pat_',b'http://',b'https://'])
 if name.endswith('.jsonl'):
  for line in content.splitlines():json.loads(line)
  if not name.endswith('commands.jsonl'):
   name+='.gz'
   z=gzip.compress(content,compresslevel=9,mtime=0)
   assert gzip.decompress(z)==content
   content=z
 q=d/name
 if q.exists():assert q.read_bytes()==content
 else:q.write_bytes(content)
for k in ('quay','landing','handoff','prism'):keep(k+'.patch',here/(k+'.patch'))
for k,p in [('stage',w/'candidate/stage.json'),('build',w/'web/proof.json'),('entry',w/'web/entry.json'),('menu',u/'menu.json')]:
 keep(k+'.json',p)
for k in ('logic','peers','regression'):keep(k+'.json',u/'gates'/(k+'.json'))
print('structural',structural(d))
for name in sys.argv[4:]:
 logs=(w/name/'touch.jsonl').read_bytes()
 assert json.loads(logs.splitlines()[-1])['kind']=='done'
 assert all(z['kind'] in ('meta','point','input','map','state','done') for z in map(json.loads,logs.splitlines()))
 keep(name+'.jsonl',logs)
 keep(name+'-commands.jsonl',w/name/'commands.jsonl')
 keep(name+'-run.txt',w/name/'run.log')
 print(name,check(d,name))
if len(sys.argv[4:])==3:
 record=summarize(d)
 keep('evidence.json',(json.dumps(record,ensure_ascii=False,indent=1)+'\n').encode())


~~~

~~~python
# file: pack.py
"""Produce an owner-only preview outside the repository from the verified runtime and 101 Web entries."""
from pathlib import Path,PurePosixPath
import zipfile,sys,tempfile,subprocess,hashlib,json,os,shutil,platform,zlib
from verify import summarize,read,sha,launcher,root,web
assert __debug__
os.umask(0o077)
old,entry,proof,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert not out.exists() and not out.is_relative_to(proof)
assert sha(old.read_bytes())=='28183860eaa97a407ce3a99107b8a0a19641535f1dc2ddba70a44deca30f3c5d'
assert summarize(proof)==read(proof/'evidence.json')
name='WindStars-R8-63-127K-Four-World-Web-Private'
out.mkdir()
archive=out/(name+'.zip')
def inv(path):
 m={}
 for f in path.rglob('*'):
  assert not f.is_symlink()
  if f.is_file():m[f.relative_to(path).as_posix()]=f.read_bytes()
 return dict(sorted(m.items()))
def manifest(m):
 return json.dumps([dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(m.items())],ensure_ascii=False,separators=(',',':')).encode()
def verify(loc):
 ret=subprocess.check_output(['node','play.mjs','--verify'],text=True,cwd=loc).strip()
 assert ret=='OK 101 '+web
 return ret
initial=verify(entry)
webfiles=inv(entry/'web');runtime=inv(entry/'runtime')
assert len(webfiles)==101 and len(runtime)==17 and sha(manifest(webfiles))==web
runtimehash=sha(manifest(runtime))
assert runtimehash=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
m=inv(entry)
assert len(m)==120 and sha(m['play.mjs'])==launcher and m['Play-High.cmd']==b'@echo off\r\ncd /d "%~dp0" || exit /b 1\r\nnode play.mjs --high\r\n'
assert b'R8-63-127K-Four-World-Private' in m['play.mjs'] and b'R8-63-127K-World-Private' not in m['play.mjs']
assert not [p for p in m if Path(p).suffix in ('.ts','.map','.py','.zip','.apk','.log','.gz','.sqlite')]
with zipfile.ZipFile(old) as original:
 def get(k):return original.read(old.stem+'/'+k)
 assert get('Play-High.cmd')==m['Play-High.cmd'] and all(get(k)==v for k,v in m.items() if k.startswith('runtime/'))
 same=sum(old.stem+'/'+k in original.namelist() and get(k)==v for k,v in m.items() if k.startswith('web/'))
 ref=get('PLAY.zh-CN.md').decode('utf-8-sig')
 extract=ref[ref.index('## 参考路线一'):ref.index('## 测试结果怎么读')]
 assert '没有「原地换向」' not in extract
 for k in ('M02-66-walk.svg','M02-67-journey.svg'):m[k]=get(k)
m['README.zh-CN.txt']=("风与群星之境    127K Four\n完整大世界  |  Windows / Web 独立待验版  |  2026-12-28\n\n开始游戏\n──────────\n1  请把压缩包完整解压到一个新目录，保留原 127K 目录。\n   建议用 C:\\Games\\WindStarsFour 这样的短路径。不要在压缩包里运行。\n2  在同时看到 Play-High.cmd、play.mjs、web 和 runtime 的文件夹内，\n   双击 Play-High.cmd。保持终端打开，看到「世界已就绪」即可操作。\n3  电脑需要 Node.js（建议 24）和常规路径安装的 Edge 或 Chrome。\n   包内已有 17 项浏览器运行依赖，无需 npm install。请勿单开 HTML。\n   如果窗口自动关闭，可在上述文件夹的终端中逐行运行以下命令。\n\n   node -v\n   node play.mjs --verify\n   node play.mjs --high\n\n   第二行应显示 OK 101 和下方的 Web 清单摘要。若失败，重新完整解压，\n   不要和旧版本拼用 web、runtime 或启动文件。\n\n   c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06\n\n从哪里玩起\n──────────\n新进度从风语草原开始。WASD 移动，左 Ctrl 慢走，按住鼠标右键拖动转镜，\nF 交互，M 打开星图，Esc 查看设置。首次使用本入口时选择高画质，沿用原\n自适应分辨率设置。以后保留本版偏好。若首次加载中断，可进设置确认画质。\n\n• 在草原起点按 M，点「步行导航」，选「流灯茶棚 · 紫藤寻星」。\n  跟箭头到花丛前站稳，转身看清茶案，再开星图解谜。\n• 到达折光大矿厅后，在地下第一层的金环内打开步行导航，选「找守灯人\n  的旧瓶」。原游记指引若仍在进行，先结束该指引。抬头把晶尖和棕瓶\n  同时看清，再打开星图辨色。两条短途指引都可以在星图里结束。\n• 松岭南站附近可选「六境游记」中的东坡绕行。到站先走到站台中央，\n  待箭头结束后松开移动并站稳。若显示「原地换向」，点一次完成换向，\n  等按钮恢复再单独点按召车。一直按着等解锁无效。紧急停车会中止本次\n  请求。不要穿越挡架和封闭引线。路线与操作提示见 PLAY.zh-CN.md。\n\n独立进度和回退\n──────────\nWindows 专用资料目录\n%LOCALAPPDATA%\\WindStars\\R8-63-127K-Four-World-Private\\Profile\n\n本版不带存档，沿用原 Web 键名。在独立目录中开始，不导入、不合并原 127K\n进度。请勿将旧 Profile 复制或链接到这里。同一 Windows 用户重新解压本版\n仍使用上述资料目录。下车后在安全处站稳，按 Esc 打开设置再关闭，先关\n游戏窗口，再等终端退出。需要回到原进度时，退出本版并用原版启动文件。\n短途小记与六境到访记录随当前会话保留。请勿依赖行车中或井内重开恢复。\n\n本次边界\n──────────\n私人预览，未签发 Android 或 APK。云端高画质网页做了三个隔离合成起点的\n短程交互检查，未在你的电脑上启动。Windows 真机、帧率、空档冷重开、\n整段同局网页往返、第二次上侧到站及后续载人行程和动态行车净空均未验收。\n旧的接缝短暂离地记录保留。原有双挡架和封闭段继续有效。"+'\n').replace('\n','\r\n').encode('utf-8-sig')
m['PLAY.zh-CN.md']=("# 127K Four 试玩路线\n\n开始前请按同目录 README.zh-CN.txt 完整解压，并保留原版本。这份路线说明不含存档。\n\n## 风语草原与流灯古镇\n\n在草原起点按 M，选择步行导航中的「看茶罐，解灯谜」。沿镇口巨石东侧走，循紫藤找到花丛。停下并让茶案上的罐子入镜，再打开星图。答错后可重新看。循灯巷寻找原星光，从巨石另一侧回草原。已经找到过的星光仍可重访。\n\n镇北木箱、木桶和石头依旧能推动。旧落脚点若占用了默认摆放位置，这排物件会在一旁出现。\n\n## 折光大矿厅\n\n抵达地下第一层金环，站在环内，将原游记指引结束。打开 M → 步行导航 → 折光矿厅 · 守灯人的星砂。点「找守灯人的旧瓶」，走过金环，在石柱前停下。转身仰望，让棕瓶和最高晶尖同时入镜。看清后开星图辨色，按指引回到环内并站稳。可点「结束寻瓶」原地退出。\n\n## 东坡与松岭南站\n\n在东坡的接续位置打开 M → 步行导航 → 六境游记 → 松岭南站 · 东坡绕行。跟随箭头绕行，不要从两条轨道之间穿过。若界面显示「等候站稳」，先按箭头到站台中央，再松开方向键或摇杆。也可从星图清除导航，在允许叫车的位置站稳。\n\n原车倒挡停在低站时，先点「原地换向」。车只换向，仍留在低站。等「召唤潮汐矿车」可用后重新点按，原车才会出发。按住旧按钮跨过解锁时点不生效。前进中的原车仍可以紧急停车。\n\n## 历史路线参考\n\n以下是旧版银岭车场至松岭南站的实测路线与原车操作，可用来认路。两张图均沿用历史资料，未重新验证本版全程。静态图不能判断行车中的动态净空。\n\n[步行与高程图](M02-66-walk.svg) · [联运路线与纵断面](M02-67-journey.svg)\n\n"+extract+"## 本次实测范围\n\n三个云端网页起点相互独立。草原和矿厅测试了选取、提示与退出，站台测试了导航中的等候、移动、松开旧触摸、重新召车及急停。倒挡换向另用候选控制器做隔离检查。未验证手持设备、Windows 实机帧率、全程同局网页行程或第二次上站。请保留原版资料目录。"+'\n').encode()
m['web.manifest.json']=manifest(webfiles)
record=dict(edition='WindStars R8-63 127K Four World Private',kind='Owner-only unsigned full world candidate',base='f95b5e8213cb6e7d11deb76fd60ea887710434a8',
 components=read(proof/'stage.json')['patches'],sourceSHA256=root,sourceFiles=857,webSHA256=web,webFiles=101,originalAssets=70,
 runtimeSHA256=runtimehash,runtimeFiles=17,entry=read(proof/'entry.json'),highCommand='node play.mjs --high',
 isolation='Separate profile. No imported saves or test data.',scope='Three independent offline Web entry checks. Windows, Android, hardware FPS, end-to-end Web, second upper arrival and dynamic clearance NOT RUN.')
m['web.receipt.json']=(json.dumps(record,indent=2)+'\n').encode()
m['SHA256SUMS']=''.join(sha(b)+'  '+k+'\n' for k,b in sorted(m.items())).encode()
assert len(m)==127 and len(set(k.lower() for k in m))==len(m)
for k in m:
 assert not PurePosixPath(k).is_absolute() and '..' not in PurePosixPath(k).parts and ':' not in k and '\\' not in k
 assert all(x not in k.lower() for x in ('profile/','node_modules/','fixture','input.json','seed.json','local storage','cookies'))
def assemble(path):
 with zipfile.ZipFile(path,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for k,b in sorted(m.items()):
   i=zipfile.ZipInfo(name+'/'+k,(2026,12,28,11,50,0))
   i.create_system=3;i.external_attr=0o100644<<16
   z.writestr(i,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
assemble(archive)
with tempfile.TemporaryDirectory(prefix='kfour-') as v:
 temp=Path(v);t=temp/name
 assemble(temp/archive.name)
 assert archive.read_bytes()==(temp/archive.name).read_bytes()
 with zipfile.ZipFile(archive) as z:
  assert z.testzip() is None and z.namelist()==[name+'/'+p for p in sorted(m)]
  z.extractall(temp)
 assert inv(t)==dict(sorted(m.items()))
 for line in (t/'SHA256SUMS').read_text().splitlines():
  pin,p=line.split('  ',1)
  assert sha((t/p).read_bytes())==pin
 second=verify(t)
 guards=[]
 # Negative controls on extracted, disposable copies only. Never write through linked runtime files.
 for p,marker in [('web/index.html','游戏文件不完整'),('runtime/index.js','本地浏览器启动组件校验失败')]:
  path=t/p
  assert os.stat(path).st_nlink==1
  path.write_bytes(m[p]+b' ')
  test=subprocess.run(['node','play.mjs','--verify'],text=True,cwd=t,capture_output=True)
  assert test.returncode!=0 and marker in test.stderr
  path.write_bytes(m[p]);assert verify(t)==second
  guards.append(p)
 assert inv(t)==m
assert verify(entry)==initial and sha(old.read_bytes())==record['entry']['originalZip']
result=dict(name=archive.name,bytes=archive.stat().st_size,sha256=sha(archive.read_bytes()),entries=len(m),web=web,webFiles=101,
 sameWebAsOriginalK=same,originalAssets=70,originalKUnchanged=True,runtime=runtimehash,runtimeFiles=17,launcher=launcher,
 profile=record['entry']['profile'],membersChecksum=sha(m['SHA256SUMS']),zipChecks=126,allFilesMatch=True,repeatedZipIdentical=True,
 deterministicDate='2026-12-28 11:50:00',python=platform.python_version(),zlib=zlib.ZLIB_RUNTIME_VERSION,verified=[initial,second],rejectedOnTempCopy=guards,
 unsigned=True,containsSave=False,includesSourceTree=False,windowsRun=False)
(proof/'archive.json').write_text(json.dumps(result,indent=1)+'\n')
print(json.dumps(result))


~~~
