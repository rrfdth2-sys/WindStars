"""Render already measured grass draw ranges in a software pbuffer. No game or browser."""
from pathlib import Path
from collections import Counter
import json,sys,os,hashlib,subprocess
assert __debug__
os.umask(0o077)
root,old=map(lambda x:Path(x).resolve(),sys.argv[1:3])
def sha(x):return hashlib.sha256(x).hexdigest()
def read(path,h):
 b=path.read_bytes()
 assert sha(b)==h
 return b.decode()
s=read(old/'pixels.py','bb7d5ea867d96f71bbf23c5ec69deb8815567004d3095dcbf1ebbb012186476f')
ref=json.loads(read(old/'pixels.json','8ad0bb84362cdae0dc9a08b809a9446b546102c76fc7e31a5886f1221cfc7b9a'))
samples=[dict(x,q=2,detail=False) for x in json.loads((root/'exposures.json').read_bytes())]
samples.extend(dict(x,detail=True) for x in json.loads((root/'detail-exposures.json').read_bytes()))
samples.extend([dict(x,touch=True)for x in samples if x['detail']and x['pass']=='main'and x['id']!='down-1'])
def mode(r):
 if r.get('touch'):return 'touch'
 if r['pass']=='mirror':return 'q'+str(r['q'])+'mirror'
 if r['id']=='down-1':return 'portrait'
 return 'landscape'
sizes={'touch':(844,390,0),'landscape':(844,390,4),'portrait':(390,844,4),'q2mirror':(768,480,0),'q3mirror':(1024,640,0)}
assert set(map(mode,samples))==set(sizes)
if len(sys.argv)==3:
 data=[]
 for which in sizes:
  data.extend(json.loads(subprocess.check_output([sys.executable,'-B',__file__,str(root),str(old),which])))
 assert len(data)==len(samples)
 assert sum(x['prior'] for x in data)==12
 (root/'raster.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
 for x in data:
  if x['mode']=='touch'or x.get('beyondMain')or x.get('initiallyDeferred'):print(x['q'],x['key'],x['mode'],x['px'],'beyond main',x.get('beyondMain'),x.get('beyondMainDelta'),'deferred',x.get('initiallyDeferred'),x.get('deferredDelta'),'solo',x.get('solo'))
 sys.exit(0)
which=sys.argv[3]
w,h,aa=sizes[which]
# Reuse previous audited renderer with the matching dimensions. Empty reads are informative.
s=s.split('A,B=[Path(k).resolve()')[0].replace(' assert cover>0',' assert 0<=cover<=w*h')
s=s.replace('w,h=844,390',f'w,h={w},{h}')
s=s.replace("loc('gust'),0,0,0,0","loc('gust'),*row.get('gust',(0,0,0,0))")
s=s.replace('multi=target(4)','multi=target('+str(aa)+')').replace('get(0x0D56))==(4,24)','get(0x0D56))==('+str(aa)+',24)')
env={}
exec(compile(s,'pinned-pbuffer','exec'),env)
assert env['info']==ref['renderer']
def minus(allrows,subset):
 a=[tuple(x)for x in allrows];b=Counter(tuple(x)for x in subset)
 assert not (b-Counter(a))
 for x in b:
  for _ in range(b[x]):a.remove(x)
 return a
def diff(x,y):
 if x==y:return 0
 assert len(x)==len(y)
 return sum(a!=b for a,b in zip(memoryview(x).cast('I'),memoryview(y).cast('I')))
import struct,math
from functools import lru_cache
@lru_cache(None)
def cell(key):
 # Diagnostic join only. Bounds used for prediction were fixed before generation.
 b=(root/'pixels'/(key+'.bin')).read_bytes()
 n=len(b)//28
 v=struct.unpack('<%df'%(3*n),b[:12*n])
 def keyFor(k):
  lo,hi=min(v[k::3]),max(v[k::3])
  i=math.floor((lo+hi)/20)
  assert [j for j in range(i-1,i+2)if lo>=j*10-.411 and hi<=j*10+10.411]==[i]
  return i
 return str(keyFor(0))+','+str(keyFor(2))
def idx(r):
 return r['q'],*r['id'].split('-')
def records(name):
 return {(s['q'],s['k'],str(s['i'])):s for s in json.loads((root/(name+'.json')).read_bytes())}
recordsA=records('samples');recordsB=records('detail')
out=[]
for r in samples:
 if mode(r)!=which:continue
 def snap(rows,**args):return env['draw'](root,dict(r,rows=rows,**args))
 a=r['rows'];drop=r['skip'];extra=r['onlyMirror']
 n,px,data=snap(a)
 delta=diff(data,snap(minus(a,drop))[2]) if drop else 0
 prior=False
 if not r['detail'] and r['id'].startswith('route-') and r['pass']=='main':
  x=next(t for t in ref['rows'] if t['i']==int(r['id'].split('-')[1]))
  assert (x['left'],x['drawn'],x['covered'])==(sha(data),n,px);prior=True
 x=dict(q=r['q'],key=r['id'],mode=which,detail=r['detail'],n=len(a),tri=n,px=px,hash=sha(data),prior=prior,
        drop=len(drop),delta=delta,onlyN=len(extra),onlyPx=snap(extra)[1] if extra else 0,
        onlyDelta=diff(data,snap(minus(a,extra))[2]) if extra else 0)
 row=(recordsB if r['detail'] else recordsA)[idx(r)]
 win={d['k']:d for d in row['w']}
 fld='drawMain'if r['pass']=='main'else 'drawReflect'
 assert len(a)==sum(d[fld]for d in row['w'])
 assert len({cell(k)for k,n in a})==len(a)
 assert all(win[cell(k)][fld]for k,n in a)
 if r['pass']=='mirror':
  risk=[b for b in a if not win[cell(b[0])]['cm']]
  x.update(beyondMain=len(risk),beyondMainPx=snap(risk)[1]if risk else 0,
           beyondMainDelta=diff(data,snap(minus(a,risk))[2])if risk else 0)
 if r['q']==2 and r['id'] in ('up-0','reverse-1','look-1','look-3','look-5','shaft-4','shaft-8','mouth-9','mouth-20'):
  first='landing' if r['id']=='up-0'else r['id'].split('-')[0]
  cold=recordsA[2,first,'0']['w']
  empty={d['k']for d in cold if not d['keep']}
  risk=[b for b in a if cell(b[0])in empty]
  x.update(initiallyDeferred=len(risk),deferredPx=snap(risk)[1]if risk else 0,
           deferredDelta=diff(data,snap(minus(a,risk))[2])if risk else 0)
 if r['detail']:
  assert {cell(k)for k,n in r['all']}=={k for k,d in win.items()if d['count']}
  assert {cell(k)for k,n in r['bounds']}=={k for k,d in win.items()if d['count']and d['keep']}
  off=minus(r['all'],a)
  ext=minus(r['all'],r['bounds'])
  test=dict(gust=[r['eye'][0],r['eye'][2],19,1],time=3.375)
  x.update(allN=len(r['all']),offN=len(off),offPx=snap(off)[1],outsideN=len(ext),
           outsidePx=snap(ext)[1],windOutsidePx=snap(ext,**test)[1],
           offDelta=diff(data,snap(r['all'])[2]),windOffPx=snap(off,**test)[1])
  if r['id']=='landing-0'and r['q']==2:
   x.update(solo=[snap([item])[1]for item in a],omit=[diff(data,snap(minus(a,[item]))[2]) for item in a])
 out.append(x)
print(json.dumps(out))
