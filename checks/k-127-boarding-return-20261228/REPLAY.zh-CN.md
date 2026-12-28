# 到站联锁的独立复核

## 只看记录，无需游戏

在本目录使用 Bash、Python 3.10+、sha256sum。W 设为仓库和游戏树外的私有空目录，采用绝对路径。下方代码在 W 中提取审计脚本与补丁，不读游戏或任何存档。使用普通模式的 Python，保留断言。

~~~sh
set -eu
umask 077
REPORT=$PWD
CHECKS=$(dirname "$REPORT")
sha256sum -c SHA256SUMS
S="$W/check"
python3 -B - "$S" <<'PY'
from pathlib import Path
import re,sys,shutil
out=Path(sys.argv[1])
out.mkdir()
parts=re.findall(r"~~~(?:python|js)\n# file: ([a-z]+\.(?:py|mjs))\n(.*?)\n~~~",Path('REPLAY.zh-CN.md').read_text(),re.S)
assert len(parts)==12 and len(set(n for n,_ in parts))==12
for name,src in parts:(out/name).write_text(src)
shutil.copyfile('handoff.patch',out/'handoff.patch')
PY
python3 -B "$S/basecheck.py" "$REPORT"
~~~

安装包、浏览器配置、私有目录和合成档内容都不需要。旧站位复核可以再将 logic.json 的 candidate.oldWindow.checked 与父目录 trace.csv.gz 的第 4705–4723 步坐标逐行对比。压缩文件为 UTF-8 JSON Lines，逐行保留原始精度。触屏记录中的 sim 和 n 指游戏求解序号，不是时间戳或帧率。

## 复现候选和撤销

完整重建需要原授权的私有输入，沿用[父版重建步骤](../k-127-recall-return-20261228/REPLAY.zh-CN.md)。在父版工作区只重建候选、关闭 127/127K 的对照和普通默认构建，保留 J、K、A、C、INPUTS、PUB、OBS、CSS、ENTRY、CORE、Q、M、OLD、SEED、PACK、CHROME 的绝对路径及父版提取好的脚本目录 OLD_TOOLS。不必重跑任何返站游戏。J 是父版候选根，内含 coach，整树摘要必须为 `572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85`。新工作区 W、S、REPORT 仍用本页第一段定义。环境采用原 Linux、Node、TypeScript、Vite 与已校验依赖。

~~~sh
cp "$OLD_TOOLS/stage.py" "$S/stage.py"
N="$W/candidate"
idle_rail_check() {
  chrt --idle 0 nice -n 19 ionice -c 3 taskset -c "$CORE" "$@"
}
idle_rail_check python3 -B "$S/step.py" "$J" "$N" "$INPUTS"
cmp "$N/stage.json" "$REPORT/stage.json"
(cd "$N/coach" && idle_rail_check node --v8-pool-size=1 node_modules/typescript/bin/tsc --noEmit --pretty false)
idle_rail_check python3 -B "$C/build.py" "$A" "$N" "$INPUTS" "$PUB" "$OBS" "$CSS" "$ENTRY" "$W/web" on
cmp "$REPORT/build.json" "$W/web/proof.json"
(cd "$W/web/runner" && node play.mjs --verify)
idle_rail_check python3 -B "$C/build.py" "$A" "$N" "$INPUTS" "$PUB" "$OBS" "$CSS" "$ENTRY" "$W/off" off
cmp "$REPORT/off.json" "$W/off/proof.json"
idle_rail_check python3 -B "$S/guard.py" "$OLD_TOOLS" "$K" "$J" "$N" "$W" > "$W/bounds.json"
cmp "$REPORT/bounds.json" "$W/bounds.json"
~~~

step.py 只在新副本里执行正向、反向、再正向三次，每次验证整树并确认重复应用被拒。反向恢复到准确父版后，原两份补丁仍按[父版方法](../k-127-recall-return-20261228/REPLAY.zh-CN.md)各自可撤销。运行时回退应切回父版的完整构建和校验文件。若只在另建的源码副本回退，可在该副本的 coach 下依次执行以下两条命令。重建时使用原 J 的构建元数据，勿把新摘要套给旧树。

~~~sh
git apply --no-index --check --reverse "$REPORT/handoff.patch"
git apply --no-index --reverse "$REPORT/handoff.patch"
~~~

## 隔离判定与生产网页

旧记录只供离线判定。M、OLD 是父版列出的原 63 与 73 校验输入。前两条命令不启动游戏。生成的 peer-unit.mjs 只向隔离测试中的状态端口提供故障读数，不操作运营中的世界。

~~~sh
idle_rail_check python3 -B "$S/unit.py" "$Q" "$M" "$K" "$J" "$N" "$OLD" "$CHECKS/k-127-recall-return-20261228/trace.csv.gz" "$W/unit"
idle_rail_check python3 -B "$S/peers.py" "$K" "$W/unit" "$OLD"
for part in regression logic peers
do
  cmp "$W/unit/$part.json" "$REPORT/$part.json"
done
~~~

原私包只读。复用固定的 127 校验脚本中关于合成测试输入的几行声明。WS_INPUT 指向原模板 input.json，摘要固定为 490c5db2 开头，不可替换成玩家档案。以下只写 W 下的验证副本及浏览器隔离临时目录。BROWSER_CORES 是允许的云端 CPU 列表，使用该项目的串行渲染锁。

~~~sh
idle_rail_check python3 -B "$S/prepare.py" "$PACK" "$W/web" "$CHROME" "$W/entry"
cmp "$REPORT/entry.json" "$W/entry/result.json"
python3 -B "$S/header.py" "$C/web.mjs" "$S/touch.mjs"
mkdir "$W/mobile"
cp "$REPORT/touch-actions.jsonl" "$W/mobile/commands.jsonl"
export WS_OUT="$W/mobile" CHROMIUM_BIN="$CHROME" WS_INPUT WS_SEED="$SEED" WS_CASE=touch
(cd "$W/entry" && flock -n /tmp/windstars-render-serial.lock nice -n 19 ionice -c 3 taskset -c "$BROWSER_CORES" node --v8-pool-size=1 "$S/touch.mjs")
~~~

重测推荐逐行追加命令，先建空 commands.jsonl，等 AWAIT 后观察原按钮及 HUD 再给下一行。触屏与动画采用自然时钟，机器负载会影响步号和位移。原第 4、5 批对折叠列表内的按钮做了未命中的检查，第 6 批在地图打开时等步进超时。复测可直接点清除和关闭。若时间漂移造成额外移动，先放开键再根据界面继续。不要把原局坐标赋给角色。原始脚本仅给出实际操作途径，不保证精确时序重现。

## 检查代码


~~~python
# file: basecheck.py
"""Offline, dependency-free verification of the raw K handoff captures. No game or user save needed."""
import gzip,hashlib,itertools,json,math,sys,re,collections
from pathlib import Path
if not __debug__:raise RuntimeError('Assertions required')
sha=lambda b:hashlib.sha256(b).hexdigest()
manifest='f44e4bab812328eae4cc4487bdeb7581033df22a361289c549f67babc4ad3dc4'
src='452efaa36b4cad6b8058add8f0173dbf739f7fa6186bb55888b27af346d1e937'
parent='572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'
launch='3133d9548f14edfcb2ef3202dd004408a341c269dc9e8b059690e2b299f6fc6b'
lo,hi='m02.tide-ledge.b','m02.silver-ridge.a'
home,upper=1.8000000000000007,131.10034580084422
load=lambda p:json.loads(p.read_bytes())
def split(d,s):
 parts=sorted(d.glob(s+'-*.jsonl.gz'))
 assert len(parts)>0
 for n,p in enumerate(parts,1):
  assert p.name==f'{s}-{n:03}.jsonl.gz'
  with gzip.open(p,'rb') as f:
   for line in f:
    assert line.endswith(b'\n')
    yield line
def runs(rr):
 spans=[]
 for g in rr:
  if not spans or spans[-1][1]+1!=g:spans.append([g,g])
  else:spans[-1][1]=g
 return spans
def construction(d):
 a=load(d/'stage.json');on=load(d/'build.json');off=load(d/'off.json')
 b=load(d/'bounds.json');c=load(d/'entry.json')
 assert a['parent']==parent and a['source']==src and a['files']==854 and a['pins']==79
 assert a['patch']==sha((d/'handoff.patch').read_bytes())=='bdda4104d1bff8c237415e083879e5dc4f5a89dd24ee55fcc3e00ee6a57a008c'
 assert sorted(a['changed'])==['src/cartography/m02-world-ride.ts','tools/m04-69.mjs']
 assert a['entry']['lines']==3 and a['entry']['original']==a['entry']['off']!=a['entry']['candidate']
 assert a['history']==[[1,src],[-1,parent],[1,src]] and a['repeatRejected']==3
 for k in (on,off):
  assert (k['source'],k['sourceFiles'],k['entries'],k['unchangedAssets'],k['storage'],k['copyReject'])==(src,854,101,70,30,6)
  assert k['chunks']==k['reachable']==29 and k['verified'][-1]=='OK 101 '+k['manifest']
 assert on['manifest']==b['on']['manifest']==c['manifest']==manifest and c['verifiedMembers']==126 and c['candidateLauncher']==launch
 assert off['manifest']==b['off']['manifest']!=manifest
 assert b['defaultByteEqual'] and b['parentDefaultBytesMatch'] and not b['offSameBundleAsParent']
 assert b['off']['gateConstantFalse'] and not b['on']['gateConstantFalse'] and not b['off']['footBridge'] and b['on']['footBridge']
 u=load(d/'logic.json')['candidate'];r=load(d/'regression.json')
 assert u['source']==a['changed']['src/cartography/m02-world-ride.ts'][1]==r['candidate']['source']
 assert [q[0] for q in u['oldWindow']['checked']]==list(range(4705,4724))
 assert all(q[2:]==['等候站稳',False,0] for q in u['oldWindow']['checked'])
 assert len(u['handoff'])==6 and all(k['freshAccepted'] and len(k['blocked'])==7 for k in u['handoff'])
 assert len(u['denials']['beforeAndLastTickAndFreshRetry'])==63 and len(u['beforeDispatch'])==33
 assert r['original']['tickTide']==r['candidate']['tickTide'] and r['candidate']['revokeExact']==27
def browser(d,prefix):
 a=list(map(json.loads,split(d,prefix)))
 meta=a[0];assert meta['manifest']==manifest and meta['launcher']==launch and meta['check']==101 and not meta['fresh'] and meta['offline']
 assert meta['viewport']==dict(width=844,height=390)
 assert a[-1]==dict(kind='done',seen=89,kept=[True]*8,errors=0,entry=True)
 u=[x for x in a if x['kind']=='input'];states=[x for x in a if x['kind']=='state'];points=[x for x in a if x['kind']=='point']
 assert all(e['trusted'] for e in u)
 assert [x['n'] for x in states]==sorted(x['n'] for x in states)
 p0=states[0]
 for z in states:
  assert z['quality']==2 and not z['auto'] and not z['fallback'] and z['fleet']==[5,2]
  assert z['yard']==p0['yard'] and z['yard'][2:]==[True,True] and z['stock'][:2]==p0['stock'][:2]
  if z['tide']:assert z['tide']['body']==p0['tide']['body']
 for z in a:
  if z['kind']=='screen':assert sha((d/(prefix+'-'+z['k']+'.jpg')).read_bytes())==z['sha']
 for e in u:
  if e['ev']=='click' and e.get('type')=='touch':
   assert any(k['ev']=='pointerdown' and k['pointer']==e['pointer'] and k['sim']<=e['sim'] and k['primary'] for k in u)
 return a,u,states,dict(observations=len(states),trusted=len(u),screens=[x['k'] for x in a if x['kind']=='screen'],
  touchClicks=sum(e['ev']=='click' and e.get('type')=='touch' for e in u),halts=[x['op'] for x in a if x['kind']=='halt'],
  failedHitTests=[x['k'] for x in points if not x['hit']],first=states[0]['n'],last=states[-1]['n'],oldKeys=8,requests=89)
def smoke(d):
 a,u,states,report=browser(d,'touch')
 def pick(name):return next(z for z in states if z['tag']==name)
 def at(n):return next(z for z in states if z['n']==n)
 assert any(x['kind']=='map' and x['walk']=='步行导航' and '六境游记' in x['summary'] and any('松岭南站' in s for s in x['options']) for x in a)
 assert any(x['ev']=='click' and x['id']=='wayClear' for x in u)
 for t in ['check:no-departure','down:call']:
  q=pick(t);assert q['call']['disabled'] and q['call']['visible'] and '在站台中部' in q['hud'] and q['call']['label']=='等候站稳'
 w=pick('center:');assert w['call']['disabled'] and '松开移动' in w['hint'] and '在站台中部' not in w['hud']
 assert math.dist(pick('down:call')['p'],w['p'])>.75
 c=[e for e in u if e['id']=='call' and e['ev']=='click'];assert len(c)==2
 stale,request=c
 assert stale['pointer']!=request['pointer'] and not stale['disabled'] and request['sim']>stale['sim']
 down=next(e for e in u if e.get('pointer')==stale['pointer'] and e['ev']=='pointerdown')
 assert down['disabled'] and down['sim']<w['n']<stale['sim']
 assert all(not z['tide']['calling'] and z['stock'][2][1:3]==[home,0] for z in states if z['n']<request['sim'])
 for k in ['check:held-then-released','check:two-finger-release','check:exit','check:centered-stick-released']:
  q=pick(k);assert not q['call']['disabled'] and q['call']['visible'] and not q['tide']['calling']
 secondary=[e for e in u if e['ev']=='pointerdown' and e['id']=='call' and not e['primary']]
 assert len(secondary)==2 and all(e['disabled'] for e in secondary)
 for e in secondary:
  assert any(t['id']=='stick' and t['ev']=='pointerdown' and t['primary'] and t['sim']<e['sim'] for t in u)
  assert any(t.get('pointer')==e['pointer'] and t['ev']=='pointercancel' for t in u)
 assert all(x['stock'][2][2]>0 and x['tide']['calling'] for x in [pick('check:moving'),pick('tap:stop-tide')])
 brake=next(e for e in u if e['ev']=='click' and e['id']=='stop-tide')
 assert brake['call'] and not brake['disabled']
 end=pick('stationary:')
 for x in [end,pick('check:emergency-held'),pick('check:denied-after-stop')]:
  assert x['tide']['fault']=='user-stop' and x['tide']['arm']=='brake' and not x['tide']['calling']
  assert x['stock'][2][2]==0 and x['stock'][2][1]==end['stock'][2][1] and x['call']['disabled']
 return report|dict(stale=[down['sim'],stale['sim']],stickConflicts=[x['sim'] for x in secondary],accepted=request['sim'],
  brakeTap=brake['sim'],stopObserved=end['n'],stopM=end['stock'][2][1],beforeV=pick('tap:stop-tide')['stock'][2][2])

def basecheck(d):
 construction(d)
 receipt=smoke(d)
 assert receipt|dict(raw=sha(b''.join(split(d,'touch'))))==load(d/'touch.json')
 p=load(d/'peers.json')
 assert len(p['results'])==len(set(r[0] for r in p['results']))==56
 assert all(r[2:]==[True]*4 for r in p['results'])
 assert sorted(r[0] for r in p['results'] if r[1])==['intertie/busy','lake/busy','lake/calling']
 for who in ('mine','passenger'):
  assert sum(r[0].startswith(who+'/') for r in p['results'])==6
 print('OK',manifest,'touch',receipt['trusted'],'old window 19','peer locks',len(p['results']))
if __name__=='__main__':basecheck(Path(sys.argv[1]).resolve())


~~~

~~~python
# file: step.py
"""Apply the follow-up only to the verified joint candidate. Keep both source roots private."""
from pathlib import Path
from stage import inventory,digest,pins,sha
import sys,shutil,subprocess,json,os
if not __debug__:raise ValueError("assertions required")
j,out,assets=map(lambda p:Path(p).resolve(),sys.argv[1:])
parent='572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'
expected='452efaa36b4cad6b8058add8f0173dbf739f7fa6186bb55888b27af346d1e937'
root=j/'coach';dest=out/'coach'
a=inventory(root)
assert digest(a)==parent==json.loads((j/'stage.json').read_bytes())['source']
assert len(pins(a))==79
cfg=json.loads((j/'result.json').read_bytes())
assert len(cfg['observed']['effective'])==57 and cfg['source']==parent
assert sha((j/'flags.json').read_bytes())=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
patch=Path(__file__).resolve().with_name('handoff.patch').read_bytes()
assert sha(patch)=='bdda4104d1bff8c237415e083879e5dc4f5a89dd24ee55fcc3e00ee6a57a008c'
assert not out.exists() and not out.is_relative_to(j)
os.umask(0o077)
out.mkdir()
shutil.copytree(root,dest,symlinks=True)
steps=[]
for s in [1,-1,1]:
 cmd=['git','apply','--no-index','--whitespace=error-all']+(['--reverse'] if s<0 else [])
 def call(check=False):
  return subprocess.run(cmd+(['--check'] if check else [])+['-'],cwd=dest,input=patch,capture_output=True)
 call(True).check_returncode()
 call().check_returncode()
 assert call(True).returncode==1
 b=inventory(dest)
 assert len(pins(b))==79 and set(b)==set(a)
 assert digest(b)==(expected if s>0 else parent)
 steps.append([s,digest(b)])
changed={p:[sha(a[p]),sha(b[p])] for p in sorted(a) if a[p]!=b[p]}
assert list(changed)==['src/cartography/m02-world-ride.ts','tools/m04-69.mjs']
assert a==inventory(root)
shutil.copyfile(j/'flags.json',out/'flags.json')
entry=json.loads(subprocess.check_output(['node',Path(__file__).resolve().with_name('entry.mjs'),j,out,assets]))
assert cfg['observed']['transformedMain']==entry['original']==entry['off']
cfg['observed']['transformedMain']=entry['candidate']
cfg.update(source=expected,baseSource=parent,sourceDiff=changed)

(out/'result.json').write_text(json.dumps(cfg,indent=1)+'\n')
proof=dict(parent=parent,source=expected,files=854,patch=sha(patch),changed=changed,pins=79,effective=57,entry=entry,history=steps,repeatRejected=3)
(out/'stage.json').write_text(json.dumps(proof,indent=1)+'\n')
print(expected)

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
assert.equal(sha(a),'2099242cc741cd1706f806566ca4bc74336c96b250908a0344f6b3a2fffabd52')
assert.equal(sha(b),'cef8af3347f418acf96598c3d878737b4cf4dfb3e94e679b10da72bdae1dfd32')
assert.equal(a,off)
const delta=b.split('\n').filter(x=>x.includes("readTideFoot"))
assert.equal(delta.length,3)
assert.equal(b.split('\n').filter(x=>!delta.includes(x)).join('\n'),a)
console.log(JSON.stringify({original:sha(a),candidate:sha(b),off:sha(off),lines:delta.length,sha256:sha(delta.join('\n'))}))

~~~

~~~python
# file: guard.py
"""Re-use the parent opt-in audit. Explicitly check the gated read in the minified output."""
import json,hashlib,sys,subprocess,shutil,os,re
from pathlib import Path
from stage import inventory,digest,sha
if not __debug__:raise RuntimeError('assertions required')
old,k,parent,candidate,w=map(lambda s:Path(s).resolve(),sys.argv[1:])
bs=old/'bounds.py'
assert sha(bs.read_bytes())=='af89a50c3908d72dd8366d1941f5285dfdf7cd03b82e1e9cfcafeaa6e2cd3968'
txt=bs.read_text()
assert txt.count('s[p-150:p]')==1
txt=txt.replace('s[p-150:p]','s[p-300:p]').replace(' return dict(manifest=b',''' assert s.count("按东坡指引") == s.count("tideFoot") == int(mode=="web")
 assert ("tideFoot" in scripts(web)) == (mode=="web")
 return dict(footBridge=mode=='web',manifest=b''')
for folder in ['default-K','default','guard-copy']:
 assert not (w/folder).exists()
out=subprocess.check_output([sys.executable,'-B','-c',txt,k,candidate,w],input=b'',cwd=Path(__file__).resolve().parent)
data=json.loads(out)
def sets(root):
 return {p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}
assert data['defaultFiles']==sets(parent.parent/'default')
data['parentDefaultBytesMatch']=True
data['offSameBundleAsParent']=sets(w/'off/runner/web')==sets(parent.parent/'off/runner/web')
assert not data['offSameBundleAsParent']
assert len(sets(w/'off/runner/web'))==len(sets(parent.parent/'off/runner/web'))
data['offFilesSameAsParent']=sum(sets(parent.parent/'off/runner/web').get(k)==v for k,v in sets(w/'off/runner/web').items())
print(json.dumps(data,ensure_ascii=False,indent=1))


~~~

~~~python
# file: prepare.py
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
assert on=='f44e4bab812328eae4cc4487bdeb7581033df22a361289c549f67babc4ad3dc4'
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
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=out,text=True).strip()=='OK 101 '+on
assert sha(archive.read_bytes())==pack and sha((out/'play.mjs').read_bytes())==sha(new)
proof=dict(manifest=on,originalZip=pack,verifiedMembers=126,originalLauncher=sha(old),candidateLauncher=sha(new),onlyChangedLine=13,windowsCmdReadOnly=True)
(out/'result.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
print(proof)


~~~

~~~python
# file: unit.py
"""Replay pinned controller faults, then compare station decisions. No web/game access."""
import json,csv,gzip,sys,subprocess,os
from pathlib import Path
from stage import inventory,digest,sha
if not __debug__:raise RuntimeError('assertions required')
q,m,k,parent,candidate,oldruns,archive,d=map(lambda s:Path(s).resolve(),sys.argv[1:])
assert sha((q/'logic.mjs').read_bytes())=='62999053efe96050a031a5973f875bbdb08106aa3f508fff708af5bcfd79e66b'
assert sha((q/'regression.py').read_bytes())=='7024821179921380c40f506dd113bc1ddbb475f6297d41d2ed7364fff4b6fb12'
assert sha(archive.read_bytes())=='0dbd1d029f1c143245016152dd7344667974b060ff50143557480acff9146def'
for p,expected in [(k,'3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'),(parent,'572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'),(candidate,'452efaa36b4cad6b8058add8f0173dbf739f7fa6186bb55888b27af346d1e937')]:
 assert digest(inventory(p/'coach'))==expected
d.mkdir()
(d/'coach').symlink_to(candidate/'coach',target_is_directory=True)
def stage(p):return json.loads((p/'stage.json').read_bytes())
pairs=stage(parent)['changed']
for name,(before,after) in stage(candidate)['changed'].items():
 assert pairs[name][1]==before
 pairs[name][1]=after
(d/'stage.json').write_text(json.dumps(dict(changed=pairs)))
rows=[]
with gzip.open(archive,'rt') as f:
 for r in csv.DictReader(f):
  if r['segment']=='22' and r['call']=='1':
   assert r['button']=='原地换向' and r['gear']=='-1' and r['arm']=='brake' and r['calling']=='0' and r['v']=='0'
   rows.append(dict(n=int(r['n']),call=int(r['call']),p=[float(r[t]) for t in 'xyz'],segment=int(r['segment']),cue=r['cue']))
assert [r['n'] for r in rows]==list(range(4705,4724))
(d/'previous-window.json').write_text(json.dumps(rows))
def run(args,output):
 raw=subprocess.check_output(args)
 (d/output).write_bytes(raw);return json.loads(raw)
x=run([sys.executable,'-B',q/'regression.py',m,k,d],'regression.json')
assert x['candidate']['revokeExact']==27
s=(q/'logic.mjs').read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
rep("const rig=(kind='returned',initial='')","const rig=(kind='returned',initial='',where=null)")
rep('new V(...cold.at(-1).point)','new V(...(where??cold.at(-1).point))')
rep('const o={combined:true,',"const o={combined:true,tideFoot:()=>bad('guide')?'guide':bad('move')?'move':bad('unknown')?undefined:'ready',")
rep("const bad=[...sensorFaults,","const bad=['guide','move','unknown',...sensorFaults,")
rep("for(const failure of [...sensorFaults,","for(const failure of ['guide','move','unknown',...sensorFaults,")
rep(' const inUse=rig();',(Path(__file__).parent/'extra.mjs').read_text()+'\n const inUse=rig();')
(d/'logic.mjs').write_text(s)
a=run(['node','--v8-pool-size=1',d/'logic.mjs',k/'coach',d/'coach',oldruns],'logic.json')
b=a['candidate']
print(json.dumps(dict(held=len(b['oldWindow']['checked']),handoff=len(b['handoff']),beforeDispatch=len(b['beforeDispatch']),faults=len(b['denials']['beforeAndLastTickAndFreshRetry']),interrupt=len(b['denials']['interrupt']),revoke=x['candidate']['revokeExact'])))


~~~

~~~js
# file: extra.mjs

 // This is a standalone decision test. The isolated driver performs the reverse
 // trip to the low berth as in M02-73. Never pass these inputs to a live game.
 const fp=(id,primary=true,detail=1)=>({pointerId:id,isPrimary:primary,button:0,detail})
 const exercise=(a,b)=>{const t=a.api.callButton;t.onpointerdown(fp(88));if(b)b(t);t.onclick(fp(88))}
 const starts=[]
 for(const mode of ['returned','manual-forward']){
  const expected=mode==='returned'?-1:1
  function idle(r){assert(!r.api.calling()&&!r.api.dispatch()&&!r.log.grants.length&&r.view().direction===expected&&r.view().s===home&&r.view().v===0)}
  for(const key of ['guide','move','unknown']){
   const q=rig(mode,key),u=q.paint(),b=q.api.callButton
   assert(u.visible&&!u.enabled&&u.label==='等候站稳'&&!u.stop)
   assert(u.hint.includes(key==='guide'?'按东坡指引':'松开移动'))
   b.onpointerdown(fp(12));q.deny('');assert(q.paint().enabled)
   b.onclick(fp(12));idle(q)
   exercise(q,()=>q.deny(key));idle(q)
   q.deny('');assert(q.paint().enabled)
   exercise(q,()=>{q.deny(key);assert(!q.paint().enabled);q.deny('');assert(q.paint().enabled)})
   idle(q)
   const j=q.paint().label
   b.onpointerdown(fp(77));b.onclick(fp(78));idle(q)
   b.onpointerdown(fp(87,false));b.onclick(fp(87));idle(q)
   exercise(q,b=>b.onpointercancel(fp(88)));idle(q)
   exercise(q,()=>q.api.clear());idle(q)
   assert(q.paint().enabled)
   exercise(q);assert(q.api.calling()&&q.api.dispatch()===(expected===1))
   starts.push({mode,key,j,locked:u.label,hint:u.hint,blocked:['disabled-to-ready','before-ui-update','held-across-lock','wrong-pointer','secondary-pointer','cancel','blur'],freshAccepted:true})
  }
 }
 out.handoff=starts
 const samples=JSON.parse(txt(join(next,'../previous-window.json')))
 const checked=[]
 const alg=txt(join(next,'tools/m04-69.mjs')).match(/^ *'  readTideFoot=\(\)=>([^\n]+);'\);$/m)[1]
 const foot=Function('m04tour','stickId','pad','key','game','return '+alg)
 const run=(home,id=-1,x=0,z=0,button='',vx=0,vz=0)=>foot({snapshot:()=>({leg:home?'home':''})},id,{x,z},k=>k===button,{v:{x:vx,z:vz}})
 assert.equal(run(false),'ready')
 for(const button of ['KeyW','KeyS','KeyA','KeyD'])assert.equal(run(false,-1,0,0,button),'move')
 for(const args of [[1],[0],[-1,.2],[-1,0,-.25],[-1,0,0,'',.2],[-1,0,0,'',0,-.2],[-1,0,0,'',NaN]])assert.equal(run(false,...args),'move')
 for(const row of samples){
  assert(row.n===4705+checked.length&&row.call===1&&row.segment===22&&row.cue.includes('在站台中部站稳'))
  const h=run(row.segment===22)
  const q=rig('returned',h,row.p),ui=q.paint(),b=q.api.callButton
  assert(h==='guide'&&ui.visible&&!ui.enabled&&ui.label==='等候站稳')
  b.onpointerdown(fp(1));b.onclick(fp(1));reject(q,String(row.n))
  q.deny('');assert.equal(q.paint().label,'原地换向')
  b.onclick(fp(1));reject(q,'stale '+row.n)
  checked.push([row.n,row.p,ui.label,q.api.calling(),q.log.grants.length])
 }
 assert.equal(checked.length,19)
 out.oldWindow={method:'offline original 19 landing positions + guide leg, isolated decision fixture only',sha:sha(alg),checked}


~~~

~~~python
# file: peers.py
"""Independent component verification using production gates and dummy status ports only."""
from pathlib import Path
import json,hashlib,subprocess,sys
if not __debug__:raise RuntimeError('assertions required')
s=Path(__file__).resolve().parent
k,d,h=map(lambda v:Path(v).resolve(),sys.argv[1:])
a=(d/'logic.mjs').read_bytes()
assert hashlib.sha256(a).hexdigest()=='208a8880c626fa993ef3bb91ef2f4e2526d5bcde65c639fe3075ca4e37daa224'
t=a.decode()
def sub(x,y):
 global t
 assert t.count(x)==1,x
 t=t.replace(x,y)
sub("const test=(root,changed)=>{",(s/'peers.mjs').read_text()+"\nconst test=(root,changed)=>{")
sub("tideClear:()=>!bad('yard')","tideClear:()=>condition.startsWith('pair/')?checkPeer(condition.slice(5)).tideClear():!bad('yard')")
sub("claimBlocked:()=>bad('other-rider')","claimBlocked:()=>condition.startsWith('pair/')?checkPeer(condition.slice(5)).claimBlocked():bad('other-rider')")
sub(' const inUse=rig();',(s/'peercheck.mjs').read_text()+'\n const inUse=rig();')
script=d/'peer-unit.mjs'
script.write_text(t)
z=json.loads(subprocess.check_output(['node','--v8-pool-size=1',script,k/'coach',d/'coach',h]))
r=z['candidate'].pop('peerInterlock')
assert z==json.loads((d/'logic.json').read_bytes()) and len(r['results'])==56
(d/'peers.json').write_text(json.dumps(r,indent=1)+'\n')
print('fixture gates',len(r['results']),'other rider claims',sum(i[1] for i in r['results']))


~~~

~~~js
# file: peers.mjs
// In-process fixture, no page, no game state and no control over the live journey.
// Use the exact yard, shared berth, rider claim and both other service predicates.
const jade=txt(join(next,'src/cartography/m02-jade-mirror-entry.ts'))
const yd=txt(join(next,'src/cartography/m02-unified-yard.local.ts'))
assert.equal(sha(jade),'cd9e86aa78e4c16ca84610ea5b716011cfd3ca7f455bbba8f98a2d6cf911bab3')
assert.equal(sha(yd),'732ff725e8a51aa93e997cad2a09226240121784a0c10e8289f75ee7bf3daf39')
const portion=(src,start,stop)=>{
 const i=src.indexOf(start);assert(i>0&&i===src.lastIndexOf(start))
 const j=src.indexOf(stop,i+start.length);assert(j>i)
 return src.slice(i,j)
}
const yard=portion(yd,'clearForTide:()=>closedReceiver',',\n   busy:')
const shared=portion(jade,'share.closed=()=>{',';\n const inbound=')
const claims=portion(jade,'tideClear:()=>host.tideClear','});\n   services.push(mine)')
const combine=Function('x','const {closedReceiver,pending,authorized,plate,rig,coach,passenger,desk,roles,drives,share,points,runtime,permanent,active,ready,valid,p,bank,services,lake,mine}=x; const host={tideClear:({'+yard+'}).clearForTide}; '+shared+'; return {'+claims+'}')
const faults=['receiver','pending','authority','plate','boarding','coach','invalid','disabled','sensor','donor','desk',
 'stock','permanent','active','ready','jade','s43','opening','count','reading0','reading1','steel0','steel1','far','runtime','missing']
const roles=['mine','passenger']
for(const id of roles)for(const tag of ['target','moving','speed','arm','blocked','query'])faults.push(id+'/'+tag)
for(const id of ['lake','intertie'])for(const tag of ['calling','busy','occupied','switch','blocked','query','arm','speed','selected'])faults.push(id+'/'+tag)
const checkPeer=bad=>{
 const state=role=>({occupied:bad===role+'/occupied',switchContext:bad===role+'/switch',blockedBy:bad===role+'/blocked'?'other':null,
  reason:bad===role+'/query'?'QUERY_FAULT':'BERTH',v:bad===role+'/speed'?.1:0,arm:bad===role+'/arm'?'power':'brake'})
 const service=role=>({state:()=>state(role),calling:()=>bad===role+'/calling',busy:()=>bad===role+'/busy',map:()=>({dynamic:{selected:bad===role+'/selected'?['reserved']:[]}})})
 const map=f=>Object.fromEntries(roles.map(role=>[role,f(role)]))
 const lake=service('lake'),mine={},services=[lake,service('intertie'),mine];if(bad==='missing')services.pop()
 return combine({closedReceiver:bad!=='receiver',pending:bad==='pending',authorized:bad==='authority',plate:bad==='plate',rig:{
   openBoardingRole:bad==='boarding',points:{donor:bad==='donor'},receiverBuffer:{isValid:()=>bad!=='invalid',isEnabled:()=>bad!=='disabled',isSensor:()=>bad==='sensor'},
   travel:map(role=>({stationary:bad!==role+'/moving'}))},coach:{busy:()=>bad==='coach'},passenger:{busy:()=>false},
   desk:{state:()=>({phase:bad==='desk'?'reserved':'idle'})},roles,drives:map(role=>({target:()=>bad===role+'/target',cart:{view:()=>state(role)}})),
   share:{stock:bad!=='stock'},points:{view:()=>({phase:bad==='opening'?'opening':'closed',readings:[0,1].slice(0,bad==='count'?1:2).map(i=>({ready:bad!=='reading'+i,steel:bad==='steel'+i}))})},
   runtime:{state:()=>({...state('intertie'),s:bad==='far'?4.1:4}),busy:()=>bad==='runtime'},permanent:bad==='permanent',active:bad==='active',
   ready:bad==='ready',valid:()=>bad!=='jade',p:{jadeHold:{},s43Held:()=>bad!=='s43'},bank:{sM:4},services,lake,mine})
}
assert(checkPeer('').tideClear()&&!checkPeer('').claimBlocked())
for(const failure of faults)assert.equal(checkPeer(failure).tideClear(),false,failure)


~~~

~~~js
# file: peercheck.mjs
 const results=[]
 for(const fault of faults){
  const name='pair/'+fault
  const early=rig();assert(early.paint().enabled);early.deny(name);early.click();reject(early,name)
  const late=rig();assert(late.paint().enabled);late.click()
  for(let i=1;i<ticks;i++)late.tick()
  late.deny(name);late.tick();reject(late,name)
  late.deny('');assert(late.paint().enabled);late.click()
  for(let i=0;i<ticks;i++)late.tick()
  assert(late.view().direction===1&&late.paint().enabled&&!late.log.grants.length)
  late.deny(name);late.click()
  assert(!late.api.calling()&&!late.api.dispatch()&&!late.log.grants.length&&late.view().v===0&&late.view().s===home&&!late.log.commands.includes('power'),name)
  late.deny('');assert(late.paint().enabled);late.click()
  assert(late.api.calling()&&late.api.dispatch())
  results.push([fault,checkPeer(fault).claimBlocked(),true,true,true,true])
 }
 out.peerInterlock={source:[sha(yd),sha(jade)],predicates:[sha(yard),sha(shared),sha(claims)],columns:['fixture','claimAlsoBlocked','beforeTurnDenied','lastTurnTickDenied','beforeDispatchDenied','freshAfterClearAccepted'],results}


~~~

~~~python
# file: header.py
"""Restore only the original synthetic fixture declarations, from the pinned public test."""
import sys,hashlib
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
base,dest=map(lambda x:Path(x).resolve(),sys.argv[1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(base.read_bytes())=='f308c67941b87cb3540b45c630f4ad503358bcf3d0124412f57009d1ea01f1ba'
lines='\n'.join(base.read_text().splitlines()[17:21])
src=dest.read_text();assert src.count('// REUSE_PUBLIC_FIXTURE_DECLARATIONS')==1
dest.write_text(src.replace('// REUSE_PUBLIC_FIXTURE_DECLARATIONS',lines))


~~~

~~~js
# file: touch.mjs
// Offline Chromium test of the pinned production pages. No network, production edit, camera writes or game API inputs.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as add} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {loadavg} from 'node:os'
const sha=b=>createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(read(f))
const {WS_OUT:out,CHROMIUM_BIN:chrome,WS_INPUT:fixture,WS_SEED:seed,WS_CASE:mode}=process.env
const root=process.cwd(),boot=join(root,'play.mjs')
assert.equal(mode,'touch')
assert.equal(sha(read(chrome)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(seed)),'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
assert.equal(sha(read(fixture)),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const data=json(fixture),SLOT='windstars.save.2'
data.position={region:'windstars.base.site.silver',layer:'L0',xyz:[50.13,19.589317319238802,-181.285],yaw:0}
data.prefs.quality=2
// REUSE_PUBLIC_FIXTURE_DECLARATIONS
const game=await import(pathToFileURL(boot)),{chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const stock=game.validate()
assert.equal(stock.length,101)
assert.equal(game.expected,'f44e4bab812328eae4cc4487bdeb7581033df22a361289c549f67babc4ad3dc4')
import {mkdirSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
const origin=new URL(game.entry).origin,directory=mkdtempSync(join(tmpdir(),'ws-k-touch-')),viewport={width:844,height:390}
const mobile={hasTouch:true,isMobile:true,locale:'zh-CN'}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const pre=await chromium.launchPersistentContext(join(directory,'Profile'),{executablePath:chrome,headless:true,chromiumSandbox:false,offline:true,serviceWorkers:'block',args,...mobile})
try{
 await pre.setStorageState({cookies:[],origins:[{origin,localStorage:Object.entries(copy).map(([name,value])=>({name,value}))}]})
}finally{await pre.close()}
chromium.launchPersistentContext=async function(dir,options){return launch.call(this,dir,{...options,...mobile})}
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory,browser:chrome,viewport,args}})
chromium.launchPersistentContext=launch
const log=(kind,data)=>add(join(out,'touch.jsonl'),JSON.stringify({kind,...data})+'\n')
try{
 assert(!fresh&&page.url()===game.entry)
 const cdp=await ctx.newCDPSession(page), ui=s=>page.locator(s),tour=ui('#wayList details[data-m04-tour="m04-six-walks"]')
 const target=k=>k==='call'||k==='stop-tide'?ui('#m02-rail-controls [data-m02="'+k+'"]'):k==='east'?tour.locator('button').filter({hasText:'松岭南站'}):k==='cancel'?tour.locator('button').filter({hasText:'结束指引'}):ui('#'+k)
 const meta={manifest:game.expected,check:stock.length,launcher:sha(read(boot)),initial:sha(JSON.stringify(Object.entries(copy))),viewport,fresh,version:ctx.browser().version(),offline:await page.evaluate(()=>!navigator.onLine&&!navigator.serviceWorker?.controller)}
 log('meta',meta)
 page.on('console',m=>{if(m.text().startsWith('touch76 ')){log('input',JSON.parse(m.text().slice(8)))}})
 // Passive capture only. No page-side writes to game, storage, scheduler or controller.
 await page.evaluate(()=>{
  for(const ev of ['pointerdown','pointerup','pointercancel','click','keydown','keyup'])document.addEventListener(ev,e=>{
   const c=document.querySelector('#world'),d=c.dataset,b=e.target?.closest?.('button,#stick')??e.target
   console.log('touch76 '+JSON.stringify({ev:e.type,key:e.code,primary:e.isPrimary,detail:e.detail,pointer:e.pointerId,type:e.pointerType,trusted:e.isTrusted,id:b?.id||b?.dataset?.m02||b?.tagName,
    disabled:b?.disabled,action:b?.dataset?.m02&&b.textContent,sim:c.__p0SealedRead().steps,x:e.clientX,y:e.clientY,call:JSON.parse(d.m02TideCall??'null')?.calling}))
  },{capture:true,passive:true})
 })
 const state=async tag=>{
  const a=await page.evaluate(()=>{
   const query=s=>document.querySelector(s),c=query('#world'),d=c.dataset,j=k=>JSON.parse(d[k]??'null'),hero=c.c03ReadOnly,w=j('m02UnifiedYard'),p=c.__p0SealedRead(),g=c.__p0Guard53()
   const ctrl=k=>query('#m02-rail-controls [data-m02="'+k+'"]'),result=b=>b&&({label:b.textContent,visible:!!b.getClientRects().length,disabled:b.disabled})
   const ps=hero.p
   return {n:p.steps,p:ps,ground:hero.grounded,busy:hero.busy,role:d.m02DualActive,phase:d.m02RidePhase,
    hud:query('#route')?.textContent,hint:query('#m02-rail-controls > output')?.textContent,dialog:query('dialog')?.open,
    call:result(ctrl('call')),stop:result(ctrl('stop-tide')),board:result(ctrl('board')),stock:j('m02DualTrains'),tide:j('m02TideCall'),points:j('m02TideSwitch'),
    yard:w&&[w.mine,w.passenger,w.receiver?.bufferEnabled,w.receiver?.bufferSolid],fleet:[g.vehicles,g.lifts],fallback:p.fallback||g.fallbacks||null,
    quality:query('#quality')?.selectedIndex,auto:query('#adaptive')?.checked}
  })
  log('state',{tag,...a})
  console.log('STATE',tag,a.n,a.p.map(v=>Number(v.toFixed(3))),a.dialog,a.hud,a.call?.label,a.call?.disabled,a.hint,a.tide?.calling,a.tide?.fault)
  return a
 }
 const pt=async(k,dx=0,dy=0)=>{
  const node=target(k)
  if(await node.count()!==1)throw Error('no unique '+k)
  await node.scrollIntoViewIfNeeded({timeout:40000})
  const pos=await node.evaluate((b,[dx,dy])=>{
   const r=b.getBoundingClientRect(),x=r.x+r.width*(.5+dx),y=r.y+r.height*(.5+dy),hit=document.elementFromPoint(x,y)
   return {x,y,w:r.width,h:r.height,hit:b===hit||b.contains(hit),top:hit?.id||hit?.tagName}
  },[dx,dy])
  log('point',{k,...pos})
  assert(pos.hit&&pos.w&&pos.h,'hit test '+k+' '+JSON.stringify(pos));return {x:pos.x,y:pos.y}
 }
 const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 let active=[],idx=0,line=0
 const command=async ([kind,k,a,b])=>{
  if(kind==='tap'){const {x,y}=await pt(k);await page.touchscreen.tap(x,y)}
  else if(kind==='down'){active.push({...await pt(k,a,b),id:++idx});await send('touchStart',active)}
  else if(kind==='up'){active.pop();await send('touchEnd',active)}
  else if(kind==='cancel'){active=[];await send('touchCancel',[])}
  else if(kind==='key')await page.keyboard.press(k)
  else if(kind==='hold')await page.keyboard.down(k)
  else if(kind==='letgo')await page.keyboard.up(k)
  else if(kind==='frames'){
   const n=await page.evaluate(()=>document.querySelector('#world').__p0SealedRead().steps)
   await page.waitForFunction(end=>document.querySelector('#world').__p0SealedRead().steps>=end,n+k,{timeout:180000})
  }else if(kind==='center'){
   await page.waitForFunction(()=>{const p=document.querySelector('#world').c03ReadOnly.p;return Math.hypot(p[0]+94.56,p[2]+194.12)<.31||p[2]< -194.33},null,{timeout:155000})
  }else if(kind==='stationary'){
   await page.waitForFunction(()=>{const c=document.querySelector('#world'),t=JSON.parse(c.dataset.m02TideCall??'null');return t&&!t.calling&&!!t.fault},null,{timeout:215000})
  }else if(kind==='map'){
   await page.keyboard.press('m');await ui('#wayNavigate').waitFor({timeout:65000})
   log('map',{title:await ui('#title').innerText(),walk:await ui('#wayNavigate').innerText(),summary:await tour.locator('summary').innerText(),options:await tour.locator('button').allInnerTexts()})
  }else if(kind==='pic'){
   assert(/^[a-z0-9-]+$/.test(k));const img=await page.screenshot({path:join(out,k+'.jpg'),type:'jpeg',quality:90,timeout:155000})
   log('screen',{k,sha:sha(img)})
  }else if(kind==='finish')return 'end'
  else if(kind!=='check')throw Error('unknown '+kind)
  return state([kind,k].join(':'))
 }
 const orig=await state('startup')
 assert.equal(orig.quality,2);assert(!orig.auto)
 assert(orig.p.every((v,i)=>Math.abs(v-[-93.87,29.068896,-193.285][i])<.1))
 for(;;){
  const lines=read(join(out,'commands.jsonl'),'utf8').trim().split('\n').filter(Boolean)
  if(line===lines.length){await new Promise(r=>setTimeout(r,480));continue}
  let done=false
  for(const op of JSON.parse(lines[line++])){
   try{if((await command(op))==='end'){done=true;break}}
   catch(e){console.error('STOP',op,String(e).slice(0,300));log('halt',{op,error:e.name});break}
  }
  if(done)break
  console.log('AWAIT',line)
 }
 const keys=(await ctx.storageState()).origins.find(o=>o.origin===origin).localStorage
 const kept=Object.keys(copy).map(k=>keys.some(i=>i.name===k&&i.value===copy[k]))
 log('done',{seen:seen.size,kept,errors:errors.length,entry:page.url()===game.entry})
 assert(kept.every(Boolean)&&!errors.length&&seen.size>=80&&page.url()===game.entry)
 console.log('Complete',kept,seen.size)
}finally{await ctx.close()}


~~~
