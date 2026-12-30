"""Export timing samples and bounded aggregate state only. Never export game assets or saves."""
from pathlib import Path
import csv,json,sys
assert __debug__
folder=Path(sys.argv[1])
dest=Path(__file__).resolve().parent
def dump(name,obj):
 (dest/name).write_text(json.dumps(obj,indent=1,ensure_ascii=False)+'\n')
def write(name,rows):
 with (dest/name).open('w',newline='')as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
  w.writeheader()
  w.writerows(rows)
def raw(p):
 return json.loads((folder/p).read_bytes())
runs={};frames=[];durations=[];parts=[]
for run in ('T1','T2','W'):
 d=raw(run+'/record.json')
 a=d['source']
 assert len(d['rows'])==24 and len(d['durations'])==456
 assert a['missed']==0 and a['quality']==2 and not a['adaptive']
 assert a['mode']==dict(T1='timing',T2='detail',W='writes')[run]
 runs[run]=a
 for obj in d['rows']:
  frames.append({'run':run,**obj,'all_queries':obj.get('all_queries'),'previous_queries':obj.get('previous_queries'),
   'afterStep_queries':obj.get('afterStep_queries'),'ui_queries':obj.get('ui_queries')})
 for row in d['durations']:
  durations.append({'run':run,**row})
 for row in d.get('parts',[]):
  parts.append({'run':run,**row})
 if run=='W':
  # The JS length operation counts UTF-16 units, not encoded bytes.
  for t in d['writes']:
   t['units']=t.pop('bytes');t['sameUnits']=t.pop('sameBytes')
  write('writes.csv',d['writes'])
assert runs['T1']['marks']==runs['T2']['marks']==runs['W']['marks']
assert len(set(x['stateHash'] for x in runs.values()))==1
write('frames.csv',frames)
write('segments.csv',durations)
write('detail.csv',parts)
dump('runs.json',runs)
outcome=int((folder/'web/outcome').read_text())
web=raw('web/meta.json')
assert outcome==0 and web['reason']=='done'and not web['errors'] and not web['misses']
text=(folder/'web/raw.ndjson').read_text()
assert len(text.splitlines())==web['recorded']
for line in text.splitlines():
 row=json.loads(line)
 assert set(row)==set('frame ts delta held keys step queries indexes active registered total pins fallback plans vehicles lifts width height quality adaptive ground health anim position busy draws triangles cuts other prior observed dom'.split())
 assert all(isinstance(v,int)for v in [*row['cuts'].values(),*row['other'].values()])
(dest/'web.ndjson').write_text(text)
web['runnerExit']=outcome
dump('web.json',web)
