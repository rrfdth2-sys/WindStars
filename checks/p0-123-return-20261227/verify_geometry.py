"""Read only the authorized local rig logs and emit aggregate, non-map evidence."""
from pathlib import Path
import math,json,sys,hashlib
assert __debug__
def j(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(v):return sha(json.dumps(v,separators=(',',':'),sort_keys=True).encode())
def check(a,b,r,face,tally):
 assert a['mode']=='A' and b['mode']=='B' and r['mode']=='off'
 assert a['sha']==b['sha']==r['sha']==face['sha']==tally['asset']
 for k in ['stock','spans','samples','rail','support','shell','bad']:assert r[k]==a[k],k
 assert b['stock']==face['stock'] and b['spans']==face['spans']
 u=a['stock'];v=b['stock'];assert a['travel']==b['travel']
 for k in ['draw','visualTri','visual','heads','steel','caps','cut','seams','steelChecks','grant']:assert u[k]==v[k]
 assert [u[k] for k in ['draw','visualTri','heads','caps','cut','seams','steelChecks','grant']]==[6439,79908,1546,22,445,29,464,False]
 assert u['actual']==6439 and u['tri']==79908 and v['actual']==3421 and v['tri']==50420
 assert v['proxy']==319 and v['newTri']==10556 and v['oldTri']==39864
 assert u['actual']-v['actual']==tally['eligible']-v['proxy']==3018 and u['tri']-v['tri']==29488
 assert b['rail']==a['rail'] and a['shell']==b['shell'] and not a['bad'] and not b['bad']
 assert b['rail']['caps']==22 and not b['rail']['unexpected'] and b['rail']['wheel']==14816 and b['rail']['maxM']<=.024
 assert b['outer']['requests']==13348 and not b['outer']['miss'] and b['outer']['maxDeviation']<.013
 f=face['faces'].copy()
 assert f.pop('roleTotal')==tally['eligibleRoles']
 f.pop('rawFloorEmpty',None)
 assert f['direct']==f['outerRays']==13348 and not f['miss'] and f['closed']==319 and f['paired']==201
 assert f['ringCount']*8+4*f['closed']==v['newTri']
 assert f['ringWorstY']<=.004 and f['ringWorstXZ']<=.012 and f['maxExtension']<=.0031
 assert f['edgeSamples']==1980 and f['footCasts']==660 and not f['footMissing'] and not f['edgeEmpty'] and not f['flanksEmpty'] and f['worstGap']<.001
 assert len(a['samples'])==len(b['samples'])==24100
 assert [i for i,x in enumerate(a['samples']) if not x]==[16240,16241,16242,16244]
 assert all(x and x[1]>.97 for x in b['samples'])
 error=max(abs(x[0]-y[0]) for x,y in zip(a['samples'],b['samples']) if x)
 assert error<.01
 # The spans measure complete owner sections. First/last prisms remain intact.
 spans=[q for q in b['spans'] if q[3]];assert len(spans)==19 and sum(x[3] for x in spans)==3337
 assert [(s[0],s[-1]) for s in b['spans']]==[(q['section'],q['eligible']) for q in tally['bySection']]
 travel=b['travel'];steps=travel['steps'];events=travel['events']
 assert len(steps)==801 and all(x[0]==i+1 for i,x in enumerate(steps))
 assert min(x[2] for x in steps)==-2.55 and max(x[2] for x in steps)>3
 assert events[1][4]==events[4][4]=='BRAKE' and events[1][3]==events[4][3]==0 and events[1][2]>events[4][2]
 assert all(not x[5] for x in steps[:691]) and all(x[4]!='QUERY_FAULT' for x in steps)
 stop=travel['brake']
 assert stop['v']>1 and stop['speed']==0 and stop['hit']=='fixture' and stop['reason']=='OBSTACLE'
 assert 0<=stop['stop']-stop['at']<.10 and steps[-1][1]==stop['stop']
 drive={k:travel[k] for k in ['reads','wheel','sw','overlap']}
 drive.update(ticks=len(steps),forwardM=events[1][2]-travel['start'],backM=events[1][2]-events[4][2],maxMps=max(x[2] for x in steps),minMps=min(x[2] for x in steps),brakeMps=stop['v'],obstructionTravelM=stop['stop']-stop['at'],stopMps=stop['speed'],sameTrace=digest(steps))
 walks=[]
 for x,y in zip(a['walk'],b['walk'],strict=True):
  for k in ['n','span','offset','side','speed']:assert x[k]==y[k]
  for q in (x,y):
   assert len(q['rows'])==q['n']==q['ground'] and not q['wall'] and not q['air']
   assert all(step[3] and not step[4] and step[5] for step in q['rows'])
   assert len(q['hits'])>=3 and abs(q['progress'])>7
  err=max(math.dist(s[:3],t[:3]) for s,t in zip(x['rows'],y['rows'],strict=True))
  assert err<.02
  walks.append(dict(steps=y['n'],ground=y['ground'],wall=y['wall'],air=y['air'],speed=y['speed'],offset=y['side'],progressM=[x['progress'],y['progress']],supports=[len(x['hits']),len(y['hits'])],maxDeltaM=err))
 assert sum(x['steps'] for x in walks)==521
 assert any('.fold-approach.deck.' in s for s in b['walk'][-1]['hits']) and any('.rock-span.deck.' in s for s in b['walk'][-1]['hits'])
 return dict(wholeSectionsM=sum(e-s for _,s,e,_ in spans),sections=spans,source=u,proposal=v,disabledRestores=True,sourceMissingPointRays=a['support']['holes'],support=b['support'],maxComparableFloorDeltaM=error,interfaces=f,steel=b['rail'],capOverlapDigest=digest(b['shell']),cart=drive,walk=walks)
if __name__=='__main__':
 d=Path(sys.argv[1]);a,b,r=[j(d/('geom-'+m+'.json')) for m in ('A','B','off')]
 f=j(d/'interfaces.json')
 t=j(Path(__file__).resolve().parent/'census.json')
 print(json.dumps(check(a,b,r,f,t),indent=2))
