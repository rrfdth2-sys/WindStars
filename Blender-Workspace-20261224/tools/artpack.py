"""Read extracted Three geometry and matrix buffers with no browser or GPU."""
import hashlib, json, mmap, struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
WORLD=ROOT/'private'/'runtime'
FORMAT={'Float32Array':'f','Float64Array':'d','Uint32Array':'I','Uint16Array':'H','Uint8Array':'B','Uint8ClampedArray':'B','Int8Array':'b','Int16Array':'h','Int32Array':'i'}

def digest(p):
    with open(p,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def rows(name,folder=WORLD):
    with open(folder/(name+'.jsonl'),encoding='utf-8') as f:
        for line in f:yield json.loads(line)
def get(p):return json.loads(Path(p).read_text(encoding='utf-8'))
def save(p,data):
    p=Path(p).resolve()
    assert ROOT in p.parents
    p.write_text(json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8')
def audit(folder=WORLD):
    h=get(folder/'receipt.json')
    for name,sha in h['metaSHA256'].items():assert digest(folder/(name+'.jsonl'))==sha,name
    assert digest(folder/'geometry.bin')==h['dataSHA256']
    for i,sha in h['textureHashes']:assert digest(folder/'textures'/(str(i)+'.png'))==sha
    return h

class Pack:
    def __init__(self,folder=WORLD):
        self.folder=folder
        self._handle=open(folder/'geometry.bin','rb')
        self.binary=mmap.mmap(self._handle.fileno(),0,access=mmap.ACCESS_READ)
        self.meta=get(folder/'receipt.json')
        self.geometries=list(rows('meshes',folder))
        self.materials=list(rows('mats',folder))
        assert len(self.geometries)==self.meta['summary']['meshes']
    def records(self,a):
        ty=FORMAT[a['kind']]
        s=struct.Struct('<'+str(a['components'])+ty)
        offset=a['offset']
        assert offset>=0 and a['bytes']>=s.size*a['count'] and offset+a['bytes']<=len(self.binary)
        return s.iter_unpack(self.binary[offset:offset+s.size*a['count']])
    def close(self):
        self.binary.close()
        self._handle.close()

if __name__=='__main__':
    from collections import Counter
    h=audit();print('RAW',h['summary'])
    p=Pack()
    print('geometry',Counter(x['type'] for x in p.geometries))
    print('material',Counter(m['type'] for m in p.materials))
    print('textures',len(h['textureHashes']),h['missedTextures'])
    print('channels',Counter(key for x in p.geometries for key in x['attributes']))
    print('origins',Counter((x.get('original') or {}).get('model','procedural') for x in p.geometries))
    p.close()
