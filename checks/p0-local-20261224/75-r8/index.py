"""Verify the count of actual complete index refreshes, including on-demand updates."""
from pathlib import Path
import csv,json,sys
assert __debug__
here=Path(__file__).resolve().parent
def read(file):return json.loads(file.read_bytes())
def load(work):
 data={}
 for k in ['A1','B1','B2','A2']:
  x=read(work/'abba'/k/'private.json')
  assert x['ticks']==286 and x['test']==read(here/'native.json')[k]['test'] and x['arm75']==k[0]
  data[k]=x['guards']['local']
 return data
def validate(data):
 assert data['A1']==data['A2'] and data['B1']==data['B2']
 assert set(data)=={'A1','B1','B2','A2'}
 for k,x in data.items():
  with (here/(k+'.csv')).open() as f:r=list(csv.DictReader(f))
  a=k.startswith('A')
  assert x['steps']==x['deferred']+x['stepBuilds']==286 and x['stepBuilds']==(97 if a else 1)
  assert x['explicit']==(20 if a else 116) and x['demand']==(15 if a else 111)
  assert x['why'].get('wide',0)==(96 if a else 0) and x['why']['periodic']==1
  assert x['why']['intersectionWithShape']==(1 if a else 95)
  assert x['stepBuilds']+x['explicit']==int(r[-1]['full'])==117
  assert int(r[-1]['full'])-int(r[185]['full'])==99
  assert sum(int(z['trees']) for z in r[186:])==x['stepBuilds']
 return True
if __name__=='__main__':
 data=load(Path(sys.argv[1])) if len(sys.argv)==2 else read(here/'index.json')
 assert validate(data)
 print(json.dumps(data,indent=1))
