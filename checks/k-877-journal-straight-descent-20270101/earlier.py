"""Package only stopped test traces and deltas, never a storage file."""
import sys,lzma,hashlib,json,difflib
from pathlib import Path
assert __debug__
root=Path(sys.argv[1])
here=Path(__file__).resolve().parent
def h(b):return hashlib.sha256(b).hexdigest()
def read(v):return json.loads(v.read_bytes())
def write(file,data):
 with (here/file).open('xb') as out:out.write(data)
notes=[
 'No active train panel on meadow spawn. The first host required a call-panel identity even outside the station. No gameplay action.',
 'Installed-build count checked before entering Settings. It is requested on opening Settings. No gameplay action.',
 'A synthetic radar click was cancelled by the chart input guard. No destination, no travel. Use the ordinary M key.',
 'The native host supplied fractional timestamps. One five-step frame followed by one seven-step frame broke its six-step cap. No shaft entry. Use the prior station host integer-ms cadence and assert exactly six fixed steps each callback.'
]
raw=b''
index=[]
for i in range(1,len(notes)+1):
 p=root/('a'+str(i))
 pin=read(p/'pin.json')
 prior=(p/'driver.mjs').read_bytes()
 assert h(prior)==pin['driver']
 reverse=''.join(difflib.unified_diff((here/'trip.mjs').read_text().splitlines(True),prior.decode().splitlines(True),'trip.mjs','before.mjs'))
 blob={'id':p.name,'reverse':reverse}
 files={}
 for filename in ['trip','frames','physics']:
  binary=(p/(filename+'.jsonl')).read_bytes()
  blob[filename]=binary.decode()
  files[filename]=dict(sha=h(binary),rows=len(binary.splitlines()))
 assert json.loads(blob['trip'].splitlines()[0])['before']=={'keys':[]}
 index.append(dict(id=p.name,driver=pin['driver'],files=files,summary=notes[i-1],includeInMainRun=False))
 raw+=(json.dumps(blob,separators=(',',':'),ensure_ascii=False)+'\n').encode()
write('earlier.jsonl.xz',lzma.compress(raw,preset=6))
write('earlier.json',(json.dumps(dict(rawSHA=h(raw),logs=index),indent=1)+'\n').encode())
