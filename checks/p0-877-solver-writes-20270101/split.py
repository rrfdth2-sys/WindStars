"""Explain timing boundaries within the existing measurements. Never run a new game."""
import json,base64,gzip,csv,sys,math
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
d=Path(__file__).resolve().parent
def load(k):
 return json.loads((d/k).read_bytes())
def warm(k):return json.loads(gzip.decompress(base64.b64decode((d/('warm-'+k+'.json.gz.b64')).read_bytes())))
def ratio(a,b):return round(100*(b/a-1),2)
def group(rows):
 return dict(n=len(rows),stepsPct=ratio(sum(float(x['CPU_steps_A1'])for x in rows),sum(float(x['CPU_steps_B'])for x in rows)),
  solvesPct=ratio(sum(float(x['CPU_solves_A1'])for x in rows),sum(float(x['CPU_solves_B'])for x in rows)),
  cbPct=ratio(sum(float(x['CPU_callbacks_A1'])for x in rows),sum(float(x['CPU_callbacks_B'])for x in rows)),
  writes=[sum(int(x['writes'+k])for x in rows)for k in ['A','B']])
paired=list(csv.DictReader((d/'paired.csv').read_text().splitlines()))
out={'byRefresh':{},'cold':{},'paired':{},'limits':'CPU ms. Step includes the native solve. The callback includes all six steps. Residuals overlap no timed solve but contain several different systems. No causal assignment.'}
for zone in ['surface','underground','']:
 rows=[v for v in paired if v['label'].startswith(zone)]
 out['byRefresh'][zone or 'common']={part:group([v for v in rows if cond(v)])for part,cond in [
  ('refresh',lambda v:int(v['builds'])>0),('noRefresh',lambda v:int(v['builds'])==0),('moving',lambda v:'walk'in v['label']),('idle',lambda v:'idle'in v['label'])]}
def breakdown(data,name):
 sim=[x for x in data['steps'] if x[0]==name];native=[x for x in data['solves'] if x[1]==name]
 cb,=[x for x in data['callbacks'] if x[0]==name]
 i,=[i for i,x in enumerate(data['frames']) if x['stage']==name];end=data['frames'][i];start=data['frames'][i-1]
 assert len(sim)==len(native)==6 and start['steps']+6==end['steps']
 peak=max(range(6),key=lambda j:sim[j][-1])
 return dict(phase=name,builds=end['fullIndexes']-start['fullIndexes'],queries=end['queries']-start['queries'],
   cb=cb[-1],steps=round(sum(x[-1]for x in sim),3),inner=round(sum(x[-1]for x in native),3),
   outsideSimulation=round(cb[-1]-sum(x[-1]for x in sim),3),
   peakStep=native[peak][0],peakStepCPU=sim[peak][-1],nestedCPU=native[peak][-1],
   outsideSolve=round(sim[peak][-1]-native[peak][-1],3))
for key in ['A1','B','A2','B2']:
 x=load('walk-'+key+'.json')
 out['cold'][key]=[breakdown(x,label)for label in ['meadow-idle','cave-walk-2']]
for key in ['A1','B']:
 x=warm(key)
 worst=max((v for v in x['callbacks']if v[0].startswith('underground-')and'-prime-'not in v[0]),key=lambda k:k[-1])
 out['paired'][key]=[breakdown(x,label)for label in ['surface-walk-16',worst[0]]]
txt=(json.dumps(out,indent=1)+'\n').encode()
if sys.argv[1:]==['--generate']and not (d/'split.json').exists():
 with (d/'split.json').open('xb')as f:f.write(txt)
assert (d/'split.json').read_bytes()==txt
print(out['byRefresh']['common'])
print(out['cold']['B2'][1])
print(out['paired'])
