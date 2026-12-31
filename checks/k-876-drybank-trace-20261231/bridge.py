"""Java source checks and offline message tests only. No Android resources, image or installation.
python3 -B bridge.py OUTPUT LOCATION_OF_SYNTHETIC_LANDING_RECORDS PLATFORM_JAR ECJ_JAR NEW_RESULTS
"""
from rebase import *
def main():
 stage,samples,platform,ecj,logs=[Path(k).resolve()for k in sys.argv[1:]]
 assert not logs.exists()
 assert h(platform)=='4566663c3876e022b4fa4ced8c8697c4ab1688267f090114fd92d027b32e619b'
 assert h(ecj)=='01f5a92ac19bb2b3bf85e295a68f2c73c264369109158b566ce9b490af982948'
 trace=stage/'trace';kit=trace/'kit';host=trace/'candidate';droid=host/'android'
 source=read(stage/'source.json')
 assert source==read(here/'source.json') and source['rebase']['newHost']==dig(by(droid))
 assert source['rebase']['newOverlay']==dig(by(host/'overlay'))
 assert manifest(by(stage/'diagnostic/build/web'))==read(here/'build.json')['observed']
 assert h(stage/'diagnostic/build/web/assets/index-Dwu4ngRO.js')=='c7cf9237945a9106c458d570aaa03cf91b81f0546a20fe88c44ff624d9c858ed'
 for name,(_,hv)in read(here/'delta.json').items():assert h(trace/name)==hv
 route=read(samples/'route.json')
 assert route['source']==ROOT and route['native']==read(here/'native.json')['observed'] and route['raw']==WEB
 assert [i['slug'] for i in route['diagnostics']]==['night-recess','east-channel']
 for note in route['diagnostics']:
  f=samples/(note['slug']+'.json')
  assert h(f)==note['sha256'] and f.stat().st_size==note['bytes']
 logs.mkdir(mode=0o700)
 with tempfile.TemporaryDirectory(prefix='ws-dry-bridge-')as path:
  w=Path(path)
  cls=w/'classes';rig=w/'rig'
  def py(script,*args):return json.loads(call(w,sys.executable,'-B',kit/script,*args))
  compile=py('compile-check.py',host,platform,ecj,cls)
  assert compile['package']==ID and compile['version']==BUILD and compile['classes']==16 and not compile['apk']
  emit(logs/'java.json',compile)
  rig.mkdir()
  call(w,'java','-Xmx192m','-jar',ecj,'-1.8','-proc:none','-encoding','UTF-8','-classpath',cls,'-d',rig,kit/'PortRig.java',here/'RejectPrior.java')
  cp=os.pathsep.join(map(str,[rig,cls]))
  assert call(w,'java','-Xmx96m','-cp',cp,'art.windstars.realm.PortRig')=='contract-ok'
  identity={}
  for note in route['diagnostics']:
   f=samples/(note['slug']+'.json')
   actual=read(f)
   message=call(w,'java','-Xmx96m','-cp',cp,'art.windstars.realm.RejectPrior',f,actual['id'])
   assert message=='accepted current, rejected previous source, build, recorder, and wrong record id'
   identity[f.stem]=dict(body=h(f),current=True,previousSource=False,previousBuild=False,previousRecorder=False,mismatchedRecord=False)
  emit(logs/'negative.json',identity)
  call(w,'node',kit/'wire.mjs',cp,samples,logs/'wire.json')
  web=read(logs/'wire.json')
  assert len(web['results'])==2
  for note,q in zip(route['diagnostics'],web['results']):
   assert note['slug']==q['name'] and note['bytes']==q['bytes'] and note['sha256']==q['sha']
   assert q['javaByteEqual'] and q['replies'][-2:]==['picker','written']
   assert len(q['commands'])==1+(note['bytes']+24575)//24576
  # This contract is invariant even if another CPU changes the two document sizes.
  cb=py('callbacks.py',droid/'Game.java',cls,ecj,w/'mocks')
  assert cb==read(kit/'callbacks.json') and len(cb['checks'])==19
  emit(logs/'callbacks.json',cb)
  call(w,'node',kit/'ui.mjs',host/'overlay',logs/'ui.json')
  assert read(logs/'ui.json')==read(kit/'ui.json')
  compiled=json.loads(call(w,'node',here/'compiled.mjs',stage/'diagnostic/build/web',kit))
  assert compiled['matchingCases']==28 and compiled['noticesEqual']
  emit(logs/'compiled.json',compiled)
  assert not any(f.suffix in ('.apk','.dex','.aab')for f in w.rglob('*'))
  print('PASS on compiled web functions in UI fixture, Java class checks, mock platform callbacks and byte transfer only.')
if __name__=='__main__':main()
