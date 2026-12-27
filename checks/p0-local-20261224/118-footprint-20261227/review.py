"""Reconcile the archived report with its numeric observations without WebGL."""
from decimal import Decimal, ROUND_HALF_UP
from verify import load, verify, H, digest
import re
assert __debug__
from account import check
check(load('account'))
u=load('survey')
v=load('guards')
g=load('horizon')
d=load('evidence')
r=load('result')
assert r==verify(d) and not r['pixelsExact'] and r['status']=='HOLD'
assert digest(u['hash']) and u['offline'] and not u['adaptive'] and not u['errors'] and not u['gl']
assert u['quality']==2 and u['resolution']==[480,300] and u['mirror']==[768,480]
assert u['sampler']==[1001,1001,1006,1006,False,1,0]
assert u['browser']==d['browser'] and u['gpu']==d['init']['gpu']
m=u['mesh']
assert m['mirrors']==m['consumers']==1 and m['baseTriangles']==10 and m['channelTriangles']==3040
assert m['indexCount']==9150 and m['vertices']==1889 and m['base']==dict(lo=[-260,0,-260],hi=[260,0,260])
assert all(digest(m[k]) for k in ['indices','positions','vertex','fragment'])
assert v['weatherTime']==8 and v['contextLost'] and v['exceptionRestoredDirect']
assert len(set(v['guards']))==36
assert g['interpolated']==2048 and g['perTurn']==256 and len(g['direct'])==len(u['frames'])==len(v['rows'])==9
assert sum(g['counts'].values())==2057 and g['minLinearRows']>=3 and g['minChannelGap']>.49 and g['rejected']==0
for x,y,z in zip(u['frames'],v['rows'],g['direct']):
 assert x['view']==y[0]==z['label'] and z['row']==y[2] and z['row']<=z['first']
 assert y[1]==('empty' if z['row']==480 else 'partial' if z['row'] else 'full')
 assert x['guard'] and x['legacy']==8 and x['steps']==x['solve']==6
 if y[1]=='empty':assert x['passSamples']==0 and x['baseGap']>.49
 if x['view'] in ['grass','water','back','east']:assert x['passSamples']==1
 if y[1]=='partial':assert z['first']-z['row']>=3
assert [sum(a[k] for a in (q['inside'] for q in r['trips'])) for k in range(3)]==[13,12,13]
assert [sum(a[k] for a in (q['outside'] for q in r['trips'])) for k in range(3)]==[368640,0,368640]
assert r['checkedReflectionPerSide']==1107456
assert all(x[1]=='reflection' and x[4]==1 for x in r['failures'])
assert all(z['alpha']==0 for t in d['trips'] for k,z in t['compares']['reflection']['full'].items() if k!='texels')
doc=(H/'README.zh-CN.md').read_text()
for p in re.findall(r'\]\(([^)]+)\)',doc):
 if not p.startswith('https://'):assert (H/p).is_file() or p=='SHA256SUMS'
tables=[[c.strip() for c in s.strip('|').split('|')] for s in doc.splitlines() if s.startswith('| ') and '→B' not in s and 'P50' not in s and not s.startswith('| 镜头')]
assert len(tables)==14
for i,t in enumerate(r['trips']):
 assert t['row']==next(z['row'] for z in g['direct'] if z['label']==t['view'])
 assert not any(t['main']+t['grade']+t['shadow'])
 assert tables[i][2:]==[f"{t[k][0]:,}→{t[k][1]:,}" for k in ['mirror','mirrorTri','total','tri']]
 assert tables[5+i][1:]==[f"{(480-t['row'])*768:,}",*[' / '.join(f'{x:,}' for x in t[k]) for k in ['inside','outside']],'0']
def fmt(x):return str(Decimal(str(x)).quantize(Decimal('0.1'),rounding=ROUND_HALF_UP))
for i,(label,s) in enumerate(r['shortNaturalRAF'].items()):
 assert all(v['n']==(12 if label=='all' else 4) for v in s.values())
 for j,k in enumerate(['mirrorWall','render','renderCPU','frame']):
  pair=' → '.join(' / '.join(fmt(s[side][k][p]) for p in ['p50','p95']) for side in 'AB')
  assert pair==tables[10+i][j+1],(label,k,pair,tables[10+i][j+1])
assert len(set(load('negative')['cases']))==load('negative')['rejected']==50
print('HOLD. 9 source views, 2057 geometry checks, 5 triplets, 24 timed frames, 14 table rows, 50 negative checks.')
