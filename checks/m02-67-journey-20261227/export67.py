"""Extract one contiguous prefix from a single running or completed journey.
The reduced rows exclude machine timings, private paths, source, saves and asset bytes.
"""
import gzip,json,sys,os,re,hashlib,math
from pathlib import Path
assert __debug__
os.umask(0o077)
def enc(x):return (json.dumps(x,separators=(',',':'),ensure_ascii=False,allow_nan=False)+'\n').encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def select(d,k):return {j:d[j]for j in k.split()if j in d}
def safe(b):
 assert not re.search(rb'(/workspace/|/home/|file://|https?://|ghp_|github_pat_|windstars[.]u01-g-|node_modules/|-----BEGIN|appassets[.])',b)
 return b
def export(src,out,take=None):
 out.mkdir(mode=0o700)
 def put(name,b):
  with (out/name).open('xb') as f:f.write(b)
 def dump(name,x):put(name,safe(enc(x)))
 pins=read(src/'pins.json')
 for k,v in pins['observer'].items():assert sha((src/k).read_bytes())==v
 assert sha((src/'down65.mjs').read_bytes())==pins['down']
 assert pins['parent66']=='3c324550f2d7eea0e8542de2c7dc81fb419226a5'
 done=(src/'complete.local.json').exists()
 m=read(src/('complete.local.json' if done else 'partial.local.json'));sid=m['session67']
 assert m['source']==pins['source'] and m['inputs']['manifest']==pins['web']
 assert m['legacyInput']=='b96e09bda0133dff8d6a31a69b5896314f043f7210b5f7ce395eedb4ce7f03fe'
 assert m['test']==sha((src/'yard.mjs').read_bytes()+(src/'host.ts').read_bytes())
 assert m['bootstrap']['restored'] and m['bootstrap']['position']==[-49.52165039950799,24.89173937307639,-198.99676326404847]
 assert len([a for a in m['events']if a['s']=='world-restored'])==1
 pause=next((p for p in sid['pauses'] if 'resume'not in p),None)
 if take is not None:assert 1<=take<=m['ticks'] and take%60==0
 N=take or m['ticks']
 if not done and pause is None and take is None:N=N//360*360
 assert N>0
 raw=hashlib.sha256();post=hashlib.sha256();compressed=hashlib.sha256();ledger=[];extra={};chunks=[]
 if (src/'post.local.jsonl').exists():
  for line in (src/'post.local.jsonl').open('rb'):
   if not line.endswith(b'\n'):break
   x=json.loads(line)
   if x['n']>N:break
   assert x['n']not in extra;extra[x['n']]=x;post.update(line)
 def pack(first,rows):
  flat=safe(b''.join(rows))
  data=gzip.compress(flat,mtime=0,compresslevel=7)
  if len(data)>41000:
   assert len(rows)>1
   pos=len(rows)//2;pack(first,rows[:pos]);pack(first+pos,rows[pos:]);return
  name=f'steps-{first:05}.jsonl.gz';put(name,data)
  chunks.append([name,len(rows),len(data),sha(data),sha(flat)])
 count=0;rows=[];begin=1;breakpoints={u['n']for u in sid['pauses']}
 for part,f in enumerate(sorted(src.glob('steps-*.local.jsonl')),1):
  if count>=N:break
  assert f.name==f'steps-{part:03}.local.jsonl',f.name
  data=f.read_bytes();lines=data.splitlines(keepends=True)
  assert data.endswith(b'\n')and 1<=len(lines)<=60
  lines=lines[:N-count];prefix=b''.join(lines)
  raw.update(prefix);ledger.append([part,len(lines),len(prefix),sha(prefix)])
  for line in lines:
   x=json.loads(line);count+=1;a=x.pop('tide');b=x.pop('extra')
   assert count==x['n']==x['solves']==x['steps']==a['solves']==a['n']
   assert a['p']==x['p']and a['keys']==x['legacyCount']==8 and a['capsule']==x['enabled'] and a['busy']==x['busy']
   assert a['ground']==x['ground']and a['air']==x['air']and a['active']==x['active']
   x.pop('time')
   for k in 'solves n p keys capsule busy ground air active'.split():a.pop(k)
   x['t']=a;x['x']=b;x['post']=extra.get(count)
   value=enc(x);compressed.update(value);rows.append(value)
   if count%360==0 or count in breakpoints:pack(begin,rows);rows=[];begin=count+1
 if rows:pack(begin,rows)
 assert count and (count==N or done and m.get('error'))
 typ='prefix'
 if done and not m.get('error') and count==m['ticks']:
  assert m['end']['steps']==count==m['reads']['checked']and raw.hexdigest()==m['reads']['rawHash']
  assert len(ledger)==m['reads']['parts']
  typ='finished'
 elif done and m.get('error'):typ='error'
 elif pause is not None and count==pause['n']:
  assert raw.hexdigest()==pause['rawSHA'] and count==m['ticks']==pause['state']['solves']
  assert pause['state']['part']==len(ledger)
  typ='suspended'
 meta=select(m,'source test inputs main started legacyInput bootstrap probe route station settlement')
 meta['station']['st']=select(m['station']['st'],'id site stop home signal reverseSignal center deck lowPort highPort rise noPublicRouting oldTideWestInService closedPort seams')
 meta.update(dict(session=select(sid,'id started crossbar tideFrom'),stepSeconds=1/60,captured=count,kind=typ,
     rawSha256=raw.hexdigest(),rawPostSha256=post.hexdigest(),projectionsSha256=compressed.hexdigest(),
     postSteps=len(extra),chunks=chunks,condition=m['state'] if typ=='finished'else 'HOLD'))
 if typ=='error':meta.update(error=m['error'].splitlines()[0][:180],reported=m['ticks'])
 if typ=='finished':
  meta['end']=m['end'];last=sid['end'];q=m['reads']
  assert last['live'] and last['n']==last['solves']==count and last['legacy']==8
  assert last['part']==len(ledger) and last['active']==106 and q['low']==q['high']==106 and q['fullTicks']==0 and not q['guardReasons']
  assert last['tide']['call']['body']==sid['tideFrom']['body'] and last['coach']['id']=='m02.ridge-tide.exchange.car.passenger'
  assert last['coach']['legs']==3 and not last['coach']['donor']and last['coach']['shaft']is None
  meta['terminal']=dict(finished=sid['finished'],checked=q['checked'],originalParts=len(ledger),activeRange=[q['low'],q['high']],fullTicks=q['fullTicks'],compatibilitySlots=len(m['candidateKeys']),
    final=select(last,'n stage time live input pending capsule legacy solves active p part segment'),
    coach=select(last['coach'],'legs id v s body door donor shaft'),tide=select(last['tide'],'train busy mounted station canBoard ground capsule'),body=last['tide']['call']['body'])

 if 'trips'in m and count>=4344:meta['trips']=m['trips']
 if 'goals'in m and count>=4344:meta['goals']=m['goals']
 if 'fixtures'in m and extra:meta['fixtures']=m['fixtures']
 if 'downSHA'in m and extra:meta['downSHA']=m['downSHA']
 meta['controls']=[u for u in sid['actions'] if u['n']<count]
 meta['downControls']=[u for u in m.get('operations',[])if u['n']<count]
 meta['clicks']=[u for u in m['reads']['clicks'] if u[0]<count]
 meta['pauses']=[]
 for u in sid['pauses']:
  if u['n']>count:continue
  z=select(u,'n at snapshotSHA rawSHA resume resumedSHA');state=u['state']
  z['state']=select(state,'n stage step time live input pending capsule legacy solves active p part segment')
  z['state']['coach']=select(state['coach'],'tick phase legs id v s body door same seat receiver donor shaft mine')
  z['state']['tide']=select(state['tide'],'train call l z calling busy mounted phase role station capsule saves')
  meta['pauses'].append(z)
 dump('pins.json',pins);dump('run.json',meta)
 put('ledger.json.gz',gzip.compress(safe(enc(ledger)),mtime=0))
 moments=[u for u in m['events'] if u['tick']<=count]
 stops=[select(u,'n k p ground air capsule calling busy mounted role train cart phase canBoard station ui button window layer saves feet exit')for u in m['tape']if u['n']<=count]
 descent=[select(u,'n label train p body phase station target stop status layer seated busy enabled ground keys held reverse block hit exit fullFoot')for u in m.get('marks',[])if u['n']<=count]
 dump('events.json',dict(coach=moments,tape=stops,descent=descent))
 print(typ,meta['session']['id'],count,raw.hexdigest(),len(chunks),sum(k[2]for k in chunks),flush=True)
if __name__=='__main__':export(Path(sys.argv[1]),Path(sys.argv[2]),int(sys.argv[3])if len(sys.argv)>3 else None)
