"""DryBank read-only land survey. Evaluates original terrain modules offline, without a game, WebGL or save."""
import hashlib,json,sys,subprocess,io,zipfile
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
def sha(x):return hashlib.sha256(x).hexdigest()
archive=Path(sys.argv[1])
assert sha(archive.read_bytes())=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
def inner(n):
 return zipfile.ZipFile(io.BytesIO(z.read(next(k for k in z.namelist()if k.endswith('/Recovery/'+n)))))
with zipfile.ZipFile(archive)as z,inner('DryBank-Inputs.zip')as src,inner('Offline-Inputs.zip')as off:
 prefix='candidate/coach/'
 code={k[len(prefix):]:src.read(k).decode() for k in src.namelist() if k.startswith(prefix+'src/') and k.endswith(('.ts','.json'))}
 flags=json.loads(src.read('candidate/flags.json'))
 for k,p in [('districts','field-habitat-v1/districts'),('surface-flora-compiled','flora')]:
  code['src/cartography/'+k+'.json']=off.read('base/inputs/'+p+'.json').decode()
verify=['src/cartography/water/field.ts','src/main.ts','src/land.ts','src/game.ts','src/physics.ts','src/world/plots.json','src/world/scenery.ts','src/art.ts','src/traversal/host.ts','src/traversal/config.ts','src/traversal/flight.ts','src/traversal/traversal.ts','src/cartography/districts.json','src/cartography/surface-flora-compiled.json']
assert '["风语草原", 0, 115]' in code['src/land.ts']
assert 'this.warp(0, ground(0, 115), 115, 0)' in code['src/game.ts']
assert 'yaw = 0,' in code['src/main.ts'] and 'key("KeyW")-key("KeyS")+stickY' in code['src/main.ts']
assert 'x*sin(heading)-z*cos(heading)' in code['src/main.ts']
assert 'speed:17,boostSpeed:17,verticalSpeed:11,diveSpeed:17,accelTau:0.24,maxAccel:46' in code['src/game.ts']
assert 'brakeTau: 0.55' in code['src/traversal/config.ts']
assert 'C.capsule(0.56, 0.3)' in code['src/physics.ts']
assert '.34*s,Y,Y+5*s' in code['src/world/scenery.ts'] and 's*.8,y-1,y+s*.78' in code['src/world/scenery.ts']
bootstrap=r"""
const fs=require('node:fs'),p=require('node:path'),root=p.resolve(process.argv[1])
const es=require(p.join(root,'esbuild')),three=require(p.join(root,'three'))
const {code,flags}=JSON.parse(fs.readFileSync(0,'utf8'))
const modules=new Set()
const environment={...flags,PROD:true,DEV:false,VITE_WS_M02_DUAL:"1",VITE_WS_M02_WORLD:"1",VITE_WS_M02_UNIFIED:"1"}
const adapter={name:'readonly',setup(builder){
 builder.onResolve({filter:/.*/},args=>{
  if(args.path==='three')return {path:'three',external:true}
  if(!args.importer)return {path:'src/land.ts',namespace:'survey'}
  const file=p.posix.join(p.posix.dirname(args.importer),args.path)
  const path=[file,file+'.ts',file+'/index.ts'].find(n=>Object.hasOwn(code,n))
  if(!path)throw Error('missing '+file)
  return {path,namespace:'survey'}
 })
 builder.onLoad({filter:/.*/,namespace:'survey'},args=>{
  modules.add(args.path);return {contents:code[args.path],loader:args.path.endsWith('.json')?'json':'ts'}
 })
}}
es.build({entryPoints:['src/land.ts'],format:'cjs',platform:'node',bundle:true,write:false,plugins:[adapter],
 define:{'import.meta.env':JSON.stringify(environment),__WS_PRIVATE_CREEK__:'true'}}).then(r=>{
 const mod={exports:{}}
 const load=n=>{if(n==='three')return three;throw Error(n)}
 const origin={origin:'https://appassets.androidplatform.net',pathname:'/index.html',hash:'',search:''}
 new Function('module','exports','require','location',r.outputFiles[0].text)(mod,mod.exports,load,origin)
 const {height,area}=mod.exports
 const grid=[]
 for(let z=70;z<=117;z++){
  const h=[]
  for(let x=-5;x<=5;x++){const y=height(x,z);if(!Number.isFinite(y))throw Error('bad survey');h.push(+y.toFixed(5))}
  grid.push([z,...h])
 }
 console.log(JSON.stringify({esbuild:es.version,three:three.REVISION,units:[...modules].sort(),grid}))
})
"""
out=json.loads(subprocess.check_output(['node','-e',bootstrap,sys.argv[2]],input=json.dumps(dict(code=code,flags=flags)).encode()))
assert out['three']=='180'
plots=json.loads(code['src/world/plots.json'])
near=[]
for k in ['plants','stones']:
 for x,z,scale,*_ in plots[k]:
  if abs(x)<10 and 68<z<120:
   near.append([k,x,z,round(scale*(.34 if k=='plants'else .8),5)])
assert set(row[0]for row in out['grid'])==set(range(70,118))
def box(a,b,w):
 values=[y for z,*v in out['grid'] if a<=z<=b for y in v[5-w:6+w]]
 return dict(x=[-w,w],z=[a,b],minY=min(values),maxY=max(values))
route=box(78,116,3)
touchdown=box(78,97,3)
assert route['minY']>3 and abs(out['grid'][45][6]-18.28)<.03
for _,x,z,r in near:
 assert abs(x)-r>3.3 or z+r<77.7
water=json.loads(code['src/cartography/water/network.json'])
surface=[b for b in water['bodies'] if b['layer']=='L0']
assert {b['id']for b in surface}=={'moon-lake','ravine'}
assert {p[1]for b in surface for p in b['points']}=={0}
print(json.dumps(dict(stage='preflight only, land.height before railway-specific installers, not proof of contact or arbitrary clearance',gridColumns=['z']+list(range(-5,6)),route=route,touchdown=touchdown,surfaceL0=[b['id']for b in surface],baseWaterY=0,inputSHA={p:sha(code[p].encode())for p in sorted(set(verify+out.pop('units')))},plotProxiesNear=near,**out),indent=1))
