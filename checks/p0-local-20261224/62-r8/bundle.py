"""Run the pinned R8-61 packer for the isolated high-quality S43 build in tmpfs."""
import hashlib, pathlib, subprocess, sys, os
assert __debug__ and len(sys.argv)==6, 'python3 bundle.py CHECKS57 CHECKS61 WORK62 NEW_STAGE NEW_ZIP'
checks,prior,work,stage,target=map(lambda p:pathlib.Path(p).resolve(),sys.argv[1:])
os.umask(0o077)
src=(prior/'package.py').read_bytes()
assert hashlib.sha256(src).hexdigest()=='50caf7a076b14397591692a12cac5c8a398bc8c4960d503c59c31d01d5f408e5'
body=src.decode()
def rep(a,b,n=1):
    global body
    assert body.count(a)==n,(a,body.count(a))
    body=body.replace(a,b)
rep('7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21','a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931')
rep('8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e','6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707')
body=body.replace('R8-61','R8-62')
rep('28047213','28050861',2)
rep("len(proof['allowList'])==31","len(proof['allowList'])==32 and proof['allowList']['VITE_WS_PRIVATE_P0_S43_62']=='1'")
rep("assert 'VITE_WS_PRIVATE_P0_WARM59'", "assert 'VITE_WS_PRIVATE_P0_STATIC_60' not in proof['allowList']\nassert 'VITE_WS_PRIVATE_P0_WARM59'")
rep('files=98','files=99')
rep('web.length,98','web.length,99')
rep('len(game)==98','len(game)==99')
rep("proof['files']==121","proof['files']==122")
rep("'==98'","'==99'")
rep("result['files']==121 and result['web']==98","result['files']==122 and result['web']==99")
rep('is_file()])==121','is_file()])==122')
rep("'OK 98 '","'OK 99 '")
rep('本版默认开启 58.1','本版在 R8-61 基础上启用 P0-62 道岔停靠复用，保留 58.1')
rep('保留 57.1 安装目录，两个版本各自存档。','保留 R8-61 原目录。两版各用独立存档，回退时关闭本包并打开原版。')
adapter=stage.with_suffix('.package.py')
with adapter.open('x') as f:f.write(body)
subprocess.run([sys.executable,adapter,checks,work,stage,target],check=True)
