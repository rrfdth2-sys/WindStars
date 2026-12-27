"""Verify the original sources. Adapt the existing native host to the candidate hashes."""
from integrate import *
folder=Path(__file__).resolve().parent
def once(s,x,y):
    assert s.count(x)==1,x
    return s.replace(x,y)
if __name__=='__main__':
    a,b,ui,u,hist,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
    origin=a/'checks/unified-101-stop55-20261227'
    latest=b/'checks/unified-103-stop57-20261227'
    roots={f.name:f for f in [origin,latest,u,hist,ui/'checks/unified-103-entry-20261227']}
    for item in j(folder/'upstream.json'):
        parts=item['path'].split('/')
        p=roots[parts[1]]/parts[2] if len(parts)>1 else b/parts[0]
        raw=p.read_bytes()
        assert sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==item['blob'],p
    meta=j(folder/'build.json');prev=j(origin/'build.json')
    assert meta==j(out/'candidate/result.json') and meta['reference']==j(latest/'build.json')['web']
    driver=pin(a/'private/drivers/host.mjs','8f6e8589835bd3daf7edc70c35f5270226a53f1ca6e4486986c3ac7307d6ee37').decode()
    for k in ['source','web','launcher','reference','baseSource']:driver=once(driver,prev[k],meta[k])
    driver=once(driver,'assert(!d.m02Blocker)',"if(d.m02Blocker)assert(globalThis.obstacleCase&&d.m02Blocker==='m02.visible.obstruction', d.m02Blocker)")
    put(out/'drivers/host.mjs',driver.encode())
    put(out/'drivers/native.mjs',(folder/'native.mjs').read_bytes())
    for f in ['host.mjs','native.mjs']:subprocess.run(['node','--check',out/'drivers'/f],check=True)
    print('checked upstream',len(j(folder/'upstream.json')),'host',sha(driver.encode()))
