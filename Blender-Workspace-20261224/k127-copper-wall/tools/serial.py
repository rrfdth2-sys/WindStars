"""Serialize Studio and the optional preview. Outer flock may explicitly pass ownership."""
import os
from pathlib import Path
import subprocess
import sys

def run(entry):
    if entry not in ('studio','preview-check'):
        raise ValueError(entry)
    env=os.environ.copy()
    command=[env.get('WS_NODE','node'),'--v8-pool-size=1','--max-old-space-size=520',
             str(Path(__file__).resolve().with_name(entry+'.mjs'))]
    if not sys.platform.startswith('linux'):
        return subprocess.run(command,check=True,env=env)
    import fcntl
    if env.get('WS_RENDER_SERIAL_HELD')=='1':
        # Reserved for callers that already hold the common flock.
        return subprocess.run(command,check=True,env=env)
    path='/tmp/windstars-render-serial.lock'
    fd=os.open(path,os.O_CREAT|os.O_RDONLY|os.O_NOFOLLOW,0o600)
    try:
        try:
            fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit('HOLD common renderer in use. Retry this stage when free.')
        env['WS_RENDER_SERIAL_HELD']='1'
        return subprocess.run(command,check=True,env=env)
    finally:
        os.close(fd)


if __name__=='__main__':
    run(sys.argv[1])
