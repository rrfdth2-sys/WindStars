"""Isolated, offline handoff refusal cases. Only disposable copies are mutated."""
from project import *
import runpy
def guarded(label,action,passed):
 try:action()
 except AssertionError:passed.append(label);return
 raise RuntimeError('unexpected acceptance of '+label)
def test(project,previous):
 ref=read(here/'project.json')
 assert verify(project)==ref and h(previous)==TRACE
 prepare=runpy.run_path(str(here/'prepare-source.py'))['prepare']
 passed=[]
 with tempfile.TemporaryDirectory(prefix='ws-drybank-guards-') as temp:
  w=Path(temp)
  out=w/'will-not-be-created'
  guarded('trace supplement supplied as base',lambda:prepare(previous,out),passed)
  assert not out.exists()
  src=w/'copy';shutil.copytree(project,src)
  assert verify(src)==ref
  guarded('existing output directory',lambda:prepare(previous,src),passed)
  guarded('existing project',lambda:export(w,src),passed)
  def refuse(label,name,edit):
   p=src/safe(name);original=p.read_bytes()
   data=edit(original)
   assert data!=original
   p.write_bytes(data)
   guarded(label,lambda:verify(src),passed)
   p.write_bytes(original)
  refuse('package reuse','app/build.gradle',lambda b:b.replace(ID.encode(),b'art.windstars.cloudbrook876.trace1'))
  refuse('old recorder',JAVA+'FrameTransfer.java',lambda b:b.replace(b'D876-A01',b'C876-A01'))
  refuse('QA marker in entry',FILES+'index.html',lambda b:b+b'<!-- CPUOnly -->')
  refuse('public asset differs',FILES+'THREE-LICENSE.txt',lambda b:b+b'\n')
  refuse('allowBackup enabled',APP+'AndroidManifest.xml',lambda b:b.replace(b'android:allowBackup="false"',b'android:allowBackup="true"'))
  assert verify(src)==ref
  put(src/(FILES+'unexpected.js'),b'')
  guarded('extra asset',lambda:verify(src),passed)
 assert verify(project)==ref and h(previous)==TRACE
 print(json.dumps(dict(refusals=passed,untouchedProject=ref['sha256Tree'],noDevice=True),indent=1,sort_keys=True))
if __name__=='__main__':
 assert len(sys.argv)==3
 test(*[Path(s).resolve() for s in sys.argv[1:]])
