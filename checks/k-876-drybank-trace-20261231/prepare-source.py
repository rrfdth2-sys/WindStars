"""Single offline step from the delivered DryBank ZIP and this private supplement to Android source.
No Android build, package or device operation is implemented here.
"""
from rebase import *
from project import export,verify
from audit import audit
def prepare(dry,out):
 assert not out.exists()and not out.is_symlink() and out.parent.is_dir()
 assert dry.is_file()and h(dry)==DRY
 trace=here/'inputs/TraceSource.zip'
 assert h(trace)==TRACE
 assert inventory(here,'CONTENTS.sha256')>20
 root=read(here/'source.json')
 assert hashes(by(here/'candidate/android'))==root['rebase']['hostFiles']
 assert hashes(by(here/'candidate/overlay'))==root['rebase']['overlayFiles']
 audit(here/'samples')
 with tempfile.TemporaryDirectory(prefix='ws-trace-task-')as tmp:
  w=Path(tmp);stage=w/'stage'
  subprocess.run([sys.executable,'-B',here/'rebase.py',dry,trace,stage],check=True,cwd=w,env=env(w))
  assert not (stage/'diagnostic/native').exists()
  assert h(stage/'trace/kit/check-report.mjs')==h(here/'check-report.mjs')
  for group in ['android','overlay']:assert by(here/'candidate'/group)==by(stage/'trace/candidate'/group)
  expected=read(here/'project.json')
  ref=export(stage,w/'AndroidProject')
  assert ref==expected and h(dry)==DRY and h(trace)==TRACE
  out.mkdir(mode=0o700)
  shutil.copytree(w/'AndroidProject',out/'AndroidProject')
  proof=verify(out/'AndroidProject')
  assert proof==expected
  emit(out/'receipt.json',proof)
  assert h(out/'receipt.json')==h(here/'project.json')
 print('Verified fresh Android source project, 101 Web assets and 70 original assets.',ref['sha256Tree'])
 print('Source only. Android packaging, installation, device documents and FPS: NOT RUN.')
if __name__=='__main__':
 if len(sys.argv)!=3:raise SystemExit('python3 -B prepare-source.py ORIGINAL_DRYBANK_ZIP NEW_DIRECTORY')
 prepare(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).absolute())
