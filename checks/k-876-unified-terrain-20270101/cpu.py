"""Run one direct production CPU menu route, with the archived observer and fresh in-memory storage."""
import hashlib,io,json,sys,os,shutil,html.parser,subprocess
from pathlib import Path
if not __debug__:raise RuntimeError('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
base,app,libs,work=[Path(p).resolve()for p in sys.argv[1:]]
assert not work.exists() and work.parent.exists()
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def read(p):return json.loads(p.read_bytes())
def write(name,s):
 with (work/name).open('x')as fp:fp.write(s)
def sub(t,a,b):
 assert t.count(a)==1,a
 return t.replace(a,b)
pins={'env.mjs':'c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086','lists.mjs':'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb','host.py':'0637817062ac7033c36ecce90ae61fb3669b8329d6aaeb8dae9d8a3b4c61a5ff','boot.mjs':'dfe6b9c02036d91eeb355be2c6c63a0298d26770d2a4d7a1dbbfd7204f65c631','physical.mjs':'8e6b27d16e3c7f1e9a4d908ed39f5200af1364442d406d31960efdd8ded453a2','guard.mjs':'99520f9db316028a593db3a62adcb262fd667aeb97259d5201ee91b90e8c159a'}
assert all(h(base/n)==v for n,v in pins.items())
info=read(here/'build.json')
launch=read(here/'launcher.json')
assert info['manifest']==launch['web']=='0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56'
assert h(app/'play.mjs')==launch['launcher']
assert h(app/'web'/info['index'])==info['indexSHA']=='aa03347e807bd4dd7d4693b4d4e5ecfd74b9edc222cfdc4761737c16d09d550c'
assert h(app/'web/index.html')=='3809c2ed475b1e8702afd68deeaa236deee8def6e341a01f29fdb6e25fb6d07f'
work.mkdir(mode=0o700)
env=dict(PATH=os.environ['PATH'],HOME=str(work),TMPDIR=str(work),LANG='C.UTF-8',NODE_PATH=str(libs),GOMAXPROCS='1',NODE_ENV='production',UV_THREADPOOL_SIZE='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
def verify():
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+info['manifest']
verify()
(work/'web').symlink_to(app/'web',target_is_directory=True)
shutil.copyfile(base/'lists.mjs',work/'lists.mjs')
adapter=(base/'env.mjs').read_text()
assert info['css']=='assets/index-DEWQLl1Z.css'and h(app/'web'/info['css'])==info['cssSHA']
adapter=sub(adapter,'assets/index-7VF0IE2q.css',info['css'])
adapter=sub(adapter,"const root=join(dir,'web'),","const root=resolve(process.argv[6],'web'),")
write('env.mjs',adapter)
assert (work/'web').resolve()==(app/'web').resolve()
# Parse the actual integrated index. The normalized control is separate and never fed into the game.
txt=(base/'host.py').read_text()
definitions=txt[:txt.index('app,dst=map(Path')]
gl={}
exec(compile(definitions,'host.py','exec'),gl)
def html_rows(s):
 parser=gl['HTML']();parser.feed(s);parser.close()
 assert len(parser.rows)==177
 return (json.dumps(parser.rows,ensure_ascii=False,indent=1)+'\n').encode()
html=(app/'web/index.html').read_text()
project=html
for old,new in [('index-BkveQTKe.js','index-GP0WrtUG.js'),('three-Bm3G5O4Q.js','three-DrtTbE5F.js'),('index-DEWQLl1Z.css','index-7VF0IE2q.css')]:project=sub(project,old,new)
assert sha(html_rows(project))=='8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a'
dom=html_rows(html)
(work/'dom.json').write_bytes(dom)
write('source.json',json.dumps({'web':info['manifest'],'main':info['indexSHA'],'source':info['source']})+'\n')
write('sha.mjs',"import {createHash} from 'node:crypto'\nexport const sha=b=>createHash('sha256').update(b).digest('hex')\n")
write('physical.mjs',sub((base/'physical.mjs').read_text(),'./overlay.mjs','./sha.mjs'))
s=(base/'boot.mjs').read_text()
s=sub(s,pins['env.mjs'],h(work/'env.mjs'))
s=sub(s,'.slice(-960)','.slice(0,1550)')
s=sub(s,"import {apply,undo,original,sha} from './overlay.mjs'","import {sha} from './sha.mjs'")
s=sub(s,"const mode=process.argv[6]??'A',J=JSON.stringify\nassert(['A','B'].includes(mode))","const mode='compiled-unified',J=JSON.stringify")
s=sub(s,"const web=join(root,'web')","const web=resolve(process.argv[6],'web')")
s=sub(s,'8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a',sha(dom))
s=s[:s.index('assert.equal(sha(raw),original)')]+"""const original=pin.main,plan=sha(raw)
assert.equal(plan,original)
for(const match of ['const v=new gf','A.layer(R)','Of(v,A,R,P.time,O)','function Df(n){return n.rider','E?.mounted()','new Float64Array(3249)','const s=Xr(e,u*52,o*52)','k=s(v,b);a.setY(m,k);const L=ws(v,b,k,void 0,s)'])assert(raw.includes(match),match)
"""+s[s.index('const {host}='):];s=sub(s,'const observed=observe(change.source)','const observed=observe(raw)')
s=sub(s,'rw().catch(z6);','cw().catch(z6);');s=sub(s,'globalThis.__boot=rw();','globalThis.__boot=cw();')
s=sub(s,'phys:x,world:A','phys:v,world:A');s=sub(s,'landAt:Df,block:Wf','landAt:Of,block:Df')
s=sub(s,'globalThis.__landBegin(d,x,E4,ne,bt);const y=vs(d);globalThis.__landEnd(d,x,E4,ne,bt);y(h),ss();','globalThis.__landBegin(d,v,E4,ne,o8);const y=vs(d);globalThis.__landEnd(d,v,E4,ne,o8);y(h),globalThis.__readTiles(E4),ss();')
s=sub(s,'function observe(s){',"""// Read geometry before the later habitat tint. Counters cover only the direct compiled tile path.
const counters=globalThis.__counts={tiles:0,requests:0,reads:0,hits:0,seeded:0}
let bank
globalThis.__observeBank=b=>{if(bank===undefined)bank=b;assert.equal(bank,b);assert(b instanceof Float64Array&&b.byteLength===25992);counters.tiles++}
globalThis.__readTiles=seed=>{
 const q=terrainProof(land,openings)
 run.immediate={seed,digest:q.digest,hashes:q.hashes,openings:q.openings,filled:q.filledOpenings}
 run.terrainReads={...counters,bankBytes:bank.byteLength}
 bank=undefined
}
function observe(s){""")
s=sub(s," edit('cw().catch(z6);',",""" edit('function Xr(n,l,t){n.fill(NaN);','function Xr(n,l,t){globalThis.__observeBank(n);n.fill(NaN);')
 edit('const e=o8;return(u,o)=>{','const e=o8;return(u,o)=>{globalThis.__counts.requests++;')
 edit('if(d===d)return d;const r=kl(u,o);','if(d===d){globalThis.__counts.hits++;return d}globalThis.__counts.reads++;const r=kl(u,o);')
 edit('function ws(n,l,t,e,u=kl){','function ws(n,l,t,e,u=kl){if(u!==kl&&e===undefined)globalThis.__counts.seeded++;')
 edit('cw().catch(z6);',""")
for token in ['apply(raw','change.source','overlay.mjs','game.warp(','setTranslation(','isTrusted:true','localStorage.setItem(','setVelocity(','setEnabled(','world.forEachCollider(']:assert token not in s,token
write('measure.mjs',s)
# Exercise the actual, byte-pinned function in isolation as well. Never override an in-game provider.
g=(base/'guard.mjs').read_text()
g="""import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {sha} from './sha.mjs'
const raw=read(process.argv[2],'utf8')
assert.equal(sha(raw),'aa03347e807bd4dd7d4693b4d4e5ecfd74b9edc222cfdc4761737c16d09d550c')
const code=raw.slice(raw.indexOf('function Xr(n,l,t){n.fill(NaN);'),raw.indexOf('function vs(n,l=!0)'))
assert.equal(sha(code),'1545eca6a68527aff6ffd9737e983bd51fa3722d92d1f62df929f70ffc8b4a0b')
"""+g[g.index('const tests=[]'):g.index('const report={')]
g=sub(g,"new Function('xl','let bt=xl;'+code+';return {start:tileHeight,replace:f=>{xl=f;bt=f}}')(field)","new Function('kl','let o8=kl;'+code+';return {start:Xr,replace:f=>{kl=f;o8=f}}')(field)")
g+="""console.log(JSON.stringify({compiled:sha(code),singleBankBytes:bank.byteLength,tests,providerSwitch:dynamicCalls===3,reset:true,retryNonFinite:unready===3},null,1))
"""
write('boundaries.mjs',g)
for n in ['measure.mjs','boundaries.mjs','physical.mjs']:subprocess.run(['node','--check',n],cwd=work,env=env,check=True)
with (work/'boundary.json').open('xb')as f:
 subprocess.run(['node','boundaries.mjs',app/'web'/info['index']],cwd=work,env=env,check=True,stdout=f,timeout=20)
original=read(base/'guard.json')['guard']
assert all(read(work/'boundary.json')[k]==original[k]for k in ['singleBankBytes','tests','providerSwitch','reset','retryNonFinite'])
meta=dict(script=h(here/'cpu.py'),pins=pins,web=info['manifest'],source=info['source'],main=info['indexSHA'],actualDom=sha(dom),tags=177,projectedForValidationOnly=True,helpers={k:h(work/k)for k in ['measure.mjs','physical.mjs','boundaries.mjs','sha.mjs','env.mjs']},entryOverlay=False,mode='CPU Three r180 lists, DOM adapter, observed direct JS with timing excluded',tries=1)
write('result.json',json.dumps(meta,indent=1)+'\n')
subprocess.run(['node','--max-old-space-size=3120','--v8-pool-size=1',work/'measure.mjs',work,libs/'three',work,work/'run.json',app],check=True,env=env,cwd=work,timeout=160)
verify()
