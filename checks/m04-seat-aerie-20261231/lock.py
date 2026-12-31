"""Check the existing graphics lease once. Never start a browser or wait."""
from datetime import datetime,timezone
from pathlib import Path
import fcntl,os,json,shutil
res=dict(utc=datetime.now(timezone.utc).isoformat(),load=os.getloadavg(),cpus=len(os.sched_getaffinity(0)),freeDisk=shutil.disk_usage('.').free,attempts=0)
with Path('/tmp/windstars-render-serial.lock').open('rb')as f:
 try:fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:res.update(state='BUSY',web='NOT RUN',why='shared graphics lease reserved by another task')
 else:
  res.update(state='FREE')
  fcntl.flock(f,fcntl.LOCK_UN)
print(json.dumps(res,indent=1))
