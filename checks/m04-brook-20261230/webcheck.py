"""Incremental Web check only. No signed project, installed application or user profile writes."""
import hashlib,json,os,sys,subprocess
from pathlib import Path
if not __debug__:raise SystemExit('Assertions required')
os.umask(0o077)
mobile,patch,work=map(lambda p:Path(p).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
assert (work/'tree').is_dir() and not (work/'runner').exists() and not work.is_relative_to(mobile)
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
receipt=get(work/'checked.json');assert pin(patch)==receipt['patchSHA256']
assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
assert pin(runner/'play.mjs')=='3aa44ab34fba8fc0d44f95d50dcc6ea535e4b50d3ebc7bfa0a2ce26279bd428a'
def manifest(directory):
 return [dict(name=k,bytes=p.stat().st_size,sha256=pin(p)) for k,p in sorted(files(directory).items())]
def mid(rows):return sha(json.dumps(rows,separators=(',',':'),ensure_ascii=False).encode())
original=manifest(runner/'web');base=mid(original)
assert len(original)==101 and base=='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
assert get(mobile/'web1/manifest.json')==original
combined=files(work/'tree',True)
after=digest(combined)
stage=check(combined)
assert after==receipt['candidate']=='40a7f021577cfe10764fdd59b91c759f61d19d590e287f5f3eae671be81dfe49'
assert len(stage['files'])==90
entry='assets/index-hryKSARD.js'
out=work/'runner'
for name,path in files(runner).items():
 if name=='play.mjs' or name=='web/'+entry:continue
 assert not path.is_symlink()
 dst=out/name;dst.parent.mkdir(parents=True,exist_ok=True);os.link(path,dst)
subprocess.run(['node',here/'link.cjs',code,runner/'web'/entry,work],check=True)
linked=get(work/'link.json')
now=manifest(out/'web');result=mid(now)
assert len(now)==101 and [x['name'] for x,y in zip(now,original) if x!=y]==[entry]
assert [(r['name'],r['sha256']) for r in now if r['name']==entry]==[(entry,linked['resultAsset'])]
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
 source=before,compiledWeb=base,assetChecks=101,overlay=after,sourceCounts=[861,len(combined)],sourceChecks=[87,90],
 patch=pin(patch),checked=pin(work/'checked.json'),
 linked=linked,manifest=result,launcher=pin(out/'play.mjs'),launchChange='expected manifest only',verified=checks,unchangedWeb=100,originalReadback=True,
 scope='Isolated mobile diagnostics + one isolated L0 creek guide. No full build. No new APK. No user profile. No Windows or device test.')
(work/'audit.json').write_text(json.dumps(audit,indent=1)+'\n')
print('Web',checks,'delta',linked['addedBytes'])
