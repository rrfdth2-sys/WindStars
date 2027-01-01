"""Read-only consistency check. Requires no player files, credentials, packages or hardware."""
import base64,hashlib,csv,json,io,lzma,sys
from pathlib import Path
from collections import Counter,defaultdict
if not __debug__:raise RuntimeError('Enable assertions')
z=Path(__file__).resolve().parent
sha=lambda x:hashlib.sha256(x).hexdigest()
read=lambda n:json.loads((z/n).read_bytes())
extra=json.loads(lzma.decompress(base64.b64decode((z/'tables.xz.b64').read_bytes())))
assert sorted(extra)==['aligned.csv','inside.csv','roles.csv']
def table(k):
 return list(csv.DictReader(io.StringIO(extra[k] if k in extra else (z/k).read_text())))
def at(t,k):
 return [r for r in t if r['site']==k]
def verify():
 identity=read('identity.json')
 assert identity['count']==878 and identity['source']=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
 rr=read('route.json');assert rr['pin']['observed']==identity['entry'].split()[-1]=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
 assert rr['plan']==rr['pin']['main']=='f0f692e4d82942f4a2c054827f15302ae0951a0a4b330f12e80ba9ad61f02413'
 frames=rr['frames'];assert len(frames)==16 and frames[-1]['steps']==97 and rr['quality']==2 and not rr['adaptive']
 assert rr['actions']==[['settings',6],['close',6],['down','KeyW',12],['up','KeyW',42],['map',48],['layer','L-1'],['windstars.base.strata.crystal',48],['down','KeyW',61],['up','KeyW',91]]
 for i,f in enumerate(frames,1):
  assert f['steps']==6*i+int(i>8)==f['restored']==f['window']['steps']
  assert f['layer']==('L0' if i<=8 else 'L-1') and f['rail']==[False,True,True,True,False,False]
  assert f['buffers']==[True,True]and f['grounded']and not f['window']['bypass']and f['resolution']==1 and f['quality']==2
  assert (f['bodies'],f['vehicles'],f['lifts'],f['bones'],f['clips'])==(627,5,2,65,28)
  assert [sum(a[i]for a in f['passes'].values())for i in [0,1]]==[f['renderer']['calls'],f['renderer']['triangles']]
 assert frames[1]['p'][2]-frames[6]['p'][2]>2 and frames[9]['p'][2]-frames[14]['p'][2]>2
 assert rr['result']['inv']==frames[-1]['fullIndexes']==20
 for i in rr['result']['indexReads']:assert i['forge']==7784 and i['registered']-i['on']==i['off']==5
 lineage=read('lineage.json')
 assert sum(lineage['matchByBinding'].values())==lineage['matched']==19351
 assert sum(lineage['handledSeparately'].values())+19351==19374
 assert len(table('bindings.csv'))==107
 groups=table('owners.csv');uses=table('uses.csv');roles=table('roles.csv')
 aggregate=table('counts.csv');summaries=read('screen.json')
 covers=table('inside.csv');links=table('aligned.csv');byCover=table('coverage.csv');byLink=table('adjacency.csv')
 leaders=table('pair-leaders.csv');unions=table('pair-union.csv');support=read('support.json')
 assert [s['step']for s in rr['result']['snapshots']]==[12,42,55,61,91]
 assert len(aggregate)==len(summaries)==len(unions)==len(support)==5
 for count,s,scan,union in zip(aggregate,rr['result']['snapshots'],summaries,unions):
  k=count['site'];assert k==s['site']==scan['site']==union['site']
  f=next(f for f in frames if f['stage']==k)
  assert f['steps']==s['step']and f['colliders']==s['registered']and f['active']==s['forgeActive']and f['masked']==s['masked']
  assert all(int(count[a])==s[b]for a,b in [('registered','registered'),('forge','forge'),('forgeActive','forgeActive'),('forgeOff','forgeOff'),('masked','masked'),('otherOff','elseOff'),('between','between'),('solverOn','on'),('potential','potential'),('contactPairs','contacts'),('solverRows','solverRows')])
  assert s['on']+s['masked']==s['between']==s['registered']-s['elseOff']-s['forgeOff']
  assert s['forgeActive']+s['forgeOff']==7784 and s['guard']==2
  assert sum(scan['pairTypes'].values())==s['potential']
  assert sum(scan['onByMotion'].values())==s['on']
  assert not any(scan['duplicate'][k]for k in ['allInstance','fixedInstance','fixedGeometry','smallRepeatedFacesets'])
  assert scan['scan']['testable']+sum(scan['scan']['excluded'].values())==scan['onByMotion']['fixed']
  for dataset in [groups,uses,roles]:
   tally=Counter()
   for x in at(dataset,k):
    assert sum(int(x[b])for b in ['on','masked','forgeOff','elseOff'])==int(x['reg'])
    tally.update({b:int(x[b])for b in ['reg','on','masked','forgeOff','elseOff','forgeActive','pairs','contactPairs','solverRows']})
   assert tally['reg']==s['registered']and all(tally[a]==s[a]for a in ['on','masked','forgeOff','elseOff','forgeActive'])
   assert tally['pairs']==2*s['potential']and tally['contactPairs']==2*s['contacts']and tally['solverRows']==2*s['solverRows']
  p=at(groups,k);n=sum(int(x['reg'])for x in p if x['owner']!='stream')
  assert n==19326
  for domain,motion,key in [('rail','fixed','railFixed'),('other','fixed','otherFixed'),('rail','kinematic','railKinematic'),('other','kinematic','otherKinematic'),('other','dynamic','otherDynamic')]:
   assert sum(int(x['on'])for x in p if x['domain']==domain and x['motion']==motion)==int(count[key])
  both=at(covers,k);assert len(both)==scan['scan']['insidePairs']
  assert len({x['child']for x in both})==scan['scan']['inside']
  assert len(at(links,k))==scan['scan']['alignedPairs']
  assert Counter((v['childRole'],v['parentRole'])for v in both)=={(v['child'],v['parent']):int(v['pairs'])for v in at(byCover,k)}
  assert Counter(v['role']for v in at(links,k))=={v['role']:int(v['edges'])for v in at(byLink,k)}
  homes=support[k]['houses'];assert homes['pairs']==homes['coincidentFaces']==8 and homes['positiveInterior']==0
  t=support[k]['transfer'];assert t['insideOn']==62 and t['marginM']['stringer'][0]==48 and t['marginM']['support'][0]==14
  assert t['uniquePairs']==t['fixedFixed']==374 and not (t['contacts']or t['solverRows']or t['withMoving'])
  assert t['slabCount']==7 and sum(t['spanLoads'])==62
  assert len(at(leaders,k))==int(union['meshes'])==15 and int(union['fixedFixed'])+int(union['withMoving'])==int(union['uniquePairs'])
  assert int(union['scenePairs'])==s['potential']and int(union['contactPairs'])==int(union['solverRows'])==0
  assert all(int(v['incident'])>=200 for v in at(leaders,k))
 assert len(set(a['transfer']['insideIdentity']for a in support.values()))==1
 print('PASS 878 counts and cross-tables | 16 callbacks, 97 fixed steps, 5 snapshots | product HOLD, A/B/A NOT RUN',file=sys.stderr)
if __name__=='__main__':
 verify()
 if len(sys.argv)==2:
  assert sys.argv[1]in extra
  sys.stdout.write(extra[sys.argv[1]])
