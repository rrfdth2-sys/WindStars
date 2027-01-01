"""Bounded interface checks. Compiled A06 output and adapter code only. No Android packaging."""
from menu import edit,witness
from build import *
RIG_PINS={
 'ui.mjs':'0f557ecad698d2392fd0c15c4ffb8749f0069a9ee668650df45afea702c0abf7',
 'ui.json':'9aa731e9b12748e19b3b029434dd403629f8e719b8609e5c2a9b0c31c19dd28f',
 'PortRig.java':'d178f87b2e6e9a345e3a80c870d871965fc9f110a843f0d1fbd2ef8b2eac3898',
 'wire.mjs':'593c83782cf90f9a7e9adce12679c802b4cd897455a11c640bb81a59ec310f15'}
def document(t):
 return json.loads(t.stdout)
def qa(base,archive,rig,sdk,compiler,dst):
 assert h(sdk)=='4566663c3876e022b4fa4ced8c8697c4ab1688267f090114fd92d027b32e619b'
 assert h(compiler)=='01f5a92ac19bb2b3bf85e295a68f2c73c264369109158b566ce9b490af982948'
 for k,v in RIG_PINS.items():assert h(rig/k)==v
 assert not dst.exists()and dst.resolve()==dst
 report=load(base/'android.json')
 assert report==load(HERE/'android.json')
 app=base/'AndroidProject';web=app/ASSETS
 assert digest(tree(app))==report['projectTree'] and manifest(tree(web))==report['androidWeb']
 java=app/JAVA;tmp=dst/'work';proof=dst/'proof';tmp.mkdir(parents=True)
 assets=tmp/'fixtures';assets.mkdir();classes=tmp/'classes';classes.mkdir()
 def java8(*opts):
  run(tmp,'java','-Xmx160m','-jar',compiler,'-1.8','-proc:none','-encoding','UTF-8','-d',classes,*opts)
 java8('-bootclasspath',sdk,java/'Game.java',java/'FrameTransfer.java')
 original=tree(classes)
 assert len(original)==16 and all(k.endswith('.class') for k in original)
 save(proof/'java.json',dict(classes=len(original),bytecode=digest(original),api35=h(sdk),compiler=h(compiler),classOnly=True,gradle=False,apk=False))
 print('Android API 35 / ECJ: 16 classes, no resource link',flush=True)
 for name in ('check-report.mjs','read-trace.mjs'):put(tmp/name,(base/'android-kit/reader'/name).read_bytes())
 assert digest(tree(base/'android-kit/reader'))==report['reader']
 put(tmp/'android-port.mjs',(base/'android-kit/observer/android-port.mjs').read_bytes())
 original_ui=(rig/'ui.mjs').read_text()
 # Instrument only the mock DOM. Counter reads verify there is no target probe on idle frames.
 ui=edit(original_ui,[
  ('Object.assign(globalThis,{document:doc','let targetReads=0,uaReads=0;Object.assign(globalThis,{innerWidth:400,innerHeight:200,document:doc'),
  ('value:{userActivation:active','value:{get userAgent(){uaReads++;return "sentinel-secret Chrome/151.3.4.5 ignore-model"},userActivation:active'),
  ('getContext:()=>null','getContext:()=>({get drawingBufferWidth(){targetReads++;return 800},drawingBufferHeight:400})'),
  ('getPixelRatio:()=>1','getPixelRatio:()=>2'),('devicePixelRatio:1','devicePixelRatio:3'),
  ("tick();mark('idle default off',!d.running","tick();mark('idle default off',targetReads===0&&uaReads===0&&!d.running"),
  ("mark('one button complete',sample.status","mark('one button complete',targetReads===2&&uaReads===1&&sample.status")])
 put(tmp/'ui.mjs',ui.encode());put(tmp/'ui.json',(rig/'ui.json').read_bytes())
 source=witness(archive,'compiled.mjs','f653e93038e08325cd6f6435a84c3c10f49c3aa7edbbaf0965343827fe3e6e9a')
 source=edit(source,[('assets/index-CM-Uu2cM.js',report['entry']),
  ('cb70365d12a2bb8c5e959596f1511f0a4d9a8f391d3660bcacded28e8cbdc2e5',report['entrySHA']),
  ('function Xf()','function Kf()'),('723640','728787'),('737949','743645'),('726241','731388'),('726255','731402'),('const j2=Xf();','const j2=Kf();'),
  ('Qf as attachFrameRecorder','Zf as attachFrameRecorder'),('D876-A02',REC),
  ('906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95',SOURCE),
  ('19636','19374'),('   assert(!d.running&&!bridge.pending)','   assert(!d.running&&!bridge.pending&&targetReads===0&&uaReads===0)'),
  ('   export const result=raw.value',"""   assert.equal(targetReads,2);assert.equal(uaReads,1)
   assert(!raw.value.includes('sentinel-secret')&&!raw.value.includes('ignore-model'))
   assert.equal(j.support.chromiumMajor,151)
   assert.deepEqual(j.support.targetStart,{drawWidth:800,drawHeight:400,canvasWidth:800,canvasHeight:400,viewportCssWidth:400,viewportCssHeight:200,pixelRatio:2,dpr:3})
   assert.deepEqual(j.support.targetStart,j.support.targetEnd)
   export const result=raw.value""")])
 assert source.count('DryBank-876-P1-Driving')==2
 source=source.replace('DryBank-876-P1-Driving',LABEL).replace('A02','A06')
 put(tmp/'compiled.mjs',source.encode())
 ui_check=document(run(tmp,'node',tmp/'compiled.mjs',web,tmp,assets))
 assert ui_check['matchingCases']==28 and ui_check['noticesEqual'] and ui_check['input']==report['entrySHA']
 assert [(q['kind'],q['frames'])for q in ui_check['samples']]==[('synthetic-manual',100),('synthetic-landing',4)]
 ui_check.update(testCases=load(tmp/'ui.json')['tests'],deviceEvidence=False,probe=dict(whenIdle=0,perWindow=2,rawUserAgentKept=False,
  chromeMajor=151,backingPixels=[800,400],cssPixels=[400,200],dpr=3,pixelRatio=2,allValuesSynthetic=True))
 save(proof/'compiled.json',ui_check)
 print('Exact compiled recorder and port checks passed; synthetic samples excluded from FPS',flush=True)
 put(tmp/'PortRig.java',(rig/'PortRig.java').read_bytes())
 put(tmp/'Reject.java',(HERE/'Reject.java').read_bytes())
 java8('-classpath',classes,tmp/'PortRig.java',tmp/'Reject.java')
 assert all(h(classes/k)==sha(v)for k,v in original.items())
 wire=edit((rig/'wire.mjs').read_text(),[
  ("['night-recess','east-channel']","['synthetic-manual','synthetic-landing']"),
  ("assert(j.reason==='travel'&&j.status==='manual'&&!audit.review.length&&j.recorder==='D876-A01')",
   """assert(!audit.review.length&&j.recorder==='D877-A06'&&j.frames.every(r=>r.region==='SYNTHETIC_FIXTURE'))
 if(name==='synthetic-manual')assert(j.reason==='manual'&&j.status==='complete'&&audit.completeWindow&&j.frames.length===100)
 else assert(j.reason==='travel'&&j.status==='manual'&&!audit.completeWindow&&j.frames.length===4&&audit.landing.length===1)""")])
 put(tmp/'wire.mjs',wire.encode())
 run(tmp,'node',tmp/'wire.mjs',classes,assets,proof/'wire.json')
 send=load(proof/'wire.json')['results']
 assert len(send)==2 and [len(i['commands'])-1 for i in send]==[5,1]
 for item,original in zip(send,ui_check['samples']):
  assert item['javaByteEqual']and item['sha']==original['sha256']and item['bytes']==original['bytes']
  assert item['replies'][-2:]==['picker','written']
 invalid=document(run(tmp,'java','-Xmx96m','-cp',classes,'art.windstars.realm.Reject',assets/'synthetic-landing.json'))
 assert invalid==dict(ok=True,foreignRecorder=True,foreignSource=True,foreignBuild=True,wrongWindow=True,wrongRecordID=True)
 save(proof/'refused.json',invalid)
 put(tmp/'metrics.mjs',(HERE/'windows.mjs').read_bytes())
 measures=document(run(tmp,'node',tmp/'metrics.mjs',assets))
 assert measures['fixtureExcluded']and measures['noDeviceFPS']
 save(proof/'windows.json',measures)
 print('5 + 1 blocks identical; foreign identities refused, no measured hardware rate',flush=True)
 assert digest(tree(app))==report['projectTree']
if __name__=='__main__':qa(*(Path(p).resolve()for p in sys.argv[1:]))
