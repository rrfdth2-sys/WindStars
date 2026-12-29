"""Stop recording at the first pre-existing 50-frame prefix that proves upper release.
Run only on this isolated test session. The raw trace becomes read-only.
The uninterruptible batch has no early finish command. Expect launcher HOLD.
No browser state, commands, game files, profile or other processes are touched.
"""
import hashlib,os,json,sys,time,select,ctypes,stat
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
r=Path(sys.argv[1]).resolve(strict=True)
rec=r/'frames.jsonl';ev=r/'events.jsonl'
assert r.name=='ride' and r.parent.name=='private' and r.parent.parent.name=='k-mirror-coach-20261229'
assert rec.is_file() and not rec.is_symlink() and rec.stat().st_nlink==1 and rec.stat().st_uid==os.getuid()
assert not (r/'limit.json').exists()
assert stat.S_IMODE(rec.stat().st_mode)==0o600
def h(b):return hashlib.sha256(b).hexdigest()
def done():
 meta=json.loads((r/'run.json').read_bytes())
 assert meta['status']=='running' and meta['archive']=='ed2b86095ea021384b1e75c39026a236bfa10046b04ba3f6b9865bde0ef1455b' and meta['synthetic']
 data=ev.read_bytes()
 if not data.endswith(b'\n'):return False
 last=json.loads(data.splitlines()[-1])
 assert last['doc']==2 and last['k'] not in ('closed','halt','pause','complete')
 if last['k']!='prefix' or last['n']<=12007:return False
 frames=rec.read_bytes()
 if not frames.endswith(b'\n') or frames.count(b'\n')!=last['num'] or h(frames)!=last['hash']:return False
 q=json.loads(frames.splitlines()[-1])
 if not(q.get('lift')=='dock' and q.get('side')=='high' and q['permit'] and q['gate'][1] and q['pins'][1] and q['aligned'][1]):return False
 assert q['ground'] and q['cap'] and not q['busy'] and q['phase']=='walk' and q['call'] and q['grant'] and not q.get('fault')
 assert q['n']==last['n'] and q['railBody']==803158892473 and 36<=q['s']<131 and q['section']=='upper'
 assert q['fixedHigh'] and q['buffers']==[1,1] and q['fleet']==[5,2] and q['points']['locked']=='west'
 assert ['stop-tide',1] in q['rail'] and ['board',1] not in q['rail']
 # Bound only the external recorder's append destination in our own test directory.
 rec.chmod(0o400)
 receipt=dict(reason='requested end at first verifiable upper dock release, before high station',action='make isolated test frame log read-only after existing prefix',step=q['n'],rows=last['num'],trace=h(frames),events=h(data),s=q['s'],v=q['v'],atBerth=False,mode='0400',gameChanged=False)
 assert rec.read_bytes()==frames
 (r/'limit.json').write_text(json.dumps(receipt,indent=2)+'\n')
 print(receipt)
 return True
lib=ctypes.CDLL(None,use_errno=True)
fd=lib.inotify_init1(os.O_CLOEXEC)
assert fd>=0 and lib.inotify_add_watch(fd,os.fsencode(ev),8)>=0
if not done():
 assert select.select([fd],[],[],400)[0]
 os.read(fd,65536)
 assert done()
os.close(fd)
