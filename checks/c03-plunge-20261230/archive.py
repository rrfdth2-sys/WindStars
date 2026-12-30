"""Optional audit of the original Android archive. It never installs or unpacks the APK."""
from pathlib import Path
from hashlib import sha256
import sys,json,zipfile,struct
if not __debug__:raise RuntimeError("assertions required")
def sha(b):return sha256(b).hexdigest()
def check(path):
    package=sha(path.read_bytes())
    assert package=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
    with zipfile.ZipFile(path) as z:
        keys=sorted(k[7:] for k in z.namelist() if k.startswith('assets/') and not k.endswith('/'))
        assert len(keys)==len(set(keys))==101
        files={k:z.read('assets/'+k) for k in keys}
    rows=[dict(name=k,bytes=len(b),sha256=sha(b)) for k,b in files.items()]
    raw=json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode()
    assert sha(raw)=='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
    js='assets/index-hryKSARD.js'
    assert js in files['index.html'].decode()
    assert sha(files[js])=='3aa59758a681cef326f221303f15fd593bfdae4479bb9944243299fed61c00b5'
    s=files[js].decode()
    markers=['minimumPlungeClearance(){','this.v.y>-.75||this.glide||!this.minimumPlungeClearance()',
             'this.play("plungePrep",e)','this.play("plunge",2.25)','this.play("plungeLand",.62)',
             'e==="plungeLand"?"hard":e','this.poseState=e','pose:O.poseState']
    assert all(k in s for k in markers)
    b=files['liora.glb']
    assert sha(b)=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
    gltf=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
    clips=gltf['animations']
    assert len(gltf['skins'][0]['joints'])==65 and len(clips)==28
    tracks={}
    for c in clips:
        if c['name'] not in ('air','plunge','hard'):continue
        nodes={gltf['nodes'][v['target']['node']]['name'] for v in c['channels']}
        tracks[c['name']]=dict(channels=len(c['channels']),joints=sorted(nodes),
            duration=round(max(gltf['accessors'][v['input']]['max'][0] for v in c['samplers']),4))
    assert len(tracks)==3
    return dict(source='437291b92faa19561ae6b32c5e95fe442f11acd1',receipt='b1a71eb3829d8d108a887ed167ce4623c5388de8',
       apk=package,manifest=sha(raw),files=len(rows),js=sha(files[js]),model=sha(b),bones=65,clips=len(clips),tracks=tracks)
if __name__=='__main__':print(json.dumps(check(Path(sys.argv[1])),indent=2))
