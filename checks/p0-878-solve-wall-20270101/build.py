"""Generate a small, private, reversible W02S overlay. No game build or launch."""
from pathlib import Path
import sys,hashlib,json,zlib,base64,subprocess,zipfile
if not __debug__:raise RuntimeError('enable assertions')
assets=Path(__file__).resolve().parent
src,player,archive,old,work=map(lambda p:Path(p).resolve(),sys.argv[1:])
H=lambda b:hashlib.sha256(b).hexdigest()
sha=lambda p:H(p.read_bytes())
compact=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
def once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
def read(p,identity):
 assert not p.is_symlink() and sha(p)==identity,p.name
 return p.read_text()
def write(p,s):
 with p.open('xb') as f:f.write(s if isinstance(s,bytes)else s.encode())
def digest(items):
 return [dict(name=n,bytes=len(items[n]),sha256=H(items[n]))for n in sorted(items)]
def receipt(items):return H(compact(digest(items)))
pn='WindStars-South-Foothill-20270101'
app='D878-W02S';profile='R8-63-DryBank-878-South-Foothill-W02S-20270101'
side=work/'WindStars-South-Foothill-Solve-W02S'
assert sha(archive)=='9f78efdfd1883367e07d41b8003871ede28438dc034e4817d6bee4854d60ec1f'
assert player.name==pn and not player.is_symlink()
sums=read(player/'SHA256SUMS','36572f7ea2191a7ceefe057e51280372660ea6fe3f6bf33a26f5020205198b5a')
known={line[66:]:line[:64]for line in sums.splitlines()}
assert len(known)==122
with zipfile.ZipFile(archive)as z:
 assert len(z.namelist())==len(set(z.namelist()))==123
 for n,h in {**known,'SHA256SUMS':sha(player/'SHA256SUMS')}.items():
  assert sha(player/n)==h==H(z.read(pn+'/'+n))
g=hashlib.sha256();paths=[]
for p in src.iterdir():
 if p.name=='node_modules':continue
 assert not p.is_symlink()
 for f in ([p] if p.is_file() else p.rglob('*')):
  assert not f.is_symlink()
  if f.is_file():paths.append(f.relative_to(src).as_posix())
for n in sorted(paths):g.update(n.encode()+b'\0'+(src/n).read_bytes()+b'\0')
code=g.hexdigest()
assert len(paths)==878 and code=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
stock={n[4:]:(player/n).read_bytes()for n in known if n.startswith('web/')}
runtime={n[8:]:(player/n).read_bytes()for n in known if n.startswith('runtime/')}
art={n:b for n,b in stock.items()if n!='index.html'and not n.startswith('assets/')}
assert len(stock)==101 and len(runtime)==17 and len(art)==70
assert receipt(stock)=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
assert subprocess.check_output(['node','play.mjs','--verify'],text=True,cwd=player).strip()=='OK 101 '+receipt(stock)
# Reuse authenticated W02 routing, isolation, quality controls, export receipts and local file verification.
launcher=read(old/'trace.mjs','7ba5131dc395313b715863b91f4b7c58b24e814cfedd3ff10a632a5df6b2a33f')
prev=json.loads(read(old/'identity.json','6f8f5597582cca236723ac7ea0ff9b0e7185f98e4b6c1819d6090c7cd1f95587'))
assert prev['delta']==sha(old/'web.delta') and prev['version']=='D877-W02'
summary=(assets/'summary.js').read_text()
probe=once((assets/'probe.js').read_text(),'/* @SUMMARY@ */',summary)
main='assets/index-BW1nn5aU.js';owner='assets/p0-owner53-CAPYB6dz.js'
assert H(stock[main])=='f0f692e4d82942f4a2c054827f15302ae0951a0a4b330f12e80ba9ad61f02413'
assert H(stock[owner])=='b551a4afac15fbdf767a5f55bdad60d14f31e1e57da302466302b0061893f068'
assert not any('__ws878' in b.decode()for k,b in stock.items()if k.endswith('.js'))
changes={
 main:[('',probe),
 ('b.reset(),requestAnimationFrame(C5)','globalThis.__ws878.pause(),'),
 ('b.begin(O),b.simBegin()','globalThis.__ws878.begin(O,xl.open),'),
 ('_a(i1),u0-=i1','globalThis.__ws878.fixed(i1),'),
 ('u0-=i1;b.simEnd()','globalThis.__ws878.done(),'),
 ('S5&&(S5=!1,Ia().catch(_6))','globalThis.__ws878.end(O,d,c,wl("adaptive").checked,s,Nl,R,x.grounded,Ll,yl,a),')],
 owner:[('E()}finally{for(;q>0;)s(m[--q],!0);c.restored++','const __wsTimer=globalThis.__ws878.active,__wsT0=__wsTimer?performance.now():0;'),
 ('}finally{for(;q>0;)s(m[--q],!0);c.restored++',';if(__wsTimer){const __wsT1=performance.now();globalThis.__ws878.put(__wsT0,__wsT1)}')]}
target=dict(stock);delta={};edits={}
for n,insert in changes.items():
 b=stock[n];ops=[];ptr=0;o=b'';edits[n]=[]
 for key,x in insert:
  if key:assert b.count(key.encode())==1,key
  j=b.index(key.encode())if key else 0
  assert j>=ptr
  ops.append(['',0,j-ptr]);ops.append([base64.b64encode(x.encode()).decode(),0,0])
  edits[n].append([j,len(x.encode())])
  o+=b[ptr:j]+x.encode();ptr=j
 ops.append(['',0,len(b)-ptr]);o+=b[ptr:]
 delta[n]=[n,ops];target[n]=o
 assert all(x not in o[len(probe.encode()):]or x in b for x in [b'contactPairsWith',b'__pairs878',b'__masked878',b'.narrowPhase'])
 assert all(w not in ''.join(t for _,t in insert)for w in ['narrowPhase','contactPair','castRay','setEnabled','localStorage','sessionStorage','fetch(','XMLHttpRequest','sendBeacon'])
 # Auto-verify there were only insertions, including byte-perfect reversal.
 y=o
 for j,size in edits[n]:
  y=y[:j]+y[j+size:]
 assert y==b
assert receipt(art)==prev['art'] and all(stock[n]==target[n] for n in stock.keys()-changes.keys())
side.mkdir(mode=0o700,parents=True)
write(side/'web.delta',zlib.compress(compact(delta),9))
pins=dict(version=app,source=code,raw=receipt(stock),playerFolder=pn,manifestSHA=sha(player/'SHA256SUMS'),
 required={n:h for n,h in known.items()if'/'not in n},runtime=receipt(runtime),art=receipt(art),
 traceEntry=main,owner=owner,profile=profile,output=receipt(target),target=digest(target),
 changed=len(delta),delta=sha(side/'web.delta'))
write(side/'identity.json',compact(pins)+b'\n')
cmd=read(old/'Play-Trace.cmd','e0c71ecd9dc31aba8f59c4102a07edec863d587f9458c9e0bb430db119ee48be').replace('WindStars-Journal-Straight-20270101',pn).replace('W02 requires','W02S requires').replace('\n','\r\n')
write(side/'Play-Solve.cmd',cmd)
s=launcher.replace('WindStars-Journal-Straight-20270101',pn).replace(prev['profile'],profile).replace('DryBank-877-W02','DryBank-878-W02S')
s=once(s,"export const root=join(dirname(side),'"+pn+"')","""const parentArg=process.argv[2]==='--verify'&&process.argv.length===4?resolve(process.argv[3]):null
export const root=parentArg??join(dirname(side),'"""+pn+"""')
assert(root.endsWith('"""+pn+"""')&&['/','\\\\'].includes(root.at(-"""+str(len(pn)+1)+""")))""")
s=once(s,prev['output'],pins['output'])
s=once(s,sha(old/'identity.json'),sha(side/'identity.json'))
s=s[:s.index('Object.entries({')]+ 'Object.entries('+compact({'Play-Solve.cmd':sha(side/'Play-Solve.cmd')}).decode()+'))file(join(side,name),digest)'+s[s.index('\n  const pins=JSON.parse'):]
s=once(s,'assert.equal(changed.size,16)','assert.equal(changed.size,2)')
s=s[:s.index("  assert.equal(j.schema,")]+"""  assert(j.id===id&&Buffer.byteLength(data)===s.size)
  assert.deepEqual(j.stats,summarize878(j))
"""+s[s.index('  const original=await page.evaluate'):]
s=once(s,'const key=/^WindStars-Frame-',summary+'\nconst key=/^WindStars-Frame-')
s=once(s,"  assert(arg.length===0||(arg.length===1&&['--high','--verify'].includes(arg[0])));","  assert(!arg.length||arg.length===1&&['--high','--verify'].includes(arg[0])||arg.length===2&&arg[0]==='--verify'&&parentArg);")
s=once(s,"  if(arg[0]==='--verify'){","  if(!arg.length||arg[0]==='--verify'){")
s=s.replace('W02 启动器','W02S 启动器').replace('W02 诊断','W02S 诊断').replace('指定 877','指定 878').replace('877 W02 Trace','878 W02S Trace').replace('另一个 W02 ','另一个 W02S ').replace('将 W02 与','将 W02S 与').replace('W02. Verify the adjacent 877','W02S. Verify the adjacent 878')
fp=s.split("const fingerprint='")[1][:64]
s=once(s,fp,'0'*64);s=once(s,'0'*64,H(s.encode()))
assert 'D877-W02' not in s and 'desktop-save.mjs'not in s and 'read-trace.mjs'not in s
write(side/'trace.mjs',s)
meta=dict(old={k:prev[k]for k in ['version','source','raw','output','profile','delta']},oldLoader=sha(old/'trace.mjs'),
 version=app,profile=profile,source=code,files=len(paths),playerZip=sha(archive),playerBytes=archive.stat().st_size,
 art=receipt(art),unchangedArt=len(art),raw=receipt(stock),output=receipt(target),webCount=len(stock),
 unchanged=sum(stock[n]==target[n]for n in stock),runtime=receipt(runtime),edits=edits,
 entries=[dict(name=n,input=H(stock[n]),output=H(target[n]),growth=len(target[n])-len(stock[n]))for n in changes],
 delta=sha(side/'web.delta'),deltaBytes=(side/'web.delta').stat().st_size,launcher=sha(side/'trace.mjs'))
print(json.dumps(meta,indent=1))
