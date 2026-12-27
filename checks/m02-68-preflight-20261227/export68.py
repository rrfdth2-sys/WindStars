"""Format sanitized observer output one frame per line. No save slots, profile, source, or resource bytes."""
import json,sys
from pathlib import Path
if not __debug__: raise SystemExit('do not use -O')
def compact(o):return json.dumps(o,ensure_ascii=False,allow_nan=False,separators=(',',':'))
a=json.loads(Path(sys.argv[1]).read_bytes())
assert a['lane'] in ['empty','station','resume'] and 'marks' in a
for m in a['marks']:
 assert set(m['saved'])=={'position','adaptive','quality','vehicleFields'}
assert not any(k in compact(a) for k in ['windstars.save.2','/workspace/','/home/','wind-stars-v1','saveSchemaVersion','windstars.backup','Default/'])
def line(k,v):
 if k in ('frames','inputs','marks'):return '  '+compact(k)+': [\n    '+',\n    '.join(map(compact,v))+'\n  ]'
 return '  '+compact(k)+': '+compact(v)
data='{\n'+',\n'.join(line(k,v) for k,v in a.items())+'\n}'
assert json.loads(data)==a
print(data)
