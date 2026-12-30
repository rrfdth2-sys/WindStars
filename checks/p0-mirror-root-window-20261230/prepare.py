"""One local WSRC v1 sample, strictly the real 49+7 cell union. No terrain generation, game write or deployment."""
from pathlib import Path
import csv,sys,json,struct,hashlib,shutil,os,re,subprocess
assert __debug__
os.umask(0o077)
mobile,host,profileRoot,prior,compact,baked,p=map(lambda k:Path(k).resolve(),sys.argv[1:])
root=mobile/'coach'
sha=lambda b:hashlib.sha256(b).hexdigest()
def pinned(f,h):
 b=f.read_bytes();assert sha(b)==h,f.name
 return b
def report(f,h):return json.loads(pinned(f,h))
assert root!=p and root not in p.parents and not (p/'area').exists() and not (p/'src').exists()
profile=report(profileRoot/'profile.json','32c19dcd610f7b61062e780717db3e3b0b08b5803878c880a294e9c946aa028b')
prev=report(prior/'observed.json','185f17ca80e84d55ed23b3e5d944d536ec6b06a8dfc3ccb5bb5b6c9033e280dc')
pinned(prior/'types.mjs','fedde753247fba47453cb1a3a6916971318a21fe8a9f90e220e07bf651be81b6')
pinned(prior/'geometry.csv','b728ebe4813fa45149aa66c36afc80a70b948004b2a5319f2ea71a3bb517346a')
ev=report(compact/'evidence.json','1cce1e4d1d6696ae7cc4893751fd25c4d4cb758bfc9c618b999b90ab7c1eb859')
b=ev['bake'];rows=list(csv.DictReader(pinned(compact/'cells.csv','c7b50db45ece7e38bd12f41071c73bcd8c67e2d4494775c49b97322f8c79cf7e').decode().splitlines()))
assert profile['commit']==prev['source']==ev['base']=='437291b92faa19561ae6b32c5e95fe442f11acd1'
assert profile['epoch']==b['profile'] and profile['files']==861 and profile['assets']==101
assert json.loads(subprocess.check_output(['node','-pe','JSON.stringify([process.version,process.versions.v8,process.arch])']))==b['host']
assert all(a['finalState']['total']==7784 for a in prev['arms'].values())
capacity=shutil.disk_usage(p.parent).free
avail=int(next(s for s in Path('/proc/meminfo').read_text().splitlines()if s.startswith('MemAvailable:')).split()[1])*1024
assert capacity>32*2**20 and avail>2*2**30
files=sorted((f.relative_to(root).as_posix(),f)for folder in root.iterdir()if folder.name!='node_modules'for f in ([folder]if folder.is_file()else folder.rglob('*'))if f.is_file())
h=hashlib.sha256()
for name,f in files:
 assert not f.is_symlink();h.update(name.encode()+b'\0'+f.read_bytes()+b'\0')
assert len(files)==profile['files'] and h.hexdigest()==profile['source']==ev['source']
for k,v in profile['inputs'].items():pinned(root/k,v)
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=mobile/'web1/runner',text=True).strip()=='OK 101 '+profile['assetsPin']
prefix=(host/'prefix').read_text()
clean=re.sub(r'const base=\{.*?\},\{web,disk,flora\}=base;','const base=!HERE!,{web,disk,flora}=base;',prefix)
assert sha(clean.encode())=='fb2af988ed505df30c0c9c15e63c6d76b9691ea7e52f5441cb946c39d5b951a2'
sources=json.loads(re.search(r'const base=(\{.*?\}),\{web,disk,flora\}=base;',prefix)[1])
assert Path(sources['web'])==mobile/'web1/runner/web' and 'await rail.mountM02Landscape()'in prefix
for k in ('disk','flora'):pinned(Path(sources[k]),profile[k])
assert sha(re.search(r'^const flags=.*$',prefix,re.M)[0].encode())==profile['flags']==ev['flags']
for name in ['bindings.ts','clock.node']:pinned(host/name,prev['inputs'][name])
pinned(host/'short.ts','dbecf24adb6c5664614d46751191e0bfafc88950f11b918a9ea40f64121d7d29')
old=pinned(baked/'roots.bin',ev['packDigest'])
assert len(old)==b['bytes']==742728 and len(rows)==60 and sha(old[:b['base']])==b['pin']
assert old[:4]==b'WSRC' and old[32:64].hex()==b['epoch'] and b['base']==2944
n,base=56,64+48*56
dst=bytearray(old[:base])
keys=[];items=[];cursor=2944
for i,r in enumerate(rows[:n]):
 a,z,offset,length=struct.unpack_from('<iiII',old,64+i*48)
 if i==0:x0,z0=a,z
 assert (a-x0,z-z0)==((i//7,i%7)if i<49 else (i-49,-1))
 assert int(r['id'])==i and offset==cursor and length==int(r['packet'])
 body=old[offset:offset+length]
 assert sha(body)==r['digest']==old[80+i*48:112+i*48].hex()
 assert struct.unpack_from('<H',body)[0]==int(r['accepted'])
 keys.append(str(a)+','+str(z))
 struct.pack_into('<I',dst,72+i*48,len(dst))
 dst.extend(body);cursor+=length
 items.append(dict(id=i,bytes=length,data=r['geometry'],groups=int(r['accepted']),digest=r['digest']))
assert len(set(keys))==56 and len(dst)==698880
struct.pack_into('<III',dst,8,n,base,len(dst))
manifest=dict(epoch=b['epoch'],profile=profile['epoch'],pin=sha(dst),directory=sha(dst[:base]),
     material=b['material'],proof=b['proof'],bytes=len(dst),headerBytes=base,cells=items)
p.mkdir(exist_ok=True)
assert not (p/'node_modules').exists()
(p/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
for name in ['prefix','bindings.ts','clock.node']:shutil.copyfile(host/name,p/name)
shutil.copyfile(profileRoot/'profile.json',p/'profile.json')
(p/'area').mkdir()
with (p/'area/window.wsrc').open('xb')as f:f.write(dst)
assert sha((p/'area/window.wsrc').read_bytes())==manifest['pin']
(p/'coords.json').write_text(json.dumps(keys))
(p/'window.json').write_text(json.dumps(manifest,indent=2)+'\n')
(p/'budget.json').write_text(json.dumps(dict(diskAvailable=capacity,memAvailable=avail,oneAsset=len(dst),maxRequests=1,activeWindows=1))+'\n')
print('Pristine tree, 101 assets, matching V8 and host. One private file',len(dst),manifest['pin'],manifest['directory'])
