"""Offline source attribution for numeric observations. No scene mutation or output geometry."""
import hashlib
import json
import struct
import sys
from pathlib import Path

assert __debug__


def mesh_hash(points,faces):
    unique=list(dict.fromkeys(faces))
    lookup={idx:i for i,idx in enumerate(unique)}
    points=[points[i] for i in unique]
    faces=[lookup[i] for i in faces]
    flat = [x for p in points for x in p]
    fmt = f'<{len(flat)}f'
    rounded = struct.unpack(fmt,struct.pack(fmt,*flat))
    # Use the same compact integer representation for exact JS integers.
    numbers = [int(x) if x.is_integer() else x for x in rounded]
    raw = json.dumps([numbers,faces],separators=(',',':'),allow_nan=False).encode()
    return hashlib.sha256(raw).hexdigest()


def hashes(rows):
    deck,bed,top,wall=[],[],[],[]
    for row in rows:
        left,right=row['left'],row['right']
        deck.extend((left,right))
        bed.extend((left,right))
        for (x,y,z),ground in zip((left,right),(row['leftGroundY'],row['rightGroundY'])):
            bed.append((x,min(y-.06,ground-.024),z))
    def quad(out,a,b,c,d):
        out.extend((a,b,c,c,b,d))
    for i in range(len(rows)-1):
        a,b=2*i,4*i
        top.extend((a,a+1,a+2,a+1,a+3,a+2))
        quad(wall,b,b+4,b+2,b+6)
        wall.extend((b+1,b+3,b+5,b+3,b+7,b+5))
    e=len(bed)-4
    quad(wall,0,2,1,3)
    wall.extend((e,e+1,e+2,e+1,e+3,e+2))
    return mesh_hash(deck,top),mesh_hash(bed,wall)


def saddle(root,frames):
    path=root/'studio/examples/m02/ridge-link.candidate.json'
    maker=root/'src/cartography/m02-earthwork-mount.ts'
    a,b=(hashlib.sha256(p.read_bytes()).hexdigest() for p in (path,maker))
    assert a=='d56f747bc5aaaae62b720e12dc212d2d62d108e5c8c6fba9d820e338d67a0584'
    assert b=='a4e3a132abbb438a28a7fef5857392e87a63aac136e39882329443fc4fe20dc5'
    strip=json.loads(path.read_bytes())['strips'][3]
    assert strip['id']=='m02.ridge-link.saddle.deck' and strip['kind']=='platform' and len(strip['rows'])==31
    parts=hashes(strip['rows'])
    for c,digest,name in zip(frames[3534]['dropped'],parts,('top','founded'),strict=True):
        assert c['geometry']==digest
        print(c['h'],strip['id']+'.'+name,digest)


if __name__=='__main__':
    root,path=map(Path,sys.argv[1:])
    frames={r['n']:r for r in map(json.loads,path.read_bytes().splitlines())}
    saddle(root,frames)
