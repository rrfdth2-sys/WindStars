"""Recompute evidence from the sanitized native frame and index series (no external input)."""
from pathlib import Path
import json,math,statistics,hashlib
assert __debug__
HERE=Path(__file__).resolve().parent
def load(s):return json.loads((HERE/(s+'.json')).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
BASE='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
CANDIDATE='01dcbfcb86af6e071fe342455fe9afc7a10313e639f6965b3fc7d918576e03e4'
DRIVERS=['89168a11e9ebc45beb285118b28b70dd5205a58609b6aefea120d660fa0f2d98','e06fd4d9d0a8bf2f1cf8b66f1679906c48b47fb7c253b494d93fe03eede12e5b']
INPUT='de0c8ac920b69a9a80d4f3214b028ae62473eb29572ab301f00c18ed545ff080'
STATE='a187c6ab768180c5bff00026e548c7ea77613d7049611e4ccc0f09fa30751b37'
def p95(q):return sorted(q)[math.ceil(len(q)*.95)-1]
def us(x):return round(x/1000,5)
def window(rows):
 n=len(rows);s=n/60
 clocks=[k for r in rows for k in r[-1]]
 z=dict(ticks=n,trees=len(clocks),treesPerSec=round(len(clocks)/s,3),queries=sum(r[4] for r in rows),stepCPUperSec=us(sum(r[1] for r in rows)/s),stepWallP95=us(p95([r[0] for r in rows])),solveWallP95=us(p95([r[2] for r in rows])),stepCpuP95=us(p95([r[1] for r in rows])),stepWallMedian=us(statistics.median(r[0] for r in rows)))
 if clocks:z.update(indexCPUperSec=us(sum(c[1] for c in clocks)/s),indexCPUmean=us(statistics.mean(c[1] for c in clocks)),indexWallP95=us(p95([c[0] for c in clocks])),indexWallMedian=us(statistics.median(c[0] for c in clocks)))
 return z
def validate(rec):
 on=rec['lane'][0]=='B'
 assert rec['on']==on and rec['quality']==2 and rec['bodyStable']
 assert rec['source']==(CANDIDATE if on else BASE) and rec['driver']==DRIVERS[on]
 assert rec['inputs']==INPUT and rec['states']==STATE and rec['actions']==[[48,'call',False],[48,'call',False],[48,'call',True]]
 assert rec['blocking']==[312,1.15,313,0,'m02.visible.obstruction',3.157312357695331]
 assert rec['guards']==[774,775,776,777]
 stock=rec['stock']
 assert stock['bodies']==1414 and stock['world']==(18784 if on else 21802)
 assert stock['mesh']==(3986 if on else 7004) and stock['tri']==(355421 if on else 384909)
 assert stock['enabled']==(11101 if on else 14119) and stock['enabledStatic']==(9672 if on else 12690)
 assert stock['fixed']==(17355 if on else 20373)
 frames=rec['frames'];assert len(frames)==337
 for r in frames:
  assert len(r)==11 and all(type(x)is int and x>=0 for x in r[:10]) and 0<=r[2]<=r[0]
  assert len(r[-1])==r[3]==r[5]+r[7] and r[9]==1
  for k in r[-1]:assert len(k)==2 and all(type(x)is int and x>=0 for x in k)
 assert [sum(r[i] for r in frames) for i in range(3,10)]==[775,414930,48,240,727,289,337]
 for start,end in [(56,199),(252,312)]:assert all(x[3]==3 for x in frames[start-1:end])
 assert all(x[3]==0 for x in frames[313:])
 return frames
def group(f):
 return dict(all=window(f),signal=window(f[55:199]),points=window(f[200:250]),lower=window(f[251:312]),moving=window(f[55:199]+f[251:312]),stopped=window(f[313:]))
def reduction(a,b):
 return {k:round(100*(1-b[k]/a[k]),3)for k in ['stepCPUperSec','stepWallP95','stepCpuP95','solveWallP95','indexCPUmean','indexWallP95']if k in a}
def run(lanes):
 order=['A3','B3','B4','A4'];assert [r['lane']for r in lanes]==order
 fs=[validate(t)for t in lanes];assert all([r[3:10]for r in f]==[r[3:10]for r in fs[0]]for f in fs)
 out={r['lane']:dict(load=r['load'],**group(f)) for r,f in zip(lanes,fs,strict=True)}
 pooled={p:{key:window(rows)for key,rows in dict(all=x+y,moving=x[55:199]+x[251:312]+y[55:199]+y[251:312],stopped=x[313:]+y[313:]).items()}for p,x,y in [('A',fs[0],fs[3]),('B',fs[1],fs[2])]}
 diffs={tag:{k:reduction(a[k],b[k]) for k in ['all','moving','stopped']}for tag,a,b in [('AB',out['A3'],out['B3']),('BA',out['A4'],out['B4']),('pooled',pooled['A'],pooled['B'])]}
 return dict(order=order,units='ms, CPU per simulated second, P95 nearest rank, savings in percent',inputs=INPUT,states=STATE,base=BASE,proposal=CANDIDATE,baseline=lanes[0]['stock'],candidate=lanes[1]['stock'],serial=out,pooled=pooled,savingPct=diffs)
def rig():
 t=load('census');g=load('geometry');d=load('deck');b=load('production');s=load('separation')
 u,v=g['source'],g['proposal'];f=g['interfaces']
 assert t['source']==BASE and t['sourceCount']==6439 and t['eligible']==3337 and t['chains']==118
 assert u['actual']-v['actual']==3018 and u['tri']-v['tri']==29488 and v['proxy']==319
 assert g['disabledRestores'] and u['visual']==v['visual'] and u['steel']==v['steel']
 assert u['heads']==v['heads']==1546 and u['caps']==v['caps']==22 and u['seams']==v['seams']==29 and not v['grant']
 assert g['steel']['wheel']==14816 and not g['steel']['bad'] and not g['steel']['unexpected']
 assert f['direct']==13348 and not f['miss'] and f['closed']==319 and f['edgeSamples']==1980 and not f['edgeEmpty']
 assert f['footCasts']==660 and not f['footMissing'] and f['maxExtension']<.0031
 assert g['support']['samples']==24100 and not g['support']['holes'] and g['maxComparableFloorDeltaM']<.01
 assert len(d['sections'])==19 and d['deckPrisms']==700 and math.isclose(d['metres'],339.10951302258695)
 assert sum(q['ground'] for q in g['walk'])==sum(q['steps'] for q in g['walk'])==521 and all(not q['wall'] and not q['air'] for q in g['walk'])
 assert g['cart']['ticks']==801 and g['cart']['forwardM']>6 and g['cart']['backM']>6 and not g['cart']['stopMps']
 assert s['ticks']==20897 and s['counts']['loadedMovingLift']==s['counts']['emptyMovingLift']==3019 and min(s['minimumSeparationM'].values())>275
 for k,q in b.items():
  assert q['mode']==k and q['observed'] and q['storage']==30 and q['copyReject']==6 and q['chunks']==q['reachable']==29
  assert q['entries']==101 and q['unchangedAssets']==70
  assert q['runtimeSource']==(BASE if k=='reverse' else CANDIDATE)
  assert q['hasBandCode']==(k=='on') and q['byteExact']==(k=='reverse')
 assert b['reverse']['unchangedByPath']==101 and b['reverse']['baseManifest']==b['reverse']['manifestInMemory']
if __name__=='__main__':
 rig()
 print(json.dumps(run([load(k) for k in ['A3','B3','B4','A4']]),indent=2))
