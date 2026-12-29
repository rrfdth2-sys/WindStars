"""Read-only inspection against the pinned full Four source and retained OFF rebuild."""
import hashlib,json,sys
from pathlib import Path
from identity import BASE,SOURCE,MANIFEST,sha,digest,validate_runner
assert __debug__
base=[Path(x).resolve()for x in sys.argv[1:]]
assert len(base)==1
base=base[0]
j=lambda p:json.loads(p.read_bytes())
h=digest
def inventory(t):
    return {p.relative_to(t).as_posix():p.read_bytes()for k in t.iterdir()if k.name!='node_modules'
       for p in ([k]if k.is_file()else k.rglob('*'))if p.is_file()and not p.is_symlink()}
def tree(d):
    a=hashlib.sha256()
    for k,b in sorted(d.items()):a.update(k.encode()+b'\0'+b+b'\0')
    return a.hexdigest()
def pins(d):
    pf=json.loads(d['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
    assert all(sha(d[k])==v for k,v in pf['files'].items())
    return pf
raw=inventory(base/'coach')
assert tree(raw)==SOURCE and len(raw)==857 and len(pins(raw)['files'])==83
versions={'typescript':'5.9.3','three':'0.180.0','@types/three':'0.180.0','@dimforge/rapier3d-compat':'0.17.3',
          'vite':'6.4.6','esbuild':'0.25.12','playwright':'1.66.0','@napi-rs/canvas':'0.1.100'}
for name,v in versions.items():assert j(base/'coach/node_modules'/name/'package.json')['version']==v
flags=j(base/'flags.json')
assert len(flags)==40 and flags=={**pins(raw)['flags'],'VITE_WS_PRIVATE_P0_RAIL_127':'1','VITE_WS_PRIVATE_P0_TIDE_127K':'1'}

runner=validate_runner(base/'runner',MANIFEST)
assert len(runner)==101
paths=['src/world/p0-terrain59.ts','src/world/p0-return59.ts','src/world/scenery.ts','src/main.ts','src/sky.ts',
       'src/cartography/m02-transfer-native-fixture.ts','src/cartography/m02-forge-p054.local.ts',
       'studio/forge/p0-playable-forge.ts']
out={k:sha(raw[k]) for k in paths}
three=base/'coach/node_modules/three/src'
for k in ['renderers/WebGLRenderer.js','renderers/webgl/WebGLShadowMap.js','core/Object3D.js','math/Frustum.js','lights/LightShadow.js']:
    out['three/src/'+k]=digest(three/k)
def order(k,seq):
    s=k.read_text();p=0
    for mark in seq:
        p=s.index(mark,p)+len(mark)
order(three/'renderers/WebGLRenderer.js',['this.render = function','scene.updateMatrixWorld()','scene.onBeforeRender(',
     'currentRenderList.init()','projectObject( scene, camera','currentRenderList.finish()','currentRenderList.sort(',
     'shadowMap.render(', 'function projectObject(', 'object.visible === false','object.layers.test( camera.layers )',
     'object.isLOD','_frustum.intersectsSprite( object )','_frustum.intersectsObject( object )','projectObject( children[ i ]'])
order(three/'renderers/webgl/WebGLShadowMap.js',['shadow.getFrustum()','function renderObject(','object.visible === false',
     'object.layers.test( camera.layers )','object.castShadow','_frustum.intersectsObject( object )','renderer.renderBufferDirect('])
order(base/'coach/src/world/p0-terrain59.ts',['total!==52211','scene.onBeforeRender=function','f.setFromProjectionMatrix','screen.ready(c)',
     'cell.hidden=','pair[isMain?0:1].submit','group.select(','mesh.visible=false','mesh.visible=true'])
print(json.dumps(dict(base=BASE,files=len(raw),digest=tree(raw),flags=len(flags),pins=len(pins(raw)['files']),versions=versions,
    web=MANIFEST,verifiedWebFiles=len(runner),sources=out),indent=2))
