"""Keep only GC counters between the two fences, never upload unfiltered V8 traces."""
import sys,os,subprocess,re,json
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
base,out=[Path(p).resolve()for p in sys.argv[1:]]
assert (out/'receipt.json').read_bytes()==(here/'receipt.json').read_bytes()
assert (out/'checked.json').read_bytes()==(here/'checked.json').read_bytes()
probe=out/'memory.mjs'
probe.write_bytes((out/'field.mjs').read_bytes()+(here/'memory.mjs').read_bytes())
results=[]
for label in ['A1','B','A2']:
 cwd=out/'variant' if label=='B'else base
 p=subprocess.run(['nice','-n','10','taskset','-c','4,5','stdbuf','-oL','node','--v8-pool-size=1','--expose-gc','--trace-gc-nvp',probe,out,label],
  env=dict(os.environ,NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1'),cwd=cwd,stdout=subprocess.PIPE,timeout=55,check=True,text=True)
 lines=p.stdout.splitlines()
 i,j=lines.index('ECO_BEGIN'),lines.index('ECO_END')
 raw=[line for line in lines if line.startswith('ECO_DATA ')]
 assert len(raw)==1
 data=json.loads(raw[0][9:])
 assert data['label']==label
 events=[]
 for line in lines[i+1:j]:
  parts=dict(re.findall(r'(\w+)=([^ ]+)',line))
  if 'gc' not in parts:continue
  event={k:int(parts[k])for k in ['start_object_size','end_object_size','allocated']}
  event['gc']=parts['gc']
  events.append(event)
 assert len(events)>=2 and events[0]['gc']==events[-1]['gc']=='mc'
 data.update(events=events,allocatedCounter=sum(e['allocated']for e in events[1:]),
  gcWindowMaxObjects=max(e['start_object_size'] for e in events[1:]))
 print(label,len(events),data['allocatedCounter'],data['gcWindowMaxObjects'],data['retained']['heapUsed'],flush=True)
 results.append(data)
with (out/'memory.json').open('x') as f:json.dump(results,f,indent=1);f.write('\n')
