"""Export compact timings or independently cross-check the redacted CSV against owned-abba.json."""
from pathlib import Path
import csv,json,math,statistics,sys,hashlib
assert __debug__
HOME=Path(__file__).resolve().parent
receipt=json.loads((HOME/'owned-abba.json').read_bytes())
fields=['run','step','tickUs','threadUs','indexUs','solverUs','updates','complete','queries']
def extract(private,names):
 assert len(names)==4
 writer=csv.writer(sys.stdout,lineterminator='\n')
 writer.writerow(fields)
 for i,(name,row) in enumerate(zip(names,receipt['runs']),1):
  src=(private/name/'samples.json').read_bytes()
  assert hashlib.sha256(src).hexdigest()==row['trace']
  for r in json.loads(src)['measurements'][48:]:
   writer.writerow([i,r[0],round(1000*r[3]),r[2],round(1000*r[7]),round(1000*r[5]),r[10],r[12],r[11]])
def check(rows,stats):
 for col,key in [('tickUs','tickMs'),('threadUs','threadMs'),('indexUs','indexMs'),('solverUs','solverMs')]:
  v=sorted(r[col]/1000 for r in rows)
  sample=[statistics.median(v),v[math.ceil(.95*len(v))-1]]
  assert all(abs(x-y)<.0011 for x,y in zip(sample,stats[key]))
def verify():
 with (HOME/'owned-ticks.csv').open(newline='')as f:
  reader=csv.DictReader(f)
  assert reader.fieldnames==fields
  rows=[{k:int(v) for k,v in line.items()}for line in reader]
 assert len(rows)==4*72 and [x['arm'] for x in receipt['runs']]==list('ABBA')
 grouped={'A':[],'B':[]}
 assert len({x['trace'] for x in receipt['runs']})==4
 for i,row in enumerate(receipt['runs'],1):
  s=[r for r in rows if r['run']==i]
  assert [r['step']for r in s]==list(range(49,121))
  assert sum(r['updates'] for r in s)==row['actualUpdates']==(144 if row['arm']=='A'else 145)
  assert sum(r['complete'] for r in s)==row['full']
  assert sum(r['queries'] for r in s)==row['queries']
  assert all(0<=r['complete']<=r['updates'] for r in s)
  check(s,row['ms'])
  grouped[row['arm']]+=s
 for k,v in grouped.items():
  check(v,receipt['pooled'][k])
  print(k,len(v),'ticks',receipt['pooled'][k]['tickMs'])
if __name__=='__main__':
 if len(sys.argv)==1:verify()
 else:extract(Path(sys.argv[1]),sys.argv[2:])
