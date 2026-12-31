"""Create the private source supplement only. No game tree, web bundle, package, SDK or personal data.
python3 -B bundle.py UPSTREAM_TRACE_SOURCE_ZIP STAGE LANDING_SAMPLES NEW_SOURCE_ZIP
"""
from rebase import *
from audit import audit
TITLE='WindStars-K876-DryBank-Android-Trace-Source-HOLD-20261231'
PUBLIC="""README.zh-CN.md REPLAY.zh-CN.md RejectPrior.java assets.json audit.json audit.py bridge.py build.json
bundle.py callbacks.json compiled.json compiled.mjs delta.json drybank.patch guards.json guards.py java.json
landings.mjs native.json negative.json prepare-source.py project.json project.py rebase.py route.json short.py
source.json ui.json wire.json""".split()
def rows(t):return ''.join(sha(b)+'  '+k+'\n' for k,b in sorted(t.items())).encode()
def permitted(k):
 f=safe(k)
 assert f.suffix.lower() in {'.java','.py','.json','.xml','.mjs','.patch','.md','.sha256','.zip'}
 assert len(k)<175 and '\n'not in k and '\r'not in k
def verify_table(t):
 src=read(here/'source.json')
 allowed=set(PUBLIC)|{'inputs/TraceSource.zip','samples/night-recess.json','samples/east-channel.json',
   'samples/route.json','check-report.mjs','CONTENTS.sha256'}
 for group,key in [('android','hostFiles'),('overlay','overlayFiles')]:
  for k,v in src['rebase'][key].items():
   f='candidate/'+group+'/'+k
   assert sha(t[f])==v
   allowed.add(f)
 assert set(t)==allowed and len(allowed)==len(PUBLIC)+14
 for k,b in t.items():
  permitted(k)
  if k=='inputs/TraceSource.zip':
   assert sha(b)==TRACE
   with zipfile.ZipFile(io.BytesIO(b))as z:
    assert len(z.namelist())==48 and z.testzip()is None
    for name in z.namelist():
     safe(name)
     assert not name.endswith(('.class','.jar','.so','.p12'))
  else:
   assert len(b)<180000 and b'\0'not in b and (b'lib'+b'file_')not in b and (b'/work'+b'space/')not in b
   b.decode('utf-8')
 assert t['samples/route.json']==t['route.json']
 assert sha(t['check-report.mjs'])=='4eb8453117f973d0a682e5f658be3272c7e500c8d9c6cdac2ddef179a906e67b'
 assert t['CONTENTS.sha256']==rows({k:v for k,v in t.items() if k!='CONTENTS.sha256'})
 for k in PUBLIC:assert t[k]==(here/k).read_bytes()
 for n in read(here/'route.json')['diagnostics']:
  assert sha(t['samples/'+n['slug']+'.json'])==n['sha256']
def build(up,stage,samples,out):
 assert h(up)==TRACE and out.name==TITLE+'.zip'and not out.exists()
 assert audit(samples)==read(here/'audit.json')
 for n in ('source.json','assets.json','build.json','native.json'):
  assert h(stage/n)==h(here/n)
 t={k:(here/k).read_bytes()for k in PUBLIC}
 t['inputs/TraceSource.zip']=up.read_bytes()
 for group in ('android','overlay'):
  prefix='candidate/'+group
  for k,v in by(stage/'trace'/prefix).items():t[prefix+'/'+k]=v
 t['check-report.mjs']=(stage/'trace/kit/check-report.mjs').read_bytes()
 for file in ('night-recess.json','east-channel.json','route.json'):t['samples/'+file]=(samples/file).read_bytes()
 t['CONTENTS.sha256']=rows(t)
 verify_table(t)
 with zipfile.ZipFile(out,'x')as z:
  for k,b in sorted(t.items()):
   i=zipfile.ZipInfo(TITLE+'/'+k,(2026,12,31,0,0,0));i.create_system=3;i.external_attr=0o100600<<16
   z.writestr(i,b,compress_type=zipfile.ZIP_STORED if k.endswith('.zip')else zipfile.ZIP_DEFLATED,compresslevel=9)
 with zipfile.ZipFile(out)as z:
  assert z.testzip()is None and len(z.namelist())==len(t)
  assert all(z.read(TITLE+'/'+k)==v for k,v in t.items())
 return dict(name=out.name,sha256=h(out),bytes=out.stat().st_size,files=len(t),expanded=sum(map(len,t.values())),
  contents=sha(t['CONTENTS.sha256']),baseZip=DRY,embeddedTraceSourceZip=TRACE,source=ROOT,stockWeb=WEB,diagnosticWeb=read(here/'build.json')['observed'],
  androidSource=read(here/'project.json')['sha256Tree'],privateOnly=True,includesSdk=False,includesGameTree=False,apk=False)
if __name__=='__main__':
 assert len(sys.argv)==5
 print(json.dumps(build(*[Path(i).resolve()for i in sys.argv[1:]]),sort_keys=True,indent=1))
