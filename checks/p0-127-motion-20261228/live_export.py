"""Summarize isolated live launcher tests without retaining any storage value."""
import json,math,sys
from pathlib import Path
from verify import sha,j,digest
assert __debug__
BOOTS={'fe941781e329c7e0771bddf425aab3e9789a9be20b48fe9fb928f717746600b7':7784,'98e68d631bb61b172671c55c1fa945e51b446c9d84f1d6cc6c45906b2b49be94':7784,'0854774e1af7ae8620148afce3e1b2e242d218c3cd40973ede8a27e85b3b5549':5069}
def one(f):
 raw=j(f)
 m=raw['mode']
 assert raw['command']=='node play.mjs --high'and raw['engine']=='158.0.8127.0'
 assert raw['audit']in [sha(Path(__file__).with_name('live.cjs').read_bytes()),'c49bb6d7212ac24fa75554a5d620490fa31ab75610ea18d12a4c24219ad809b4']
 assert raw['pass']and raw['closed']and raw['disconnected']and raw['code']==0 and not raw['errors']
 assert raw['assetCount']>=89
 total=BOOTS[raw['boot']];tide=m in ['brake','away']
 z=raw['states'];s=z[0];end=z[-1]
 assert s['label']=='start' and s['n']>=48 and s['free'] and s['ground']
 events=end['events'];real=[v for v in events if v[3]]
 for a in z:
  assert a['quality']==2 and a['canvas']==[844,390] and 'SwiftShader'in a['graphics'] and not (a['adaptive']or a['lost']or a['fallback'])
  assert a['offline'] and a['closed'] and a['rig']==[65,28] and a['guard']==[5,2,total,106,True,True]
  assert a['preserved']==(8 if tide else 0) and a['phase']=='walk' and a['free']
  assert a['save'] and a['save']['quality']==2 and not a['save']['adaptive']
 summary={k:raw[k]for k in ['mode','command','boot','engine','audit','start','end','assetCount','pass','errors','closed','disconnected','code']}
 summary.update(screenshot=sha(f.with_name(m+'-entry.png').read_bytes()),raw=sha(f.read_bytes()),events=real,guard=s['guard'],canvas=s['canvas'],
  render=s['graphics'],quality=s['quality'],adaptive=s['adaptive'],legacy=s['preserved'],rig=s['rig'],
  states=[{k:a[k]for k in ['label','n','ground','free','canCall','canBoard','inventory','train','full','queries']}|
   dict(fault=(a.get('call')or{}).get('fault'),lock=a.get('locked')) for a in z])
 if m=='fresh':
  d=math.dist(s['position'][::2],end['position'][::2])
  assert abs(d-raw['distance'])<1e-8 and d>.5 and end['free'] and end['ground']
  assert all(any(v[1:3]==[k,h] for v in real) for k,h in [('keydown','KeyS'),('keyup','KeyS'),('keydown','Escape'),('click','close')])
  summary['walkM']=d
 elif m=='reopen':
  prev=j(f.with_name('fresh.json'))
  a=prev['states'][-1]
  assert prev['end']<=raw['start'] and prev['boot']==raw['boot'] and prev['closed'] and prev['disconnected']
  d=math.dist(s['position'],a['position'])
  assert s['save']['region']==a['save']['region'] and abs(raw['reloadDistance']-d)<1e-8 and d<.12
  summary['reloadDistanceM']=d
 elif tide:
  assert s['canCall'] and not s['canBoard'] and all(not a['canBoard'] for a in z)
  a,h=z[-2:];assert a['label']=='stopped' and h['label']=='hold' and h['n']-a['n']>=60
  assert a['train']==h['train']and h['train'][2]==0 and h['call']['fault']==('user-stop'if m=='brake'else'platform')
  assert not h['call']['calling'] and z[1]['call']['calling'] and z[1]['train'][2]>.25
  assert [v[2]for v in real if v[1]=='click' and v[4]=='touch']==(['call','stop-tide'] if m=='brake'else ['call'])
  if m=='brake':assert z[2]['locked']=='west'and z[2]['train'][2]>.85
  else:
   assert all(any(e[1]==k and e[2]=='KeyW' for e in real)for k in ['keydown','keyup'])
   by={a['label']:a for a in z}
   a,b=by['parked-away'],by['held-away']
   assert a['train']==b['train']==end['train'] and a['train'][2]==0 and b['n']-a['n']>=60
   assert all(w['owner']!='m02.ridge-tide' for w in (a,b)) and h['owner']=='m02.ridge-tide'
   assert by['back']['ground'] and all(any(e[2]==key and e[1]==ev for e in real)for key in ['KeyS','Space']for ev in ['keydown','keyup'])
   summary['awayM']=math.dist(by['west']['position'][::2],by['left']['position'][::2])
   summary['backM']=math.dist(by['west']['position'][::2],by['back']['position'][::2])
   assert summary['awayM']>1.36 and summary['backM']<1.36
   summary['outsideOwners']=[a['owner'],b['owner']]
   summary['outsidePanelLastCalling']=[a['call']['calling'],b['call']['calling']]
 else:raise ValueError(m)
 print(f.stem,summary.get('walkM'),summary.get('reloadDistanceM'),summary['states'][-1]['fault'],summary['states'][-1]['n'])
 return summary
def run(dest,*paths):
 records=sorted(map(one,paths),key=lambda x:x['start'])
 assert all(x['end']<=y['start']for x,y in zip(records,records[1:]))
 dest.write_text(json.dumps(dict(note='Actual local launcher, isolated profile, normal wall clock. Inputs depend on machine speed. Do not compare timing or simulated distance between runs.',runs=records),indent=1)+'\n')
if __name__=='__main__':run(*map(Path,sys.argv[1:]))

