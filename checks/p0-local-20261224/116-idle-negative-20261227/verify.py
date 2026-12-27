"""Verify the sanitized archive using only Python 3's standard library."""
from pathlib import Path
import math, json, statistics, hashlib
if not __debug__: raise SystemExit('Run without -O')
D=Path(__file__).resolve().parent
def get(n):return json.loads((D/n).read_bytes())
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def stat(q):
 assert len(q)>0 and all(len(r)==5 and all(type(x)==int and x>=0 for x in r)for r in q)
 cpu,step,desk,obstacle=[list(z)for z in list(zip(*q))[1:]]
 def ms(v):return round(v/1000,4)
 return dict(steps=len(q),seconds=len(q)/60,calls=sum(t[0]for t in q),cpuTotalMs=ms(sum(cpu)),cpuMeanMs=ms(statistics.mean(cpu)),stepMeanMs=ms(statistics.mean(step)),stepP95Ms=ms(sorted(step)[math.ceil(.95*len(q))-1]),deskMeanMs=ms(statistics.mean(desk)),obstacleMeanMs=ms(statistics.mean(obstacle)))
def measure(pairs):
 assert [p['order']for p in pairs]==['AB','BA','AB']
 out={}
 for key,start in [('input',0),('repeat',216)]:
  t=[[p[k][start:start+216]for k in 'AB']for p in pairs]
  v=[[stat(q)for q in pair]for pair in t]
  totals=[stat([s for pair in t for s in pair[j]])for j in (0,1)]
  out[key]=dict(pairs=v,pooled=totals,changePct={k:round(100*(totals[1][k]/totals[0][k]-1),3)for k in ('calls','cpuMeanMs','stepP95Ms','deskMeanMs','obstacleMeanMs')})
 return out
def verify():
 manifest=(D/'SHA256SUMS').read_text().splitlines()
 listing=set()
 for line in manifest:
  h,name=line.split('  ',1)
  assert Path(name).name==name and name not in listing and hashfile(D/name)==h,name
  listing.add(name)
 assert listing=={p.name for p in D.iterdir() if p.is_file() and p.name!='SHA256SUMS'}
 b,o,r=[get(q+'.json')for q in ['on','off','rollback']]
 survey=get('survey.json')
 assert r['identicalWeb'] and r['source']==survey['source']==b['base']==o['base'] and r['web']==survey['web']
 assert b['patch']==o['patch']==r['patch']==hashfile(D/'candidate.patch') and len(b['changed'])==9 and r['changed']=={}
 assert all(z['tsc'] and z['webCount']==101 and z['storage']==30 and z['rejected']==6 and z['reverse']for z in (b,o,r))
 for n in (1,2):
  rb=get(f'round{n}.json')
  assert rb['headEqual'] and rb['ahead']==n and rb['behind']==0 and rb['base']==survey['commit']
  assert len(rb['files'])==rb['paths']
  for path,oid in rb['files'].items():
   if path=='DEVELOPMENT_PROGRESS.md':continue
   blob=(D/Path(path).name).read_bytes()
   assert hashlib.sha1(b'blob '+str(len(blob)).encode()+b'\0'+blob).hexdigest()==oid,path
 safety=get('safety.json')
 assert safety['decision']=='REJECT_AND_RETAIN_R8_96'
 cases=safety['pairedCases']
 for name,c in cases.items():
  assert c['steps']==sum(z[2]for z in c['summary'])
  assert (c['stateSHA256'][0]==c['stateSHA256'][1])==(name!='earlier')
  assert c['differences']==([[n,['h']]for n in (113,114,115)] if name=='earlier' else [])
 assert cases['earlier']['witness'][4:7]==[[i,41,281,0,True,False]for i in (113,114,115)]
 assert cases['near']['calls']==[236880,236880] and cases['flight']['boundary']['inside']==518
 assert cases['OFF']['calls']==[164160]*2
 c=get('closure.json')
 assert c['offDifferences']==[] and c['onDifferences']==[[i,['h']]for i in (113,114,115)]
 assert c['off']['stateSHA256']==c['rollback']['stateSHA256']!=c['on']['stateSHA256']
 assert c['off']['synced']==c['rollback']['synced']==[[i,281,True]for i in range(113,117)]
 assert c['on']['synced'][:3]==[[i,0,False]for i in range(113,116)]
 f=c['off']['freeFall']
 assert f==c['on']['freeFall']==c['rollback']['freeFall'] and f['firstHit']==178 and f['calls']==21290 and f['steps']==72
 web=get('web.json')
 assert web['changedPixels']==[0]*4 and not web['errors'] and web['mismatches']==0
 for i,k in enumerate(['control','candidate']):
  z=web[k]
  assert z['bundle']['raw']==[r['web'],b['web']][i] and z['calls']==[36480,0][i]
  assert len(z['stepMs'])==120 and sorted(z['stepMs'])[113]==z['wallP95Ms']
 timings=get('timings.json')
 pairs=[get('pair'+str(i)+'.json')for i in (1,2,3)]
 for p in pairs:
  assert len(p['A'])==len(p['B'])==432 and p['meta']['differences']==[]
  assert all(t[0]==304 for t in p['A']) and [(i,z[0])for i,z in enumerate(p['B'],109) if z[0]]==[(279,304)]
  assert p['meta']['stateSHA256'][0]==p['meta']['stateSHA256'][1] and p['contacts']==[139,216]
 assert len({p['meta']['stateSHA256'][0] for p in pairs})==1
 assert timings['metrics']==measure(pairs)
 print('Archive verified. The prototype missed an obstacle. Keep R8-96.')
 print('Input window',timings['metrics']['input']['pooled'])
if __name__=='__main__':verify()
