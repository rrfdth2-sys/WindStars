"""Pin private distributions, rehash on disk, never modify an existing build.
python packages.py ../original-parent . [--unpack-candidate]
"""
from pathlib import Path, PurePosixPath
from hashlib import sha256
from zipfile import ZipFile
import json,sys
assert not sys.flags.optimize
def digest(data):return sha256(data).hexdigest()
def inventory(root):
    files=[]
    for p in sorted(root.rglob('*'),key=lambda x:x.relative_to(root).as_posix()):
        assert not p.is_symlink() and p.resolve().is_relative_to(root.resolve())
        if not p.is_file():continue
        data=p.read_bytes()
        files.append(dict(name=p.relative_to(root).as_posix(),bytes=len(data),sha256=digest(data)))
    return files
def compact(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
A=dict(build='8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e',files=121,web=98,bytes=17788888,
       sha256='8f8d080a34fe7556e3e644f89116e278ea5cd2f1bff10ceb8e8235e875a9e1f9',
       launcherSHA='7728bddf72d9c5d562b7d6821b8f2e66db957d6bd34cd013c87d54be8eafe2ef',
       webReceipt='7ff58e7010d06540ec1e2c100a1f69ad85a4e293e558eb5e3a25cb5840f9f840')
B={
  "build": "e80cf126f4fd41af935e9f488ead40f6c829f030dd77b74e895079ce259c251c",
  "files": 126,
  "web": 99,
  "webReceipt": "be6fb2b1cb766a1506f55183b8efb173c6f7cc27cea019b9bde6e7b1b30ebaed",
  "runtime": 17,
  "runtimeSHA": "a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99",
  "bytes": 17802781,
  "sha256": "42fd76cc8e526bfb884e56abdaf7fa373b0d6cb810df9df8d2babcbbf0079f29",
  "launcherSHA": "dd10abf7ddd9e5bd7f415b66179b2e4ceb68a4da68f7ab8828eb7d86581e73c5",
  "cmdSHA": "ee051c24498304c178c987a6e5f1a26e8cd603502c9f1ecebc1be957a53704d8",
  "guideSHA": "16fe1a1178ae129989cbcd3749363b964c7e5e60bdd174a929f261a5ad1c1090",
  "tools": {
    "Check-First-Turn.cmd": "d200346fb32e410411dd3136021efb313f94c48504ca79a943dbc56ed91add1a",
    "retest.mjs": "aa29badb05ca62865afb4f0bd413bd91db0e5f257f5a3d773bd3b7ab00f5b587",
    "probe.mjs": "b317cf11f47eae374f8ae809b76d42109082f7d9e6664eb09f2b8964f9e14fad",
    "report.mjs": "ddf2b24dc78bd112413265ccf4ba7b02ccb8b3a22662c6f69e3db3dbd6e7d9f1"
  }
}
def verify(base,name,spec,size,src):
    base=base.resolve()
    root=base/name
    package=base/(name+'-Web.zip')
    assert package.stat().st_size==spec['bytes'] and digest(package.read_bytes())==spec['sha256']
    with ZipFile(package) as z:
        names=z.namelist()
        assert z.testzip() is None and len(names)==len(set(n.casefold() for n in names))==spec['files']
        for n in names:
            p=PurePosixPath(n)
            assert p.parts[0]==name and n==p.as_posix() and '..' not in p.parts and ':' not in n and chr(92) not in n
            assert (base/n).resolve().is_relative_to(root.resolve()) and not z.getinfo(n).is_dir()
        if spec is B and '--unpack-candidate' in sys.argv:
            root.mkdir(exist_ok=False)
            z.extractall(base)
        for n in names:assert z.read(n)==(base/n).read_bytes()
        extras=[p.relative_to(base).as_posix() for p in root.rglob('*') if p.is_file() and p.relative_to(base).as_posix() not in names]
        assert all(Path(x).parent==Path(name) and Path(x).match('turn-*.json') and spec is B for x in extras)
    manifest=inventory(root/'web')
    assert len(manifest)==spec['web'] and sum(x['bytes'] for x in manifest)==size
    assert (root/'web.manifest.json').read_bytes()==compact(manifest)
    assert digest(compact(manifest))==spec['build']
    runtime=inventory(root/'runtime')
    assert len(runtime)==B['runtime'] and digest(compact(runtime))==B['runtimeSHA']
    meta=json.loads((root/'web.json').read_bytes())
    assert meta['manifest']==dict(files=len(manifest),bytes=size,sha256=spec['build']) and meta['source']==src
    assert digest((root/'web.receipt.json').read_bytes())==spec['webReceipt']
    assert digest((root/'play.mjs').read_bytes())==spec['launcherSHA']
    if spec is B:
        for n,h in dict({'START-HERE.txt':B['guideSHA'],'Start-WindStars.cmd':B['cmdSHA']},**B['tools']).items():
            assert digest((root/n).read_bytes())==h
    print(name,spec['files'],'zip members',len(runtime),'runtime',len(manifest),'web bytes',size,spec['build'],'extra reports',len(extras))
    return {f['name']:f['sha256'] for f in manifest}
if __name__=='__main__':
    a=verify(Path(sys.argv[1]),'WindStars-R8-61',A,28047213,'7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21')
    b=verify(Path(sys.argv[2]),'WindStars-R8-61-R',B,28051685,'7a309dd509dd8a555ee378b5729288846089d7e600371b7ec22af2a9c2dd47d7')
    print('Identical Web files',sum(v==b.get(k) for k,v in a.items()))
    print('Changed files',sorted(k for k,v in b.items() if v!=a.get(k)))
