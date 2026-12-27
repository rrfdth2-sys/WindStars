"""Sanitize solved on-foot records and terrain only. Export no save data, assets or host paths."""
import csv,io,gzip,hashlib,math,json,sys,collections
from pathlib import Path
from native66 import sha,load
assert __debug__
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
def zipped(p,keys,rows):
 buf=io.StringIO();w=csv.writer(buf,lineterminator='\n');w.writerow(keys.split());w.writerows(rows)
 b=buf.getvalue().encode();raw=gzip.compress(b,mtime=0);p.write_bytes(raw)
 return dict(file=p.name,count=len(rows),sha256=sha(raw),plainSha256=sha(b),bytes=len(raw))
def bins(lst,n):return [lst[i:i+n]for i in range(0,len(lst),n)]
def coord(t):return [round(u,9) for u in t]
def dist(p,q):return math.hypot(p[0]-q[0],p[2]-q[2])
def terrain(s,out):
 f=s/'survey-seam.local.json';a=load(f)
 assert a['n']==48 and a['inc']==.025 and len(a['array'])==18753
 table=[[i,j,h,n,k,block,wet,g]for i,j,h,n,k,block,wet,c,g in a['array']]
 assert len(set((t[0],t[1]) for t in table))==len(table)
 result={k:a[k]for k in ('n','x0','x1','z0','z1','inc')}
 result.update(rawSha256=sha(f.read_bytes()),blocked=sum(t[5]for t in table),wet=sum(t[6]for t in table),
   archive=[zipped(out/('seam-%02d.csv.gz'%i),'i j y normalY shape blocked wet landY',batch) for i,batch in enumerate(bins(table,4600),1)])
 dump(out/'survey.json',result)
def run(s,out):
 d=load(s/'complete.local.json');pins=load(s/'pins.json');kind=s.name
 assert d['state']=='WALK_CAPTURED' and d['caseName']=='positive' and not d.get('error')
 assert d['source']==pins['source'] and d['flags']['VITE_WS_PRIVATE_P0_MOTION_83']=='1' and d['flags']['VITE_WS_PRIVATE_P0_CABIN_85']=='1'
 assert d['probe']['quality']==2 and d['probe']['rig']==65 and d['probe']['clips']==28
 assert d['bootstrap']['buffers']==[True,True] and d['bootstrap']['restored'] and d['bootstrap']['authority']=='native-services-only'
 assert d['reads']['checked']==d['ticks']==d['end']['steps'] and d['reads']['low']==d['reads']['high']==106
 assert not (d['reads']['clicks'] or d['reads']['guardReasons'] or d['reads']['fullTicks'] or d['reads']['firstFallback'])
 assert len(d['contacts'])==0 and not d['reads']['bufferFailures']
 table=[];rows=[];finger=hashlib.sha256();ledger=[]
 for part,f in enumerate(sorted(s.glob('steps-*.local.jsonl')),1):
  b=f.read_bytes();finger.update(b);assert f.name=='steps-%03d.local.jsonl'%part
  ledger.append([part,len(b),len(b.splitlines()),sha(b)])
  for line in b.splitlines():
   x=json.loads(line);n=len(rows)+1;w=x['walk66'];c=x.get('cast66',{})
   assert n==x['n']==x['steps']==x['solves']
   assert x['enabled'] and not(x['busy'] or x['climb'] or x['wall'] or x['coach'] or x['fallback'] or x['guard'] or x['guardFallbacks'])
   assert x['buffers']==[True,True] and (x['vehicles'],x['lifts'],x['active'],x['legacyCount'])==(5,2,106,8)
   m=x['perf']['motion'];cab=x['perf']['cabin']
   assert not(m['refused']or m['revokes']or m['revoked']or m['reason']or cab['failure'])
   assert w['position']==0 and w['hp']==100 and w['cell']==9 and w['dry'] and w['overlap'] is None and w['id']!=None
   assert abs(w['tide'][0]-1.8)<1e-8 and w['tide'][1:]==[0,0] and not w['call']
   assert x['ground']==w['computed']==(not x['air'])
   assert x['computed']==None or x['computed']==x['ground']
   assert all(h[4] and not h[5] for h in x['hits'])
   assert x['delta']<.11 and w['ny']>.8 and w['head']>=1.72 and min(w['sides'])>.3
   assert w['y']!=None and -.001<x['p'][1]-w['y']<.32
   assert not c or (c['down'] is not None and c['support'] and c['up']>=0 and min(c['space'])>=0)
   ioState,cmd,pose=x['input'];assert not ioState['keys'] and all(u[0]=='stick'for u in cmd)
   assert not(ioState['up']or ioState['down']or ioState['lens'])
   if rows:assert abs(math.dist(x['p'],rows[-1]['p'])-x['delta'])<1e-9
   roll=[n,x['label'],*coord(x['p']),*coord(x['vel']),round(x['delta'],9),int(x['ground']),int(w['computed']),int(x['air']),x['anim'],
      round(w['y'],9),round(w['ny'],8),w['kind'],round(w['groundHeight'],8),w['gap'],round(w['head'],6),*coord(w['sides']),
      int(w['dry']),int(w['overlap']!=None),w['hp'],int(w['station'][0]),int(w['station'][1]),x['solves'],int(x['enabled']),x['active'],
      int(all(x['buffers'])),x['legacyCount'],w['layer'],*coord([ioState['stickX'],ioState['stickY'],ioState['yaw']]),
      '|'.join(sorted(set(h[0]for h in x['hits']))),c.get('down'),c.get('support'),c.get('up'),min(c['space'])if c else None]
   rows.append(x);table.append(roll)
 assert len(rows)==d['end']['steps'] and len(ledger)==d['reads']['parts'] and finger.hexdigest()==d['reads']['rawHash']
 assert sum(not x['ground']for x in rows)==d['end']['airTicks']
 assert d['tape'][0]['n']==48 and d['tape'][-1]['n']==len(rows) and d['tape'][-1]['id']=='finish'
 keys='n leg x y z vx vy vz stepM grounded computed air anim floorY normalY surface landY centerContactM headRayM east west south north dry overlap hp coachCall tideCall solves capsule active buffers oldKeys layer stickX stickY yaw hits castDownM castSurface castUpM minUpperM'
 assert all(len(v)==len(keys.split()) for v in table)
 files=[zipped(out/('steps-%04d.csv.gz'%b[0][0]),keys,b)for b in bins(table,400)]
 tape=[]
 for t in d['tape']:
  x=rows[t['n']-1];a=x['walk66'];g=t['floor'];assert t['p']==x['p'] and t['endpoint']==a['station']
  assert g['support']['enabled'] and not g['support']['sensor'] and g['capObstruction']==None
  item=dict(id=t['id'],n=t['n'],p=coord(t['p']),stand=g['canStand'],dry=g['dry'],ground=t['ground'],floorY=g['floorY'],normalY=g['normal']['y'],
      gap=g['gap'],station=t['endpoint'],coach=t['coach'],tide=t['tide'])
  tape.append(item)
 commands=[json.loads(line)for line in (s/'commands.local.jsonl').read_text().splitlines()]
 assert commands[-1]==['finish'] and all(v[0]in ['ramp','walk','still','survey','finish']for v in commands)
 summary=dict(run=kind,started=d['started'],ended=d['end']['utc'],restore=d['bootstrap']['position'],source=d['source'],nativeDriver=pins['observer']['yard.mjs'],
   ticks=len(rows),solves=len(rows),legacyKeys=8,candidateWrites=d['end']['writes'],buttonsPressed=0,stockMovedM=0,rawSha256=finger.hexdigest(),
   tape=tape,commands=commands,files=files,ledger=ledger)
 dump(out/'run.json',summary);dump(out/'pins.json',pins)
 print(kind,len(rows),'archives',len(files),'bytes',sum(f['bytes']for f in files))
if __name__=='__main__':
 s=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
 if s.name=='one':terrain(s,out)
 run(s,out)
