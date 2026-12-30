"""Deterministic source delta only. Verify from the extracted package before delivery."""
import json, tempfile, sys, hashlib, subprocess, zipfile, os
from pathlib import Path
from recover import ROOT,config,patch,sha
if not __debug__: raise SystemExit('do not use -O')
os.umask(0o077)
dest=Path(sys.argv[1]).resolve()
assert not dest.exists() and not dest.is_relative_to(ROOT)
m,art=config()
files={k:(ROOT/k).read_bytes()for k in ['README.zh-CN.md','recover.py','verify.py','assets.json','plan.json','evidence.json']}
files.update({s['patch']:patch(s).read_bytes()for s in m['stages'][1:]})
assert len(files)==9 and not any(k.endswith(('.apk','.glb','.js','.ts','.exe','.cmd')) for k in files)
files['SHA256SUMS']=(''.join(sha(b)+'  '+k+'\n' for k,b in sorted(files.items()))).encode()
with zipfile.ZipFile(dest,'x')as z:
    for k,b in sorted(files.items()):
        info=zipfile.ZipInfo('WindStars-454818c-Delta-Only/'+k,(2026,12,30,0,0,0))
        info.external_attr=0o100644<<16
        z.writestr(info,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with tempfile.TemporaryDirectory()as d:
    with zipfile.ZipFile(dest)as z:
        assert z.testzip()is None and len(z.namelist())==10
        assert {k.split('/')[-1]:z.read(k)for k in z.namelist()}==files
        z.extractall(d)
    p=Path(d)/'WindStars-454818c-Delta-Only'
    for args in ([[],[str(Path(sys.argv[2]).resolve())]] if len(sys.argv)==3 else [[]]):
        result=subprocess.check_output([sys.executable,'-B',p/'verify.py',*args],cwd=p)
        assert json.loads(result)['newRollback']=='exact'
data=dict(filename=dest.name,sha256=sha(dest.read_bytes()),bytes=dest.stat().st_size,files=len(files),readback=True,verifiedWithOriginalAPK=len(sys.argv)==3,target=m['web']['manifest'],runnable=False,applicationBuild='NOT RUN')
print(json.dumps(data,ensure_ascii=False,indent=2))
