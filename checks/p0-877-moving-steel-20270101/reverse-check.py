import tempfile,subprocess,sys,json,os
from pathlib import Path
Z,H,A,B=map(Path,sys.argv[1:])
with tempfile.TemporaryDirectory(prefix="steel-check-")as d:
 p,q=Path(d)/'applied',Path(d)/'restored'
 for mode,i,o,ref in [('apply',A,p,B),('reverse',p,q,A)]:
  t=subprocess.run([sys.executable,'-B',Z/'source.py',mode,i,o],capture_output=True,check=True)
  subprocess.run(['diff','-rq','--exclude=node_modules',ref,o],check=True)
  (H/(mode+'.json')).open('xb').write(t.stdout)
  r=json.loads(t.stdout)
  print(mode,r['output'],r['files'],r['otherIdentical'],r['duplicateRefused'])
