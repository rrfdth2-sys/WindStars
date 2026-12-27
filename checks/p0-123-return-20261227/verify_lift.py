"""Check the two component-only round trips. Each is driven at the deck centre."""
from pathlib import Path
import sys,json,math,hashlib
assert __debug__
def combine(a,b):
 assert a['mode']=='A' and b['mode']=='B' and a['stock']==6439 and b['stock']==3421
 common={k:v for k,v in a.items() if k not in ['stock','mode']}
 assert common=={k:v for k,v in b.items() if k not in ['stock','mode']}
 assert a['steps']==6259 and a['upAt']==3129 and a['moving']==[3019,3019]
 assert a['hash']=='720754008f1e2eac44b616c8a0bd02c4bcdf0fb546ce34e816026a44c185c918'
 assert a['source']=='b04b6398fe45f01602097c4eee97a86d8380d2ee5a07e870f05c7c85f308f0a0'
 assert a['captured'] and a['permitAtLow'] and not a['movingWithPin']
 assert a['portRays']==25040 and a['heads']==[4,11] and 0<a['maxEndGap']<.015
 assert abs(sum(a['delta']))<1e-7 and math.isclose(a['delta'][0],58.43519482333088)
 assert a['stages'][-1]==[6259,'dock/low/true/true']
 return dict(scope='Device plus real measured end rails and return meshes. Synthetic centred shell and empty/seated inputs. No driving, boarding or route grant.',stock=[a['stock'],b['stock']],common=common)
if __name__=='__main__':
 d=Path(sys.argv[1])
 print(json.dumps(combine(*(json.loads((d/f'lift-{m}.json').read_bytes()) for m in ['A','B'])),indent=2))
