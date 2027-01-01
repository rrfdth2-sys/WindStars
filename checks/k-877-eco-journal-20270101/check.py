"""Validate the archived evidence set and rollback trace without restoring or accessing any player data."""
from pathlib import Path
import ast,hashlib,json,sys,subprocess
if not __debug__:raise SystemExit('enable assertions')
base=Path(__file__).resolve().parent
def read(k):return (base/k).read_bytes()
def sha(data):return hashlib.sha256(data).hexdigest()
def obj(k):return json.loads(read(k))
def log(k):return list(map(json.loads,read(k+'.jsonl').splitlines()))
def single(rs,t):
 v,=[x for x in rs if x['event']==t]
 return v
def checksum():
 lines=read('SHA256SUMS').decode().splitlines()
 d={}
 for line in lines:
  digest,k=line.split('  ',1)
  assert Path(k).name==k and k not in d and k!='SHA256SUMS'
  assert not (base/k).is_symlink()and sha(read(k))==digest,k
  d[k]=digest
 assert sorted(d)==sorted(f.name for f in base.iterdir() if f.is_file()and f.name!='SHA256SUMS')
 return len(d)
for k in ['web','cpu']:
 assert subprocess.check_output([sys.executable,'-B',base/(k+'-check.py')])==read(k+'-checked.json')
d=obj('wiring.json');src=obj('source.json');build=obj('build.json')
assert d['oldSource']==src['oldSource'] and d['newSource']==src['source']==build['source']
assert d['newMain']==build['indexSHA'] and d['launcherEntries']==121 and d['retainedAssets']==70
assert d['identicalStyle']==build['cssSHA'] and d['sameStepAndObservationExceptCompletion']
assert {v['id']for v in obj('protocol.json')['unitOnly']}=={v['visit']for v in d['menus'].values()}
assert sha(read('native.mjs'))=='eb3b66f0a05fa16ad754e649f5240972d22a5405bd8ac3ec66c99e8b8fe01ffc'
text=read('native.mjs').decode().split('async function play(){')[0]
text=text.replace("['A1','A2','B1','B2','B3']","['C1','C2']").replace("mode.startsWith('A')","mode==='C1'")
extra,=[n for n in ast.parse(read('rollback-check.py')).body if isinstance(n,ast.AugAssign)and getattr(n.target,'id','')=='host']
code=sha((text+ast.literal_eval(extra.value)).encode())
prior=log('B3')[-1]['storage']
card=[]
for run,ref,label,button in [('C1','A2','星落山峰 · 风栖坡','沿金环看偃松'),('C2','B3','已收录 · 风写在松梢','重访风栖坡')]:
 rs=log(run);start=single(rs,'startup');end=single(rs,'exit')
 assert start['mode']==end['mode']==run and start['pin']==dict(log(ref)[0]['pin'],driver=code)
 assert start['entryObserved']==log(ref)[0]['entryObserved']
 assert start['storage']==prior
 assert prior['visits']==['windstars.base.trail.summit','windstars.base.journal.windward']
 assert prior['sha']!=end['storage']['sha']
 for k in ['visits','stars','items','quests','unlocked','navigation','keys','mirror','region','layer','quality']:
  assert prior[k]==end['storage'][k],k
 assert [m['control']for m in rs if m['event']=='button']==['map','view L0','close','map','wayNavigate','close']
 panel=single(rs,'panel')
 assert panel['heading']==label and button in panel['buttons'][0]
 t=single(rs,'card')['text'];card.append(t)
 assert '循星之旅　1 / 7' in t and '流灯茶棚' in t
 frames=[m for m in rs if m['event']=='sample']
 assert [m['n']for m in frames]==[6,12,18]
 assert all(m['locked']and m['buffers']==[True,True]and not m['busy']and m['ground']and m['steps']==m['restored']==m['n']and not m['bypass']and not m['fallback']for m in frames)
 prior=end['storage']
assert card[0]==card[1]
print('OK',checksum(),'SHA-256 entries. Windward CPU + Web, rollback/return C1/C2, 1/7 separate, v2 and scope verified.')
