"""Call under the shared exclusive browser lock, before creating a profile."""
import os,stat,time,shutil
from pathlib import Path
def ready(folder,root):
 # Only exact empty markers from an independently confirmed interrupted
 # session may be retired by the operator. Never change another job's files.
 stale=set(filter(None,os.environ.get('WS_RETIRED_MARKERS','').split(',')))
 for node in folder.glob("playwright-artifacts-*"):
  st=node.lstat()
  key=f'{st.st_dev}:{st.st_ino}:{st.st_mtime_ns}'
  if key in stale and stat.S_ISDIR(st.st_mode) and st.st_uid==os.getuid() and time.time()-st.st_mtime>600 and not any(node.iterdir()):continue
  raise SystemExit("Active or unverified browser owner. No launch.")
 for proc in Path('/proc').glob('[0-9]*'):
  try:
   if (proc/'comm').read_text().strip() in ('chrome','chromium','headless_shell','firefox','chrome-headless') and (proc/'stat').read_text().rsplit(')',1)[1].split()[0]!='Z':
    raise SystemExit('Browser detected. No launch.')
  except (FileNotFoundError,PermissionError,ProcessLookupError):pass
 free=int(next(x for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')).split()[1])
 if free<4500*1024 or shutil.disk_usage(root).free<512*1048576 or shutil.disk_usage(folder).free<512*1048576:
  raise SystemExit('Low resources. No launch.')
