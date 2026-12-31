"""Gather only synthetic/empty-slot telemetry. No profiles, private game files or inventories."""
import sys,json,hashlib,subprocess,os
from pathlib import Path
assert __debug__
os.umask(0o077)
h=Path(sys.argv[1]).resolve()
here=Path(__file__).resolve().parent
def get(n):return json.loads((h/n).read_bytes())
def write(f,b):
 with (here/f).open('xb')as out:out.write(b)
def save(f,o):write(f,(json.dumps(o,ensure_ascii=False,indent=1)+'\n').encode())
raw=(h/'actual.json').read_bytes()
a,b,c=[get(x+'.json')for x in ('A1','B','A2')]
assert hashlib.sha256(raw).hexdigest()==b['json']['sha256']==get('io/checked.json')['sha256']
assert get('check/parsed.json')==get('parsed.json')
v=get('check/isolated/verified.json')
assert v==get('localcheck/verified.json')
for p in [h/v['name'],h/'check'/v['name']]:
 assert p.stat().st_size==v['size'] and hashlib.sha256(p.read_bytes()).hexdigest()==v['sha256']
 assert os.getxattr(p,'user.library-file-id')
assert os.getxattr(h/v['name'],'user.library-file-id')==os.getxattr(h/'check'/v['name'],'user.library-file-id')
j=json.loads(raw)
write('native-cpu-only.json',raw.rstrip(b'\n')+b'\n')
save('measurements.json',dict(scope='Node 24.24.0 Linux. CPUOnly, memory-only blank profile. Controlled 100 ms timestamps, no GPU, no hardware FPS.',
  baseline='550da8eead73fc0ace95384998b4fa855514892f',hostCommit='aac67d80b9b4e3bb91247b0b53e72f7543282415',
  preflight='Unmeasured first A aborted. Host reported missing __windstars_installed_build.json. Matched original 204 response for this one URL then restarted A/B/A.',
  builds=[get(x+'/trace-build.json')for x in ('stock','native','build')],runs=[a,b,c]))
save('checks.json',dict(lease=get('live/lease.json'),core=get('test-core.json'),io=get('io/checked.json'),validated=get('parsed.json'),replay=get('overhead.json')))
save('private-readback.json',dict(verified=v,matchingIdentity=True,archiveEqual=True,secondCleanExtraction=True,parsedAgain=True,
 origin='f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3'))
