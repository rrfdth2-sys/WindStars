"""Capture the observed production Web prefix without profile, map coordinates, pixels or save data."""
from audit import D,read,sha,encode,select,summary,save
from pathlib import Path
import json,zlib,base64,sys
oldFile=Path(sys.argv[1])/'entry.json' if len(sys.argv)>1 else D.parent/'89-r8-exit/entry.json'
assert sha(oldFile.read_bytes())=='03d2cebccedf3ca2b0d72503525cf4d16c64126ebd54be76e8d3d4c17132cd85'
old=read(oldFile)[1]
assert old['version']=='85' and len(old['frames'])==133
frames=old['columns']+'seat cabin cap door lock fixed members blocked solves raf work sim rapier render'.split()
ticks='tick phase seat ground deck cabin cap leg permitted lock door fixed safe'.split()
stages='name step phase seat ground deck cabin cap door lock fixed blocked legs v active total reason parts bodies masked bypass restored solves trees guardEpoch selected members leaves buttons old'.split()
def partial(x,cols):return {k:x[k] for k in cols if k in x}
def extract(w):
 b=w/'Web/browser';r=read(b/'run.json');t=read(b/'partial.json')
 log=(w/'Web.log').read_text()
 assert 'Game ready. Local files loaded 89' in log
 assert not r.get('error') and r['status']=='HOLD' and t['settings']==r['events'][0]['settings']
 x=select(r,'version viewport web launcher input entry fresh browser startUTC status')
 x.update(select(r['events'][0],'settings receiver offline engine'))
 x.update(screenshotTimeoutMs=18000 if 'snapshot unavailable page.screenshot: Timeout 18000ms exceeded.' in log else None,
          endUTC=t['utc'],filesAtReady=89,seen=t['seen'],errorCount=len(t['errors']),bounded=True,
          runSHA256=sha((b/'run.json').read_bytes()),partialSHA256=sha((b/'partial.json').read_bytes()),
          screenshotSHA256=sha((b/'last.png').read_bytes()) if (b/'last.png').exists() else None,
          last=partial(t['last'],stages),events=[partial(o,stages) for o in r['events'] if o['name']!='walk'],
          moves=[select(m,'target steps displacementMm residualMm ground cabin deck') for m in r['moves']],
          keys=[select(k,'code on at') for k in t['keys']],clicks=[select(s,'action trusted at') for s in t['clicks']])
 x['data']={'frameColumns':frames,'frames':[[f.get(k) for k in frames] for f in t['frames']],
            'tickColumns':ticks,'ticks':[[v.get(k) for k in ticks] for v in t['ticks']]}
 return x
def check(h):
 pin=read(D/'build.json')
 assert h['version']==pin['run']=='90' and all(h[k]==pin[k] for k in ['web','launcher'])
 assert h['entry']=='https://appassets.androidplatform.net/index.html' and h['offline'] and h['fresh'] and h['receiver']
 assert h['settings']==[1,False,False,False,False,10.35,0] and h['viewport']==dict(width=1280,height=720)
 assert h['filesAtReady']==89 and not h['errorCount'] and h['bounded'] and h['status']=='HOLD'
 for k in ['engine','browser','settings','viewport','input','entry']:assert h[k]==old[k],k
 stages={s['name']:s for s in h['events']}
 assert list(stages)==['start','foot','align','up','berth','platform','arrived','open','aisle','refusal1','window','seated','seat-guard','outbound']
 assert stages['platform']['deck'] and 'passenger' in stages['platform']['buttons']
 assert stages['arrived']['v']==0 and stages['arrived']['phase']=='docked'
 assert stages['open']['members']==15 and stages['open']['fixed'] and stages['open']['door']
 assert stages['aisle']['cabin'] and stages['refusal1']['blocked']==1 and stages['refusal1']['door']
 assert all(stages[v]['seat']=='seated' and not stages[v]['cap'] for v in ['seated','seat-guard','outbound'])
 assert stages['outbound']['lock'] and not stages['outbound']['door'] and stages['outbound']['v']>0
 assert [s['target'] for s in h['moves']]==['aisle','window']
 assert all(s['ground'] and s['cabin'] and s['displacementMm']>150 and s['residualMm']<135 for s in h['moves'])
 assert [c['action'] for c in h['clicks']]==['passenger','deploy','retract','sit','depart']
 assert all(c['trusted'] for c in h['clicks'])
 data=h['data'];assert data['frameColumns']==frames and data['tickColumns']==ticks
 records=[dict(zip(frames,r,strict=True)) for r in data['frames']]
 coach=[dict(zip(ticks,r,strict=True)) for r in data['ticks']]
 assert len(coach)>0 and all(t['safe'] for t in coach)
 prev=None
 for f in records:
  assert f['safe'] and f['steps']==f['calls'] and f['solves']==f['restored']==f['step']
  assert f['old']==8 and f['total']==7784 and f['active']==106 and f['masked']>0 and not f['bypass']
  assert f['bodies']==1414 and f['guardEpoch']==1 and f['draw']>0 and f['tri']>0
  if prev:assert f['serial']==prev['serial']+1 and f['step']==prev['step']+f['steps']
  prev=f
 last=h['last'];assert last['phase']=='outbound' and last['lock'] and not last['door'] and not last['cap'] and last['old']==8
 assert last['active']==106 and last['members']==16 and last['leaves']==17 and last['bypass']==0
 common={}
 for k in ['serial','step','steps','calls','draw','tri','ground','deck','active','phase','masked','parts']:
  j=old['columns'].index(k)
  diff=[i for i,(x,y) in enumerate(zip(old['frames'],records),1) if x[j]!=y[k]]
  common[k]=dict(same=133-len(diff),firstDifference=diff[0] if diff else None)
 changed=next((k for k,(a,b) in enumerate(zip(old['keys'],h['keys'])) if a!=b),None)
 return dict(firstKeyDifference=None if changed is None else [changed+1,old['keys'][changed],h['keys'][changed]],frames=len(records),coachTicks=len(coach),safeCoachTicks=sum(t['safe'] for t in coach),
             frameTimingMs={k:summary([f[k] for f in records]) for k in ['raf','work','sim','rapier','render']},
             commonFrameCount=133,byFrameIndex85=common,packetSHA256=sha(encode(data)))
file=D/'entry.json';packet=D/'frames.json.zlib.b64'
assert len(sys.argv) in [1,2,3]
if len(sys.argv)==3:
 h=extract(Path(sys.argv[2]));h['summary']=check(h)
 packet.write_bytes(base64.encodebytes(zlib.compress(encode(h.pop('data')),9)))
 save(file.name,h)
h=read(file);h['data']=json.loads(zlib.decompress(base64.b64decode(packet.read_bytes())))
assert check(h)==h['summary']
print(h['summary'])
print('Production prefix only',h['last']['step'],h['last']['phase'],'return, stand and close NOT RUN')
