"""Use the verified diagnostic host's field path, with no player loop, grass update or GPU."""
import os,sys,json,hashlib,subprocess,re
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
mobile,inputs,old,out=[Path(k).resolve() for k in sys.argv[1:]]
root=mobile/'coach'
pin=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
def digest(d):
 h=hashlib.sha256()
 fs={p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file()and 'node_modules' not in p.relative_to(d).parts}
 for k,v in sorted(fs.items()):h.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
 return len(fs),h.hexdigest()
assert not out.exists() and not out.is_relative_to(root)
out.mkdir(parents=True)
receipt=old/'checks/p0-mirror-arrival-cpu-20261230/evidence.json'
assert pin(receipt)=='9b0e956e1c5b62480da6c0da83171ffe9e66e60faf281d2a404847a317306bfa'
e=json.loads(receipt.read_bytes())
assert digest(root)==(861,e['programTree']) and e['source']=='437291b92faa19561ae6b32c5e95fe442f11acd1'
pins=e['runs']['wide']['sourcePins']
assert all(pin(root/k)==v for k,v in pins.items())
assert pin(inputs/'field-habitat-v1/districts.json')=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert pin(inputs/'flora.json')=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
oldHost=old/'private/fixture/host.mjs'
assert pin(oldHost)=='061a98251f7916be9329d56fa0f249852aa60bee65323e79dbeea93c23c97d9a'
args=dict(disk=str(inputs/'field-habitat-v1/districts.json'),flora=str(inputs/'flora.json'),web=str(mobile/'web1/runner/web'))
def once(s,a,b):
 assert s.count(a)==1,a[:70]
 return s.replace(a,b)
tag='    if(mode==="field")return await run(context);'
src=oldHost.read_text()
assert src.count(tag)==1 and 'eco(camera.position.x, camera.position.z, quality);'in src
host=src.split(tag)[0]+tag+'\n    throw Error("field mode only");\n  }finally{await vite.close()}\n}\n'
host=re.sub(r'^  const base=\{"disk".+$','  const base='+json.dumps(args)+',{web,disk,flora}=base;browserAdapter(web);',host,flags=re.M)
assert 'await rail.mountM02Landscape()'in host and 'meadow(scene)'not in host
(out/'field.mjs').write_text(host)
(out/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
raw={}
for name,expected in [('wide','24301828c25210ac73c0bfbc329283eecc5163a71abca94aecca51bff8eb6d66'),('check','f3bfcbdc716a5cb1299c1d683b7ca10188297149d5b8a65a5b718976920e3734')]:
 path=old/'private'/name/'raw.json'
 assert pin(path)==expected
 raw[name]=[[r['cam'][0],r['cam'][2]]for r in json.loads(path.read_bytes())['rows']]
assert len(raw['wide'])==18 and [[(x//16,z//16)for x,z in v]for v in raw.values()][0]==[(x//16,z//16)for x,z in raw['check']]
assert e['quality']==2 and not e['adaptive']
meta=dict(source=e['source'],programTree=e['programTree'],reference='98efdce2f919efcc510d4defdb2b4760e87705eb',sourcePins=pins,quality=2,
 cameraXZ=raw['wide'],sameCellsBothRecords=True,fixture=pin(oldHost),inputFiles=[pin(Path(args[k]))for k in ['disk','flora']])
(out/'receipt.json').write_text(json.dumps(meta,indent=1)+'\n')
print('Pinned private field, real landscape setup and 18 eco arguments',flush=True)
