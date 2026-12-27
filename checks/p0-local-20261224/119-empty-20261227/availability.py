"""Preserve the interrupted launch and waiting guards without publishing user directories."""
from pathlib import Path
import json,hashlib,sys
assert __debug__
root=Path(sys.argv[1])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def key(k):return root/(k+'.log')
assert 'stop own browser 2 ' in key('complete').read_text()
assert not (root/'complete'/'record.json').exists() and not (root/'complete'/'spawn.json').exists()
out=dict(preflight=sha(key('timed')),diagnostic=sha(key('diagnosis')),interrupted=sha(key('complete')),
  stoppedOnlyOwnBrowser=True,observedBrowserMarkers=2,correctedTimingFrames=0,correctedPixelTriplets=0,waits=[])
for k,d,seconds in [('complete2','complete2',450),('short','complete-short',140),('window','complete-short-window',40)]:
 assert key(k).read_text().strip()=='other browser active' and not (root/d).exists()
 out['waits'].append(dict(secondsLimit=seconds,outcome='other browser active',launched=False,log=sha(key(k))))
print(json.dumps(out,indent=2))
