"""Validate both modes against the recorded outputs. No alternate builds on failure."""
from prepare import *
import re, subprocess
root,off,on=map(lambda x:Path(x).resolve(),sys.argv[1:4])
def entries(p):
    return {str(k.relative_to(p)):k.read_bytes() for k in p.rglob('*') if k.is_file() and 'node_modules' not in k.parts}
def bundle(p):
    code=entries(p/'coach')
    items=entries(p/'runner/web')
    assert len(code)==849 and len(items)==100
    assert tree(code)=='433b67058b4fe7fd185d281794b5307542eb8ff782c6cef1549f3f7084cfe50b'
    inv=[dict(name=k,bytes=len(v),sha256=h(v)) for k,v in sorted(items.items())]
    assert json.dumps(inv,separators=(',',':')).encode()==(p/'manifest.json').read_bytes()
    assert read(p/'result.json')['source']==tree(code)
    return code,items
src=entries(root/'coach')
assert tree(src)==SRC and sha(root/'recipe.json')==RECIPE
a,x=bundle(off)
b,y=bundle(on)
assert a==b and set(src)==set(a)
changed=[k for k in sorted(a) if a[k]!=src[k]]
assert changed==['src/cartography/m02-speed-choice.ts','src/cartography/m02-world-ride.ts','tools/m02-unified-web.mjs']
assert sha(off/'manifest.json')==WEB
assert sha(on/'manifest.json')=='4056bc3b7dd841edbe46e3c5bf16a7adb9cea1ab195468c9de1fcfcef7634069'
assert sha(off/'runner/play.mjs')==LAUNCH and sha(on/'runner/play.mjs')=='fd7df2aba0a151cf6eec99a76c5775e3deb85143d10b5b3f32e0b7a977b137d2'
assert entries(off/'runner/runtime')==entries(on/'runner/runtime')==entries(root/'runtime')
def normalize(data):
    mapping={k:re.sub(r'-[a-zA-Z0-9_-]{8}\.js$','.js',k) for k in data}
    assert len(set(mapping.values()))==100
    result={}
    for k,v in data.items():
        if k.endswith(('.js','.html')):
            for old,new in mapping.items():
                if new!=old:v=v.replace(Path(old).name.encode(),Path(new).name.encode())
        result[mapping[k]]=v
    return result
nx,ny=normalize(x),normalize(y)
assert set(nx)==set(ny)
real=[k for k in nx if nx[k]!=ny[k]]
assert real==['assets/m02-dual-entry.js']
assert sum(v==x.get(k) for k,v in y.items())==86
for token in ('目标车速','m02SpeedPanel','制动停车'):
    assert not any(token.encode() in v for k,v in nx.items() if k.endswith('.js'))
    assert token.encode() in ny[real[0]]
assert sha(root/'inputs/field-habitat-v1/districts.json')==read(root/'resources.json')['field-habitat-v1/districts.json']['sha256']
cases=[]
for flag,coach,android,expect in [('bad',True,False,'Invalid rider speed option'),('1',False,False,'Private 69 Web only'),('1',True,True,'Private 69 Web only')]:
    env=dict(PATH=os.environ['PATH'],WS_M02_UNIFIED_RIDER_SPEED=flag)
    if coach:env['VITE_WS_PRIVATE_M02_R8_COACH']='1'
    if android:env['WS_ANDROID_RAIL_PREVIEW']='yard'
    output=on/'must-not-build'
    args=['node','tools/m02-unified-web.mjs',root/'inputs/field-habitat-v1',root/'fixed/v01f/return-closed.json',
      root/'fixed/v01f/ridge-tide-site.json',root/'inputs/flora.json',output]
    p=subprocess.run(args,cwd=on/'coach',env=env,capture_output=True)
    assert p.returncode and expect in p.stderr.decode() and not output.exists(),p.stderr.decode()[:350]
    cases.append([flag,coach,android,expect])
print(json.dumps(dict(status='PASS',host=tree(src),bothModes=tree(a),changed=changed,originalFiles=849,identicalSourceFiles=846,
  equalRuntime=17,offWeb=WEB,onWeb=sha(on/'manifest.json'),byteIdentical=86,referencesOnly=13,contentChanges=real,
  addedBytes=len(ny[real[0]])-len(nx[real[0]]),rejectedAtBuild=cases),indent=2))
