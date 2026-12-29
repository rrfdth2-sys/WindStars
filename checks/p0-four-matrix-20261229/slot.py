"""Single instant preflight. Never starts a browser and never queues."""
import os,shutil,time,fcntl,json
from pathlib import Path
assert __debug__
m=int(next(x for x in Path('/proc/meminfo').read_text().splitlines() if x.startswith('MemAvailable:')).split()[1])//1024
def free(p):return shutil.disk_usage(p).free//1048576
record=dict(utc=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),availableMiB=m,
    diskFreeMiB=free('.'),tmpFreeMiB=free('/tmp'),load1=os.getloadavg()[0],
    cpus=len(os.sched_getaffinity(0)),queued=False,launches=0)
with open('/tmp/windstars-render-serial.lock','r') as shared:
    try:fcntl.flock(shared,fcntl.LOCK_EX|fcntl.LOCK_NB)
    except BlockingIOError:record['lock']='busy'
    else:
        record['lock']='free at check only'
        fcntl.flock(shared,fcntl.LOCK_UN)
print(json.dumps(record,separators=(',',':')))
