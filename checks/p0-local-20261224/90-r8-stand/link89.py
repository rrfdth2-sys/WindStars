"""Reconstruct the 90 public projection from 89's public 85 rows and the observed cumulative tree delta."""
from audit import D,read,save,sha,encode,hashof
from pathlib import Path
import json,math,base64,zlib,runpy,sys
prior=Path(sys.argv[1]) if len(sys.argv)>1 else D.parent/'89-r8-exit'
assert sha((prior/'audit.py').read_bytes())=='77c3add31489ff204c6906a049b961c0e2a861fe153b4b1c060ed05a22088fd6'
assert sha((prior/'pair.json').read_bytes())=='0b73eeea0b065f97a6b3f6d3416775bc6c3bebed6d4d92931e454c6357119876'
lib=runpy.run_path(str(prior/'audit.py'))
previous=read(prior/'pair.json')
h=json.loads(zlib.decompress(base64.b64decode((D/'handoff.json.zlib.b64').read_bytes())))
n=h['states'];assert n==3883 and previous['fixture']==h['fixture']
assert previous['inputs'][:len(h['inputs'])-1]==h['inputs'][:-1] and previous['moves'][:10]==h['moves']
assert h['inputs'][-1]==['',84] and previous['inputs'][len(h['inputs'])-1]==['',240]
expected=lib['unpack'](previous)[:n]
cols=lib['core']+lib['only']+['mmFwd','mmSide','dUm','speedUm','walkUm']+lib['pair']
def projection(raw):
 rows=[];prev=None
 for r in raw:
  x={k:lib['put'](k+'85' if k in lib['pair'] else k,r.get(k)) for k in lib['core']+lib['only']+lib['pair']}
  x['mmFwd'],x['mmSide']=[round(v*1000) for v in r['feet']]
  x['dUm']=round(r.get('dist',0)*1e6);x['speedUm']=round(r.get('v',0)*1e6)
  x['walkUm']=round(math.dist(r['p'],prev)*1e6) if prev and r['cap'] and r.get('seat','walk')=='walk' else 0
  prev=r['p'];rows.append(x)
 return rows
ref=[{k:r[k+'85' if k in lib['pair'] else k] for k in cols} for r in expected]
observed=[dict(r,trees=r['trees']-min(25,max(0,r['i']-3591))) for r in ref]
for r in h['rows']:
 x=observed[r['i']-1]
 for k in set(r)&set(cols):
  assert x[k]==r[k],(r['i'],k)
 assert x['trees']==r['tree90'] and ref[r['i']-1]['trees']==r['tree85']
info=dict(origin=previous['csvSHA256'],steps=n,columns=cols,projection85=hashof(ref),projection90=hashof(observed))
file=D/'link89.json'
if len(sys.argv)==4:
 work,old=map(Path,sys.argv[2:])
 full=read(old)
 assert sha(b''.join(encode([r.get(k) for k in previous['columnsCompared']])+b'\n' for r in full['rows']))==previous['stateSHA256']
 raw={'89-N2-85':sha(old.read_bytes())}
 for key,rows in [('A',ref),('B',observed),('clock85',ref),('clock90',observed)]:
  p=work/key/'trace/raw.json';raw[key]=sha(p.read_bytes())
  assert projection(read(p)['rows'])==rows,key
 save('link89.json',dict(info,privateSHA256=raw))
else:assert len(sys.argv)<3
a=read(file)
assert set(a.pop('privateSHA256'))=={'A','B','clock85','clock90','89-N2-85'} and a==info
print('Matched archived 85 and reconstructed 90,',len(cols),'public columns x',n,'steps')
