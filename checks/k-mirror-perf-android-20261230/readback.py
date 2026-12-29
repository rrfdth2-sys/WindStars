"""Digest-only private readback. Never copy the package, credentials, profiles or saves into reports."""
import hashlib,json,pathlib,sys,subprocess,zipfile
from pathlib import Path
assert __debug__
out=Path(__file__).resolve().parent
work,tools=map(lambda x:Path(x).resolve(),sys.argv[1:])
def load(p):return json.loads(p.read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
signed=load(work/'signed.json')
assert signed==load(out/'signed.json')
apk=work/'delivery'/signed['apk']
copy=work/'verify-download'/signed['apk']
assert apk.read_bytes()==copy.read_bytes()and copy.stat().st_size==signed['bytes']and sha(copy)==signed['sha256']
sig=subprocess.check_output([tools/'apksigner','verify','--verbose','--print-certs',copy],text=True)
assert all(v in sig for v in signed['signature'])
subprocess.run([tools/'zipalign','-c','4',copy],check=True)
manifest=load(work/'web1/manifest.json')
with zipfile.ZipFile(copy)as z:
 assert len(manifest)==101 and z.testzip()is None
 assert all(hashlib.sha256(z.read('assets/'+item['name'])).hexdigest()==item['sha256'] for item in manifest)
assert sha(out/'mobile.patch')==load(work/'applied.json')['patch']
q=load(work/'probe/probes.json')
assert len(q['checks'])==8 and not q['start']['block']
assert q['start']['buffers']==q['end']['buffers']==[True,True]
assert len(q['results'])==49
assert all(row['position']for row in q['results'][:-2])and all(not row['position'] for row in q['results'][-2:])
assert all(row['offset']<=3 for row in q['results'][-5:-2])
assert sum(row['offset']==0 for row in q['results'][:44])==38
assert max(row['offset'] for row in q['results'][:44])==45
menu=load(work/'menu/menu.json')
assert menu['open']==[0] and menu['before']['steps']==10
e=menu['events']
assert [x['id'] for x in e]==['gear','site-5','windstars.base.strata.crystal','walk','windstars.base.strata.vault','site-3','toCourt','windstars.base.water.vault-gate','done']
assert e[-1]['steps']==264 and 2<e[3]['metres']<2.3
assert all(x['buffers']==[True,True] and not x['swim']and x['ground']and not x['fallback']for x in e)
hits=[x for x in e if 'buttons'in x]
assert len(hits)==6 and all(x['disabled']==0 and x['advanced']==33 and x['changed']for x in hits)
assert [x['layer'] for x in hits]==['L0','L-1','L-2','L+1','L+2','L0']
assert hits[-1]['toast'].endswith('26.0 m')
for p in [work/'probe/probes.json',work/'meter.json',work/'menu/menu.json']:
 (out/p.name).write_bytes(p.read_bytes())
report=dict(sha256=sha(copy),bytes=copy.stat().st_size,unchanged=True,v2=True,v3=True,crc=True,assetDigestsChecked=len(manifest),zipalign4=True,statics=dict(named=44,tapsResolved=3,rejected=2),touchRun="NOT RUN",lockExit=73,Android17="NOT RUN",hardwareFPS="NOT RUN")
(out/'readback.json').write_text(json.dumps(report,indent=2)+'\n')
print(report)
