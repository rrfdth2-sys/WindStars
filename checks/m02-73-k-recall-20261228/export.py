"""Whitelist numeric observations. Never export a game, directory, save, world or source tree."""
from pathlib import Path
import csv,hashlib,json,sys
assert __debug__
here=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda p:json.loads(p.read_bytes())
def pick(t,keys):return {k:t[k] for k in keys.split()}
def emit(p,q):p.write_text(json.dumps(q,ensure_ascii=False,indent=1)+'\n')
def export(l,work,t,dest,walk,entry):
 dest.mkdir()
 stage=read(work/'stage.json')
 assert sha(here/'recall.patch')==stage['patch']
 assert sha(t/'legacy.json')=='1ff148920a972925753e295e33802a57a1c7ea6b98c3c101e46702dc25231867'
 old=read(t/'legacy.json')
 obs={'scope':'K native SSR with synthetic legacy inputs, game controls and real Rapier, simulated DOM, no Web or device',
    'legacy':{'hash':sha(t/'legacy.json'),'K67':old['K67'],'range':old['unchangedLowRange'],'secondHighCall':old['secondHighCall']},
    'runs':{}}
 def accept(run,stageKey):
  path=l/run
  meta=read(path/'meta.json');kind=meta['kind']
  assert meta['code']==0 and meta['source']==stage[stageKey] and meta['scene']==sha(here/(kind+'.mjs'))
  assert meta['native']==sha(path/'yard.mjs') and meta['node']=='v24.24.0'
  assert meta['flags']=={'VITE_WS_PRIVATE_P0_RAIL_127':'1','VITE_WS_PRIVATE_P0_TIDE_127K':'1'}
  assert meta['nice']==19 and meta['scheduler']=='SCHED_IDLE' and meta['cpuCount']==1
  r=read(path/'complete.local.json');q=r['trip']
  assert r['state']==kind.upper()+'_RECORDED' and r['caseName']==kind and r['source']==stage[stageKey]
  assert r['bootstrap']['restored'] and not r['bootstrap']['publicRoute']
  assert q['solves']==q['solver']['steps']==q['solver']['restored']==q['sealed']['steps']==r['ticks']
  assert not q['solver']['bypass'] and not q['sealed']['fallback'] and q['sealed']['buffers']==[True]*2
  assert q['fleet']==[5,2] and q['keys']==8 and q['health']==100 and not q['contacts'] and q['receiver']==[True]*3
  assert q['body']==803158892473 and q['parent']==337 and q['home']==1.8000000000000007 and q['signal']==2.55
  v=pick(meta,'source scene native node nice scheduler cpuCount seconds code')
  v.update(pick(q,'inputs marks home signal layer fleet keys saves health solves contacts receiver body parent inventory'))
  v.update(sealed=pick(q['sealed'],'total active buffers fallback'),solver=pick(q['solver'],'steps restored bypass masked remaining'),
           log=sha(path/'ticks.local.jsonl'))
  if kind=='entry':v['entry']=q['entry']
  if kind=='walk':
   v.update(pick(q,'walk maxStep distance'))
   assert meta['low']==sha(here/'low.mjs')
  if 'standing' in q:
   assert meta['standing']==sha(here/'standing.mjs')
   v['readback']=q['standing']
  if 'first' in q:v['firstEnabled']=q['first']
  obs['runs'][run]=v
  rows=[json.loads(s) for s in (path/'ticks.local.jsonl').read_bytes().splitlines()]
  for row in rows:assert row['n']==row['solves']==row['restored']
  return rows
 def table(name,keys,rows):
  keys=keys.split()
  with (dest/(name+'.csv')).open('x',newline='') as f:
   w=csv.writer(f,lineterminator='\n')
   w.writerow(keys)
   for q in rows:
    w.writerow([int(q[k]) if type(q.get(k))==bool else q.get(k) for k in keys])
  return sha(dest/(name+'.csv'))
 for kind,fields in [('low','visible mounted busy cap ground board exit authorized occupied callHidden callDisabled seat heads saves'),
     ('high','call stop calling age authorized occupied grant fault')]:
  a=accept(kind+'1','parent');b=accept(kind+'3','source')
  assert a==b and obs['runs'][kind+'1']['log']==obs['runs'][kind+'3']['log']
  obs[kind]=table(kind,'n s v gear arm reason '+fields,a)
  if kind=='low':
   assert [r['n'] for r in a]==list(range(1,414))
   first=a[:294]
   x=a[293];prev=old['samples']['27983']
   shared={'direction':'gear','brake':'arm','s':'s','v':'v','lock':'lock','occupied':'occupied',
           'board':'board','cap':'cap','ground':'ground','station':'station','busy':'busy','mounted':'mounted','phase':'phase'}
   assert all(x[k]==prev[name] for name,k in shared.items())
   obs['legacy']['shared']=list(shared)
  if kind=='high':
   assert [r['n'] for r in a]==list(range(5,99))
   assert all(r['foot'][2]>=.96 and abs(r['foot'][1])<=.05 and r['locked']==r['selected']=='main' for r in a)
   obs['highFoot']={'support':sorted({r['foot'][0] for r in a}),'gapMaxM':max(abs(r['foot'][1]) for r in a)}
 assert walk.name.startswith('walk') and walk.parent==l
 assert first==accept(walk.name,'source')
 obs['walkRun']=walk.name
 assert entry.name.startswith('entry') and entry.parent==l
 ev=accept(entry.name,'source')
 assert [r['n'] for r in ev]==list(range(24,185))
 obs['entryRun']=entry.name
 obs['entry']=table('entry','n s v dist active call calling fault grant',ev)
 prod=read(l/'web2/proof.json')
 assert prod['source']==stage['source'] and prod['entries']==101 and prod['reachable']==prod['chunks']==29
 assert read(l/'web2/observed.json')==read(work/'result.json')['observed']
 assert (l/'types2.log').stat().st_size==0
 js=[p for p in (l/'web2/runner/web/assets').glob('*.js') if '原地换向'.encode() in p.read_bytes()]
 assert len(js)==1
 b=js[0].read_bytes()
 prod['callLabels']={n:b.count(n.encode()) for n in ['原地换向','换向中','召唤潮汐矿车','紧急停车','已换向并制动']}
 assert min(prod['callLabels'].values())>=1
 prod['callChunk']=sha(js[0])
 emit(dest/'native.json',obs);emit(dest/'stage.json',stage)
 emit(dest/'build.json',prod)
 emit(dest/'logic.json',read(l/'logic-run.json'));emit(dest/'regression.json',read(l/'regression-run.json'))
if __name__=='__main__':export(*(Path(s).resolve() for s in sys.argv[1:]))
