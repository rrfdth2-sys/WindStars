from test116 import test,D
from datetime import datetime,timezone
def stamp():return datetime.now(timezone.utc).strftime('%H:%M:%S')
for i,order in enumerate(['AB','BA','AB'],1):
 for t in order:
  k='lean'+t+str(i)
  print(stamp(),'start',k,flush=True)
  test({'A':'A','B':'on'}[t],k,'lean')
  print(stamp(),'done',k,flush=True)
