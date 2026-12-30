"""Once-only availability probe. No launch, wait or write to the shared lock."""
from datetime import datetime,timezone
import os,json,fcntl
from pathlib import Path
q=Path('/tmp/windstars-render-serial.lock')
out={'utc':datetime.now(timezone.utc).isoformat(),'mode':'existing shared lock, nonblocking exclusive probe','load':list(os.getloadavg()),'eligibleCpus':len(os.sched_getaffinity(0))}
with q.open('rb') as fd:
 try:
  fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:
  out.update(state='BUSY',attempts=0,status='NOT RUN',reason='shared render lock in use, railway UI takes priority')
 else:
  out.update(state='FREE')
  fcntl.flock(fd,fcntl.LOCK_UN)
print(json.dumps(out,indent=1))
