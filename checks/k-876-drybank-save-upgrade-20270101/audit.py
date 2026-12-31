"""Read the sanitized two-process receipt. Never load a game save."""
import hashlib,json,lzma,math,re,sys,os
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
path=Path(__file__).resolve().parent
def sha(s):return hashlib.sha256(s.encode() if isinstance(s,str)else s).hexdigest()
def raw(o):return json.dumps(o,separators=(',',':'),sort_keys=True,ensure_ascii=False).encode()
def length(a,b):return math.hypot(b[0]-a[0],b[2]-a[2])
def allowed():
 yield 'identity.json'
 for stage in ['earn','restart']:
  for name in ['start.json','end.json','steps.jsonl','gestures.jsonl','changes.jsonl','journal.jsonl','stores.jsonl','orders.jsonl']:
   yield stage+'/'+name
 yield 'restart/restore.jsonl'
def verify(f):
 assert set(f)==set(allowed())
 assert not re.search(rb'/(?:workspace|home|Users|tmp)/|libfile_[\w-]+|https?://|file://|-----BEGIN|[\w.-]+@[\w.-]+\.\w+|isolated-local\.json|\\?"saveSchemaVersion\\?":2',raw(f))
 identity=json.loads(f['identity.json'])
 assert identity['source']==['3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024','34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145']
 assert identity['items']==[870,876] and identity['checkedModules']==3234 and identity['flags']==57
 assert identity['launch']['seat']['web']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
 assert identity['launch']['drybank']['web']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
 assert identity['launch']['seat']['profile']!=identity['launch']['drybank']['profile']
 for item in identity['launch'].values():
  assert item['cli'] and item['fileCount']==120 and item['webCount']==101 and item['offeredImport'] and not item['saveReceiptHeader']
  assert item['art']=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
 assert all(identity[k] for k in ['readOnlyBeforeBoot','oldSnapshotUnchanged','distinctProcesses','archiveHashesStable'])
 assert not identity['realPlayerStorage'] and not identity['browser']
 before,after=identity['runs']
 assert before['bindings']==after['bindings'] and before['restore']==after['restore'] and before['confirm']==after['confirm']
 assert before['input']==None and before['output']==after['input']!=after['output']
 prefix=identity['namespace']
 assert prefix=='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
 masks={'v2':sha(prefix+'windstars.save.2'),'compatibility':sha(prefix+'wind-stars-v1')}
 oldMirror='d2d523f4e85929d6d6531a4987942bcd3e1ace12e4de71dbeadc3bd671083375'
 result={}
 for seq,proc in enumerate([before,after]):
  stage=proc['stage'];fresh=stage=='earn'
  assert stage==['earn','restart'][seq]
  def file(name):return f[stage+'/'+name]
  def stream(k):return [json.loads(l)for l in file(k+'.jsonl').splitlines()]
  a=json.loads(file('start.json'));b=json.loads(file('end.json'))
  step=stream('steps');moves=stream('gestures');orders=stream('orders');journal=stream('journal');writes=stream('stores')
  assert a['prefixHash']==sha(prefix) and a['fresh']==fresh and a['source']==proc['source']==b['source']==identity['source'][seq]
  assert proc['code']==0 and b['live'] and not b['buttons'] and not b['dialog'] and b['count']==1
  assert b['solves']==b['through']==proc['solves']==len(step) and b['hash']==sha(file('steps.jsonl'))==proc['stepHash']
  for n,r in enumerate(step,1):
   assert r['n']==n==r['solve']==r['restore'] and r['identity'] and r['bypass']==0
   assert r['cap'] and r['hp']==100 and r['layer']=='L0' and not any(r[k]for k in ['busy','mounted','calling','flight','glide','swim','keys'])
   assert r['guard']==[5,2] and r['buffers']==[1,1] and r['receiver']==[True]*5 and r['noPublic']
   assert r['active']==106+r['wake']-r['retire']
  assert [r[5]for r in moves]==['pointerdown','pointermove','pointerup']
  assert [o['kind'] for o in orders]==['hold','released','pagehide']
  assert orders[0]['n']==moves[0][0]==moves[1][0] and orders[1]['n']==moves[-1][0] and orders[1]['stick']==-1
  assert orders[-1]['n']==len(step)
  assert [j['kind']for j in journal]==(['natural-spawn','pickup','pagehide-saved']if fresh else['restored','pagehide-saved'])
  for j in journal:
   n=j['step']
   assert j['chain']==sha(''.join(file('steps.jsonl').splitlines(True)[:n]))
   assert j['live']['p']==step[n-1]['p'] and j['live']['cap'] and not j['live']['busy']
   assert j['live']['l']=='L0' and j['live']['hp']==100
   saved=j['saved'];slot=j['slot']
   assert saved['protected'] and saved['compatible'] and saved['writable'] and saved['quality']==2 and not saved['adaptive']
   assert slot['schema']==2 and slot['fields']['prefs']==saved['samePrefs'] and saved['data']==saved['slot']
   expected=int(j['kind']!='natural-spawn')
   assert j['found']==slot['counts']['stars']==expected
   assert slot['fields']['stars']==sha(raw(['windstars.base.star.001']if expected else[]))
   if expected:assert saved['legacy']==oldMirror and saved['oldBytes']==24
  first,last=journal[0],journal[-1]
  for j in [first,last]:
   assert j['live']['ground'] and not j['live']['air'] and not j['live']['wet'] and j['live']['v']<.1
  assert last['live']['p']==b['p']['p'] and last['saved']['main']==b['save']['main']
  assert abs(last['delta']-length(first['live']['p'],last['live']['p']))<1e-9
  assert last['delta']>(8 if fresh else .65)
  assert writes[0]['type']=='open' and writes[-1]['type']=='close'
  assert writes[-1]['file']['sha256']==proc['output'] and writes[-1]['slot']==last['slot']
  assert [r['n']for r in writes]==sorted(r['n']for r in writes)
  assert [r['pass']for r in writes]==[stage]*len(writes)
  assert len(writes[-1]['keys'])==2
  if fresh:assert not writes[0]['file'] and not writes[0]['keys'] and not writes[0]['slot']
  else:
   assert writes[0]['file']==oldEnd['file'] and writes[0]['keys']==oldEnd['keys'] and writes[0]['slot']==oldEnd['slot']
   assert writes[0]['file']['sha256']==proc['input']
   assert writes[1]['type']=='before-first-save' and writes[1]['n']==0
   assert all(writes[0][k]==writes[1][k] for k in ['keys','slot','file'])
  state={role:v for role,key,v in writes[0]['keys']}
  setops=[x for x in writes if x['type']=='setItem']
  for w in setops:
   k=w['role']
   assert w['key']==masks[k] and w['prior']==state.get(k) and w['after']
   state[k]=w['after']
  assert writes[-1]['keys']==[[k,masks[k],v] for k,v in state.items()]
  assert state['compatibility']=={'bytes':24,'sha256':oldMirror}
  assert state['v2']['sha256']==last['saved']['main'] and state['v2']['bytes']==last['saved']['primaryBytes']
  assert setops[-1]['n']==len(step) and setops[-1]['role']=='v2' and setops[-1]['after']==state['v2']
  assert setops[-1]['prior']==last['beforeHide']
  assert last['slot']['at']['region']==sha(last['live']['region']) and last['slot']['at']['layer']=='L0'
  segments=[length(y['p'],x['p'])for y,x in zip(step,step[1:])]
  assert max(segments)<.32
  assert not any(r['wet']or r['donor']for r in step)
  assert all(r['ground'] and not r['air'] and not r['wall']for r in step[-12:])
  if not fresh:assert all(r['ground'] and not r['air'] and not r['wall'] for r in step)
  assert all(not j['live']['wet'] for j in journal)
  rec=dict(solves=len(step),netM=round(last['delta'],4),horizontalM=round(sum(segments),4),
    largestHorizontalStep=round(max(segments),4),airSteps=sum(int(x['air']) for x in step),wallContacts=sum(int(x['wall'])for x in step),
    fromXYZ=first['live']['p'],toXYZ=last['live']['p'],groundAtRest=True,
    writes=[[x['n'],x['role'],x['after']['bytes']] for x in setops],exitMain=state['v2'],exitMirror=state['compatibility'],
    starCount=last['slot']['counts']['stars'],starsHash=last['slot']['fields']['stars'],hash=b['hash'])
  if fresh:
   oldEnd=writes[-1];out=last
   hit=journal[1]
   assert hit['notices']==last['notices']==['星光  +1'] and hit['gap']<1.8
   assert [x['role'] for x in setops if x['n']==hit['step']]==['v2','compatibility']
   assert moves[-1][0]==hit['step']
   assert length(first['live']['p'],[0,0,115])<.25
   rec.update(pickupStep=hit['step'],gapM=round(hit['gap'],4),notificationCount=1)
  else:
   r,=stream('restore')
   assert len(oldEnd['slot']['fields'])==11
   assert r['n']==0 and r['slot']==oldEnd['keys'][0][-1] and r['legacy']==oldEnd['keys'][1][-1]
   assert r['error']<=.25 and r['layer']=='L0' and abs(r['yaw']-out['live']['yaw'])<1e-6
   assert math.dist(out['live']['p'],r['p'])<=.25 and math.dist(out['live']['p'],first['live']['p'])<=.35
   assert last['notices']==[] and all(x['role']=='v2'for x in setops)
   keys=sorted(k for k,v in out['slot']['fields'].items() if last['slot']['fields'][k]!=v)
   assert 'position' in keys and set(keys)<=set(['position','clock'])
   assert all(x['slot']['counts']['stars']==1 for x in setops)
   assert last['saved']['main']!=out['saved']['main']
   rec.update(beforeFirstSaveExact=True,rawRestoredXYZ=r['p'],restoreErrorM=r['error'],settledGapM=math.dist(out['live']['p'],first['live']['p']),
     mirrorRewrites=0,changedAfterMove=keys,notificationCount=0)
  result[stage]=rec
 return dict(result='PASS CPU only: unedited profile from 454818c to DryBank 876 on shared original keys',
   stages=result,source=identity['source'],mode=identity['mode'],launcher=identity['launch'],webTransfer=identity['webTransfer'],
   scope=prefix,keys=masks,unchangedOldSnapshot=True,testProfileHash=before['output'],totalSteps=sum(x['solves']for x in result.values()),bypassed=0)
def main():
 if len(sys.argv)==3:
  d,dst=map(Path,sys.argv[1:])
  doc={n:(d/n).read_text()for n in allowed()}
  proof=verify(doc)
  packed=lzma.compress(raw(doc),preset=6)
  dst.mkdir(exist_ok=True,parents=True)
  (dst/'receipt.json.xz').write_bytes(packed)
  proof['receipt']=sha(packed)
  (dst/'result.json').write_text(json.dumps(proof,sort_keys=True,ensure_ascii=False,indent=1)+'\n')
 else:
  assert len(sys.argv)==1
  packed=(path/'cpu/receipt.json.xz').read_bytes()
  proof=verify(json.loads(lzma.decompress(packed)))
  proof['receipt']=sha(packed)
  assert proof==json.loads((path/'cpu/result.json').read_bytes())
 print(proof['result'],proof['totalSteps'],proof['receipt'])
if __name__=='__main__':main()
