"""Per-tick redacted actuator history. Negative injections never included in a baseline timing distribution."""
from pathlib import Path
from audit110 import read,digest,H
import sys
L=Path(sys.argv[1])
lines=['case\tvariant\ttick\tphase\tinputSpeed\tspeed\tadvanceM\tarm\tlocked\tseated\tclosed\twheel\tbody\tmiss\tcertifiedTotal\tcommand\tfault\tfullSolve']
cases=read(H/'negatives.json')
for k,vv in cases.items():
 for v in sorted(set('AB')&set(vv)):
  d=L/(k+'-'+v)
  meta=vv[v]['readback']
  for fname,key in [('complete.local.json','complete'),('readings.json','readings')]:assert digest(d/fname)==meta[key]
  z=read(d/'complete.local.json')['fault110']
  rows=read(d/'readings.json')
  assert len(z['events'])==7
  before=z['beforeS']
  for e in z['events']:
   n=e['n'];row=rows[n-1]
   assert row['n']==row['solves']==n and row['pins']==[True,True] and not e['door'] and row['keys']==8
   assert row['h110']==e['heads'] and row['support']==e['support']
   if k in ('stopEast','stopWest'):assert e['locked'] and e['seat']=='seated'
   fields=[k,v,n,e['phase'],round(z['speed'],7),round(e['v'],7),round(e['s']-before,8),e['arm'],int(e['locked']),
     int(e['seat']=='seated'),int(not e['door']),e['heads'][0],e['heads'][1],e['heads'][5],(e['support'] or {}).get('omitted',0),
     e['command'] or '-',e['fault'] or '-',1]
   lines.append('\t'.join(map(str,fields)))
(H/'events.tsv').write_text('\n'.join(lines)+'\n')
print('actuator rows',len(lines)-1)

