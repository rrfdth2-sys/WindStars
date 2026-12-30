"""Incremental Web check only. No signed project, installed application or user profile writes."""
import hashlib,json,os,sys,subprocess,zipfile
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
os.umask(0o077)
mobile,parent,checked,work=map(lambda p:Path(p).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
assert not work.exists() and not work.is_relative_to(mobile)
sha=lambda b:hashlib.sha256(b).hexdigest()
get=lambda p:json.loads(p.read_bytes())
pin=lambda p:sha(p.read_bytes())
def files(folder,ex=False):
 return {f.relative_to(folder).as_posix():f for child in folder.iterdir() if not ex or child.name!='node_modules'
        for f in ([child] if child.is_file() else child.rglob('*')) if f.is_file()}
def digest(rows):
 h=hashlib.sha256()
 for name,p in sorted(rows.items()):h.update(name.encode()+b'\0'+p.read_bytes()+b'\0')
 return h.hexdigest()
def check(d):
 proof=json.loads(d['tools/m04-69.mjs'].read_bytes().split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
 assert all(pin(d[k])==v for k,v in proof['files'].items())
 return proof
code=mobile/'coach';runner=mobile/'web1/runner';source=files(code,True)
proof=check(source)
before=digest(source)
assert len(source)==861 and before=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert len(proof['files'])==87
assert get(mobile/'applied.json')['patch']=='6bbee0ec5485d657d9703e21628aa0630473513524e7636ba4c5e1f846b5a5c5'
patch=here/'fourth.patch'
assert pin(parent/'joined.patch')=='97989a01ed98b8f4a164bd3845a805cda9727b452e0a3f70890f5e6c9c1b4f90'
assert pin(patch)=='63fb20341fc84992be84aa75206d92003081c47c4ba9fc645638c6ab9af410e3'
assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
apk=mobile/'delivery/WindStars-127K-Mirror-Perf-1.apk'
assert pin(apk)=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
assert pin(runner/'play.mjs')=='3aa44ab34fba8fc0d44f95d50dcc6ea535e4b50d3ebc7bfa0a2ce26279bd428a'
def manifest(directory):
 return [dict(name=k,bytes=p.stat().st_size,sha256=pin(p)) for k,p in sorted(files(directory).items())]
def mid(rows):return sha(json.dumps(rows,separators=(',',':'),ensure_ascii=False).encode())
original=manifest(runner/'web');base=mid(original)
assert len(original)==101 and base=='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
assert get(mobile/'web1/manifest.json')==original
with zipfile.ZipFile(apk) as z:
 assert sorted(n[7:] for n in z.namelist() if n.startswith('assets/') and not n.endswith('/'))==[r['name'] for r in original]
 for r in original:assert sha(z.read('assets/'+r['name']))==r['sha256']
# Only three existing source files need physical copies. Resolve the rest read-only.
baseTool='tools/m04-69.mjs';tour='src/preview/m04-tour/';tea=tour+'tea.ts'
baseCopies={baseTool,tea,'src/preview/m04-d/ridge.ts'}
new={tour+n+ext for n in ('roost','bower','windward','cascade') for ext in ('.ts','-art.ts','-forge.json')}
local=work/'coach'
for name in baseCopies:
 dest=local/name;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(source[name].read_bytes())
receipt=get(checked/'checked.json')
assert receipt['parentPatch']==pin(parent/'joined.patch') and receipt['patch']==pin(patch)
def apply(p,*args,ok=True):
 r=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,p],cwd=local,capture_output=True)
 assert (r.returncode==0)==ok,r.stderr[:300]
apply(parent/'joined.patch')
triple=digest(source|files(local))
assert triple==receipt['triple']['tree']=='1067aba789e637a45d32c47c3ba5d7a1769d56b0acdff7049c43f80d3b5b7a53'
apply(patch,'--check');apply(patch)
overlay=files(local);assert overlay.keys()==baseCopies|new
assert {k:pin(v) for k,v in overlay.items()}==receipt['outputs']
combined=source|overlay;after=digest(combined);stage=check(combined)
assert stage==proof|{'files':proof['files']|{k:pin(overlay[k]) for k in new|{tea,'src/preview/m04-d/ridge.ts'}}}
assert len(stage['files'])==99 and after==receipt['candidate']['tree']=='ec905e4bd494b73227e3715ccc31a2b69407de22d7adc099795fbf03ed393bd8'
apply(patch,'--check',ok=False);apply(patch,'--reverse','--check');apply(patch,'--reverse')
assert digest(source|files(local))==triple
apply(patch);assert digest(source|files(local))==after
entry='assets/index-hryKSARD.js';extra='assets/ridge-tak5GF9T.js'
out=work/'runner'
for name,path in files(runner).items():
 if name=='play.mjs' or name in ['web/'+entry,'web/'+extra]:continue
 assert not path.is_symlink()
 dst=out/name;dst.parent.mkdir(parents=True,exist_ok=True);os.link(path,dst)
subprocess.run(['node',here/'link.cjs',code,runner/'web'/entry,work],check=True)
linked=get(work/'link.json')
now=manifest(out/'web');result=mid(now)
assert len(now)==101 and [x['name'] for x,y in zip(now,original) if x!=y]==[entry,extra]
assert [(r['name'],r['sha256']) for r in now if r['name']==entry]==[(entry,linked['resultAsset'])]
assert [q['sha256'] for q in now if q['name']==extra]==[linked['ridge']]
assert manifest(out/'runtime')==manifest(runner/'runtime')
launch=(runner/'play.mjs').read_text()
assert launch.count(base)==1
(out/'play.mjs').write_text(launch.replace(base,result))
checks=[]
for path,expected in [(runner,base),(out,result)]:
 ok=subprocess.check_output(['node','play.mjs','--verify'],cwd=path,text=True).strip()
 assert ok=='OK 101 '+expected
 checks.append(ok)
assert digest(files(code,True))==before and original==manifest(runner/'web')
audit=dict(report='b1a71eb3829d8d108a887ed167ce4623c5388de8',build='437291b92faa19561ae6b32c5e95fe442f11acd1',
 source=before,compiledWeb=base,apkSHA256=pin(apk),assetChecks=101,overlay=after,sourceCounts=[861,870,len(combined)],sourceChecks=[87,96,99],triple=triple,parentPatch=pin(parent/'joined.patch'),
 patch=pin(patch),changedFromStock=sorted(baseCopies),addedFromStock=sorted(new),duplicateRejected=True,reverseExact=True,reapplyExact=True,
 linked=linked,manifest=result,launcher=pin(out/'play.mjs'),launchChange='expected manifest only',verified=checks,unchangedWeb=99,originalReadback=True,
 scope='Parent 0d26d83 plus fourth.patch in an isolated static diagnostic test tree. No full build. No new APK. No user profile. No Windows or device test.')
(work/'audit.json').write_text(json.dumps(audit,indent=1)+'\n')
print('Web',checks,'delta',linked['addedBytes'])
