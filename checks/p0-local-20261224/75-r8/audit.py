"""Independent evidence audit. The game and player files are not needed."""
from pathlib import Path
from hashlib import sha256
import json,subprocess,sys
import timing,index,contact
assert __debug__
here=Path(__file__).resolve().parent
read=timing.read
h=lambda f:sha256((here/f).read_bytes()).hexdigest()
def web():
 a,b=read('entry-A1.json'),read('entry-B1.json')
 assert h('entry-A1.json')=='67dfb1c57f74e4d2217ee667bb749f64fc48f7077d7a99617746699e92a72517'
 assert a['version']=='69' and b['version']=='75' and a['finish']<b['start']
 assert b['driverSource']==read('stage.json')['dash'] and b['launcher']==read('stage.json')['launcherSHA']
 for r,profile in [(a,'off'),(b,'on')]:
  assert read(profile+'.json')['manifest']['sha256']==r['web']
  assert r['entry']=='https://appassets.androidplatform.net/index.html' and r['offline'] and r['legacyAbsent']
  assert r['quality']==2 and r['size']==[480,300] and r['dpr']==1 and r['pins']==2 and r['forge']==52211
  assert r['assets']==88 and not r['errors'] and not r['fallback'] and 'SwiftShader' in r['engine']
  assert r['closed'] and len(r['rows'])==20 and r['bones']==65 and r['clips']==28
  assert [x['active'] for x in r['rows'][8:11]]==[106,1181,2119]
 assert a['segments']==b['segments']
 for x,y in zip(a['rows'],b['rows'],strict=True):
  for key in 'label i steps solves simulated masked active scan full reads programs added draw tri ground anim action metres rise'.split():
   assert x[key]==y[key],key
  assert x['draw']>0 and x['tri']>0 and x['solves']==x['steps']==6
  assert x['parts']-y['parts']==x['bodies']-y['bodies']==788 and x['reused']-y['reused']==788*6
 return [a['rows'][0]['parts'],b['rows'][0]['parts']]
def run():
 manifest={s.split('  ',1)[1]:s.split('  ',1)[0] for s in (here/'SHA256SUMS').read_text().splitlines()}
 assert set(manifest)=={f.name for f in here.iterdir() if f.is_file() and f.name!='SHA256SUMS'}
 for file,sha in manifest.items():assert h(file)==sha,file
 a,b,s=map(read,['off.json','on.json','stage.json'])
 assert a['manifest']['sha256']==s['base'] and b['manifest']['sha256']==s['build'] and s['verified']
 assert a['sameWebBytesByName']==100 and a['completeRollback'] and a['buildSource']==b['restoredSHA']
 assert a['flags']==34 and b['flags']==35 and b['on75'] and not a['on75']
 g=read('geometry.json')
 for arm,z in [('A',a),('B',b)]:
  assert z['sourceCount']==849 and z['sameFixed']==70 and z['unchangedInputs'] and z['forwardAndInverse']
  assert z['patch']==h('profile-on-69.patch') and z['bytes']==(here/'profile-on-69.patch').stat().st_size
  assert z['buildSource']==g[arm]['source'] and z['baseCommit']=='f9ce431b961a466cb44cfa655973a391966fcc55'
 assert contact.check(g)==read('contact.json') and index.validate(read('index.json'))
 t=json.loads(json.dumps(timing.run()));assert t==read('timing.json') and t['decision']=='HOLD'
 tests=json.loads(subprocess.check_output([sys.executable,'-B',here/'negatives.py']))
 assert tests==read('negatives.json') and tests['rejected']==16
 print(json.dumps(dict(files=len(manifest),web=web(),removed=read('contact.json')['removed'],steps=t['totalSteps'],decision=t['decision'],negatives=tests['rejected'])))
if __name__=='__main__':run()
