"""Redact by allowlist. No profile, game source, APK, save, key or user path is exported."""
from pathlib import Path
from hashlib import sha1
import gzip, json, os, re, struct, sys, zipfile
from replay import sha, digest, tree, check, MOBILE, MODEL, MAIN, GAME, WEB

if not __debug__: raise RuntimeError('Run without -O')
HERE=Path(__file__).resolve().parent
M, SRC, MK, D, Q, F, DEST=[Path(p).resolve() for p in sys.argv[1:]]
ALT=M/'isolated'
DEST.mkdir(exist_ok=True)
def write(name,b):
    with (DEST/name).open('xb') as f:
        f.write(b)
def jsonfile(path): return json.loads(path.read_bytes())
def emit(name,node):
    b=(json.dumps(node,ensure_ascii=False,indent=2)+'\n').encode()
    assert not any(x in b for x in (b'/home/',b'/workspace/',b'/tmp/',b'file://',b'PRIVATE KEY'))
    write(name,b)
def gitblob(b): return sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()

# Match the private delivery evidence to the versioned public-to-the-team check files.
ids={
    "applied.json": "7a6d3d74735992043c23da60f677ed0246f06ca0",
    "web.json": "dc3a18f818369e7c758521ca52cd34d8ca84cf72",
    "readback.json": "cacb8c3110de94e032f9d87cd7491d8559e503a3",
    "signed.json": "5f6bda3afc6aeb8393743bca2fd3456753a0bd14",
    "mobile.patch": "851aaf33a46c65517a3a2f45c19cb912d39bd87c",
    "adapter.py": "faa7d72e0a02a5c49ef120c2ee8f5f0e40563f0c",
    "prepare.py": "d40f8d93d61bea6fbb1c5967db7b40be852d5024"
}
for name, h in ids.items():assert gitblob((MK/name).read_bytes())==h
old=check(SRC/'coach')
new=check(ALT/'coach')
assert old==check(M/'shipping/coach') and digest(old)==MOBILE and sha(old['src/main.ts'])==MAIN
assert (SRC/'web1/proof.json').read_bytes()==(MK/'web.json').read_bytes()
assert (SRC/'applied.json').read_bytes()==(MK/'applied.json').read_bytes()
record=jsonfile(MK/'readback.json')
assert record['unchanged'] and record['assetDigestsChecked']==101 and record['sha256']==jsonfile(MK/'signed.json')['sha256']
parents={'MirrorK':SRC/'coach','FourD':D/'coach','TapAim':Q/'longframe/TapAim/coach',
         'Quad':Q/'quad/Quad/coach','Dodge':ALT/'coach'}
history={}
for label,base in parents.items():
    files=tree(base)
    script=files['src/main.ts']
    act=files['src/game.ts']
    history[label]=dict(files=len(files),source=digest(files),main=sha(script),game=sha(act),
                        commandsToEnd=sha(script.split(b'  const commands:')[1]),
                        character=sha(files['src/character.ts']),animation=digest(tree(base/'src/animation')),
                        animationFiles=len(tree(base/'src/animation')))
assert history['FourD']['source']=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
assert history['FourD']['commandsToEnd']==history['MirrorK']['commandsToEnd']!=history['Quad']['commandsToEnd']
assert history['TapAim']['commandsToEnd']==history['Quad']['commandsToEnd']
assert all(len({h[k] for h in history.values()})==1 for k in ('animation','character'))
# Compare the entire controller with just the known local crest handling excluded.
game=old['src/game.ts']
lo=game.index(b'    // A planted foot can touch the convex crest')
hi=game.index(b'    if (command) {',lo)
assert game.count(b' && !crestSupport')==1
assert (game[:lo]+game[hi:]).replace(b' && !crestSupport',b'')==(D/'coach/src/game.ts').read_bytes()
assert game==new['src/game.ts']
a=tree(SRC/'web1/runner/web')
b=tree(ALT/'web1/runner/web')
# Read the already delivered package, never unpack, sign or modify it.
signed=jsonfile(MK/'signed.json')
assert signed['apk']=='WindStars-127K-Mirror-Perf-1.apk'
apk=SRC/'delivery'/signed['apk']
assert sha(apk.read_bytes())==record['sha256'] and apk.stat().st_size==record['bytes']
with zipfile.ZipFile(apk) as bundle:
    keys=[k for k in bundle.namelist() if k.startswith('assets/')]
    assert len(keys)==len(set(keys))==101
    assert all(bundle.read('assets/'+name)==value for name,value in a.items())
assets=tree(F/'public')
assert len(assets)==70 and assets.items()<=a.items() and assets.items()<=b.items()
model=a['liora.glb']
assert sha(model)==MODEL
length=struct.unpack('<I',model[12:16])[0]
g=json.loads(model[20:20+length])
tris=sum(g['accessors'][p['indices'] if 'indices'in p else p['attributes']['POSITION']]['count']//3
         for m in g['meshes'] for p in m['primitives'] if p.get('mode',4)==4)
assert [len(i['joints']) for i in g['skins']]==[65] and len(g['animations'])==28 and tris==169202
entry=jsonfile(ALT/'web1/proof.json')
base=jsonfile(MK/'web.json')
assert base['source']==MOBILE and base['manifest']==WEB and base['sourceDelta']==entry['sourceDelta']
assert jsonfile(SRC/'web1/observed.json')['effective']==jsonfile(ALT/'web1/observed.json')['effective']
assert (SRC/'flags.json').read_bytes()==(ALT/'flags.json').read_bytes()
assert sha((ALT/'web1/runner/play.mjs').read_bytes())==entry['launcher']
assert len(a)==len(b)==101
change=jsonfile(ALT/'delta.json')
assert change['candidate']==entry['source']==digest(new)
assert [k for k in sorted(old) if old[k]!=new[k]]==change['changed']==['src/main.ts','tools/m04-69.mjs']
assert old['tools/m04-69.mjs'].replace(MAIN.encode(),change['mainAfter'].encode())==new['tools/m04-69.mjs']
assert all(k not in new['src/main.ts'] for k in [b'touchAim',b'passingCorner',b'risingOnWall',b'comboHitCue'])
emit('lineage.json',dict(shippingCommit='437291b92faa19561ae6b32c5e95fe442f11acd1',
     deliveryCommit='b1a71eb3829d8d108a887ed167ce4623c5388de8',receiptBlobs=ids,
     priorDeliveryDigest=record['sha256'],deliveryWeb=WEB,packageAssetsCompared=len(keys),source=history,
     controllerEqualsDExceptCrest=True,model=MODEL,bones=65,clips=28,faces=tris,
     patch=change,verified=entry['verified'][-1],web=entry['manifest'],launcher=entry['launcher'],
     sameAssets=len(assets),assetsDigest=digest(assets),sameByPath=sum(a.get(k)==v for k,v in b.items()),
     bytesDelta=sum(map(len,b.values()))-sum(map(len,a.values())),runtime=entry['runtime'],
     build={k:entry[k] for k in ('typecheck','effective','entries','pins','storage','rejected')},
     observer=sha((ALT/'web1/observed.json').read_bytes())))
records={}
for variant,src in [('shipping',M/'shipping'),('candidate',ALT)]:
    samples=[]
    for case in ('split','gap','windows','controls','hit'):
        raw=(src/case/'sample.json').read_bytes()
        r=json.loads(raw)
        assert set(r)=={'config','beforeArm','events','frames','rows','cases'} and case==r['config']['scenario']
        assert r['config']['source']==(MOBILE if variant=='shipping' else change['candidate'])
        assert not re.search(rb'/workspace/|/home/|/tmp/|file://|PRIVATE KEY|Bearer |@',raw)
        records[variant+'-'+case]=sha(raw)
        samples.append(raw)
    write(variant+'.jsonl.gz',gzip.compress(b''.join(samples),compresslevel=9,mtime=0))
status=(M/'render-status.log').read_bytes()
assert not re.search(rb'/workspace/|/home/|/tmp/',status)
write('render-status.log',status)
if (M/'web-touch/record.json').exists():
    raw=(M/'web-touch/record.json').read_bytes()
    assert not re.search(rb'/workspace/|/home/|/tmp/|file://|PRIVATE KEY|Bearer |@',raw)
    assert json.loads(raw)['manifest']==entry['manifest']
    write('web.json.gz',gzip.compress(raw,compresslevel=9,mtime=0))
    records['web']=sha(raw)
emit('hashes.json',records)
