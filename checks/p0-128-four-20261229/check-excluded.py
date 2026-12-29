"""List only failed launch attempts. Exclude their elapsed times from all comparisons."""
from score import *
from datetime import datetime
def verify(root):
 def observed(tag,folder,failure,token):
  path=root/folder/'fresh.json'
  rec=json.loads(path.read_bytes())
  assert rec['mode']=='fresh'and rec['closed']and rec['code']==1 and not rec.get('pass')
  assert len(rec['states'])==1 and rec['states'][0]['label']=='start'
  assert rec['boot']==json.loads((root/('web'+tag)/'proof.json').read_bytes())['launcher']
  assert len(rec['errors'])==1 and token in rec['errors'][0] and not rec.get('frames')
  s=rec['states'][0];assert s['quality']==2 and not s['adaptive']
  assert not any(z[2]=='KeyS'for z in s['events'])
  seconds=(datetime.fromisoformat(rec['end'])-datetime.fromisoformat(rec['start'])).total_seconds()
  return dict(arm=tag,reason=failure,observedStartStep=s['n'],noWalkInput=True,closed=True,exit=1,inclusiveSeconds=seconds,observer=rec['audit'],traceHash=filehash(path))
 return [observed('E','realE-fresh','Original navigator offline assertion failed before movement','z.offline'),
    observed('A','realA-fresh-local','Entry screenshot wait expired before movement','page.screenshot: Timeout 90000ms')]
if __name__=='__main__':print(json.dumps(verify(Path(sys.argv[1])),indent=2))
