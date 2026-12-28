"""Re-evaluate M02-63 faults on K and the isolated candidate, without running a game."""
import hashlib,json,sys,subprocess
from pathlib import Path
assert __debug__
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda p:json.loads(p.read_bytes())
def replay(m,k,j):
 pins={
 'controller.mjs':'362d1c69d7e1785b65b20487c08088f2702dc7123c1698c811c4b9a7899a5b66',
 'revoke63.mjs':'5b287a17e703d7e4c9bb54d59cffdbfacd0a5e89625098efaa88ae72fedb6601',
 'controller.json':'133cd699de5391248080353b27ae4d9161ccf2049a831a62a7f58537028db4a7',
 'revoke.json':'cc9c3ff60e19d2f893f9a44939563fd74c016d41f24eeddda74c77e2455c6ffc',
 'raw/events-001.jsonl':'10e91dedadba7076b77afee8b63222bbcaed81d792b6f6191bceefe9cf5fbb75',
 'raw/events-002.jsonl':'3f9a8c740841e5df60d0a867bd6cd22c36dec1cc6f5c0d7195bcaa332fbb96d1',
 'raw/run.json':'3fdce8ae763501a6895fe0a4c165b2312d3d7982b3acfe8432e4aa10c41fd02e'}
 for p,d in pins.items():assert sha((m/p).read_bytes())==d,p
 result={'scope':'isolated M02-63 assertions only, no world, original telemetry read only','input':pins}
 prior=read(m/'revoke.json')
 source='src/cartography/m02-world-ride.ts'
 version=read(j/'stage.json')['changed'][source]
 tick=None
 for idx,root in enumerate([k/'coach',j/'coach']):
  s=(root/source).read_bytes()
  assert sha(s)==version[idx]
  dispatch=s[s.index(b'  function tickTide(dt:number){'):s.index(b'  const callButton=callSite')]
  if tick is None:tick=dispatch
  assert len(tick)>1500 and tick==dispatch
  node=['node','--v8-pool-size=1']
  control=json.loads(subprocess.check_output(node+[m/'controller.mjs',root]))
  assert control==read(m/'controller.json')
  spec=(m/'revoke63.mjs').read_text()
  assert spec.count(prior['source'])==1
  spec=spec.replace(prior['source'],sha(s))
  if idx:
   anchor='    b.onclick=()=>{if(recall===highCall'
   assert spec.count(anchor)==1
   spec=spec.replace(anchor,anchor.replace('if(','if(('))
  revoke=json.loads(subprocess.check_output(node+['--input-type=module','-',root,m/'raw'],input=spec.encode()))
  assert revoke['checks']==prior['checks'] and len(revoke['checks'])==27
  result[['original','candidate'][idx]]=dict(source=sha(s),tickTide=sha(tick),controller=control['source'],
    counts={p:len(control[p]) for p in ['rejected','retained','arrest','braking']},
    controllerExact=True,selection=revoke['selection'],revokeExact=len(revoke['checks']))
 result['cases']=prior['checks']
 return result
if __name__=='__main__':print(json.dumps(replay(*(Path(x).resolve() for x in sys.argv[1:])),indent=1))
