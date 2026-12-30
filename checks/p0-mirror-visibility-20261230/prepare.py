"""Read only the pinned 437291b files and previous camera records. Stage a visibility observer privately."""
import os,hashlib,json,re,subprocess,shutil,sys
from pathlib import Path
assert __debug__
os.umask(0o077)
mobile,fixture,route,prev,prior,out=map(lambda k:Path(k).resolve(),sys.argv[1:])
root=mobile/'coach'
here=Path(__file__).resolve().parent
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def expect(f,h):
 assert sha(f)==h,f.name
 return json.loads(f.read_bytes())
def tree():
 fs=sorted((p.relative_to(root).as_posix(),p)for item in root.iterdir()if item.name!='node_modules'for p in ([item]if item.is_file()else item.rglob('*'))if p.is_file())
 h=hashlib.sha256()
 for n,p in fs:
  assert not p.is_symlink()
  h.update(n.encode()+b'\0'+p.read_bytes()+b'\0')
 assert len(fs)==861 and h.hexdigest()=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
 return h.hexdigest()
program=tree()
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=mobile/'web1/runner',text=True).strip()=='OK 101 9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
prefix=(fixture/'prefix').read_text()
norm=re.sub(r'const base=\{.*?\},\{web,disk,flora\}=base;','const base=!HERE!,{web,disk,flora}=base;',prefix)
assert hashlib.sha256(norm.encode()).hexdigest()=='fb2af988ed505df30c0c9c15e63c6d76b9691ea7e52f5441cb946c39d5b951a2'
assert 'VITE_WS_PRIVATE_K_'not in prefix and 'new (await mod("world/world")).WorldCore(' in prefix
paths=json.loads(re.search(r'const base=(\{.*?\}),\{web,disk,flora\}=base;',prefix)[1])
assert Path(paths['web'])==mobile/'web1/runner/web'
assert sha(Path(paths['disk']))=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert sha(Path(paths['flora']))=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
assert sha(fixture/'bindings.ts')=='e0c75c4e2073d37857e3726fc6420da639f329f105ce23016ec4cfde49b44900'
assert sha(root/'src/nature.ts')=='5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86'
assert sha(prior/'probe.mjs')=='28e86f40d7e3cfb9460fd175ac0d3907a7930821b6760a0d4649b3df63fb3eda'
assert sha(prior/'pixels.py')=='bb7d5ea867d96f71bbf23c5ec69deb8815567004d3095dcbf1ebbb012186476f'
assert sha(prior/'pixels.json')=='8ad0bb84362cdae0dc9a08b809a9446b546102c76fc7e31a5886f1221cfc7b9a'
cameras=expect(route/'camera-private.json','e0f31be143a0b5cca6d75a3f597927f1dd3e3fc366bdaee44037d43e0cd2de9d')
frames=expect(route/'raw.json','ffd3e7dc8e19f1beedb94c9adf93988d026d3769997451604fb6d75f60a5f5c4')['frames']
views=expect(route/'poses-private.json','06192abebc751c8b29737277c0f30e082da6a8fb452fb4b05f95fb9ed554d163')
assert len(cameras)==len(frames)==182 and len(views)==12
orig=[]
for label,r,g in [('A1','c9a227d1f1c944240a3cd7422b9c30fa4e53363a0957af04d1b8819f3cca8587','4e356548555b199800ed9d397e37b3e35864a8f858af5599a0a2446d717def34'),
                  ('A2','e2bbc581a54c91f4b708444c66492f1ccb4483a32f39b8208ad79f592366e902','b9b9fb52737a9db8e3166461218b0bee378719a24412f08807c64e216f9b2f21')]:
 raw=expect(prev/label/'raw.json',r);audit=expect(prev/label/'audit.json',g)
 assert audit['arm']==label and raw['summary']['dest']and raw['summary']['layer']
 assert len(raw['rows'])==18
 orig.append(dict(dt=[v['dt']for v in raw['rows']],positions=[v['cam']for v in raw['rows'][16:]],actor=[v['actor']for v in raw['rows'][16:]],geo=[v['g']for v in audit['landing']]))
link=expect(root/'studio/examples/m02/ridge-tide-link.candidate.json','3ef3c4e70223d483f389a064224ad93f11b0d702b59cefde8617fc266ef3fa9e')
a=link['plan']
assert len(a['sections'])==8 and a['landingYs'][0]==link['g']['center'][1]
ys=[a['lowerY']]+[a['lowerY']+s['highM']for s in a['sections']]
assert abs(ys[-1]-a['landingYs'][1])<1e-8
shaft=dict(center=link['g']['center'],forward=link['g']['forward'],levels=ys)
main=(root/'src/main.ts').read_text()
assert main.index('    grass(camera.position.x')<main.index('    sky.reflect(')<main.index('    renderer.render(scene, camera)')
assert 'function jump(spot:Spot,look=0,tilt=.115)' in main and 'camera.position.y > 0 &&' in main
assert 'hypot(camera.position.x, camera.position.z) < 163,' in main
assert 'yaw += dx * 0.005' in main and 'pitch + dy * 0.004' in main
assert 'renderer.shadowMap.type = T.PCFSoftShadowMap' in main
assert 'renderer.shadowMap.enabled = quality > 0' in main
assert 'this.castShadow = false;'in (root/'node_modules/three/src/core/Object3D.js').read_text()
assert 'object.castShadow || ( object.receiveShadow && type === VSMShadowMap )'in (root/'node_modules/three/src/renderers/webgl/WebGLShadowMap.js').read_text()
assert 'if ( ! object.frustumCulled || _frustum.intersectsObject( object ) )'in (root/'node_modules/three/src/renderers/WebGLRenderer.js').read_text()
pins=['index.html','src/main.ts','src/nature.ts','src/land.ts','src/sky.ts','src/effects.ts','src/render.ts','src/world/strata.ts','src/world/cliff-tufts.ts','src/world/p0-warm59.ts','src/world/p0-terrain59.ts','src/scatter-trial.ts','src/cartography/m02-mirror-lake-entry.ts','src/cartography/water/bank-roots.ts','src/cartography/m02-cabin-camera.local.ts','studio/examples/m02/ridge-tide-link.candidate.json']
pins+=['node_modules/three/src/'+k+'.js'for k in ['core/Object3D','math/Frustum','renderers/WebGLRenderer','renderers/webgl/WebGLShadowMap','renderers/webgl/WebGLRenderLists']]
if not out.exists():out.mkdir()
(out/'pixels').mkdir(exist_ok=True)
if not (out/'node_modules').exists():(out/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
shutil.copyfile(fixture/'bindings.ts',out/'bindings.ts')
(out/'inputs.json').write_text(json.dumps(dict(cameras=cameras,geo=[r['geo']['g']for r in frames],views=views,orig=orig,shaft=shaft)))
(out/'source.json').write_text(json.dumps(dict(source='437291b92faa19561ae6b32c5e95fe442f11acd1',files=861,program=program,assets=101,pins={k:sha(root/k)for k in pins},cases=['original A1 and A2 landing positions and dt','182 original recorded surface camera transforms','parameterized mouth, shaft, tilt and turn checks'],baseline='63eadc3fb9169efa7d822174d474b95ac0bbec77'),indent=2)+'\n')
(out/'observe.mjs').write_text(prefix+'\n'+(here/'boundary.mjs').read_text()+'\n'+(here/'observe.mjs').read_text())
subprocess.run(['node','--check',out/'observe.mjs'],check=True)
print('Inputs and source verified. No gameplay patch.')
