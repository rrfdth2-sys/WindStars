"""Validate pre-existing authorized files. Read three archive members, never unpack the game."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
import json,os,sys
SOURCE=Path(os.environ['WS_FORGE']).resolve()
WEB=Path(os.environ['WS_WEB']).resolve()
ZIP=Path(os.environ['WS_ARCHIVE']).resolve()
OUT=Path(os.environ['WS_JOB']).resolve()
FILES={
'pavilion.glb':'e0b00a21b62f9e806d8bcc8e1f578975e45d451cbbfc3a37c27c86122a28c15c',
'pavilion-far.glb':'8c96697b11121e0f7316ceb34cb9e5d54644a890ec645f1fb9fda80253f58e1a',
'scenery.glb':'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7'}
PIN={
'studio/examples/g04-host-recipes.json':'68e8353893effe49b4c273f66b97617d2bc9f6ff8afd50fcd9383c082c6dc82a',
'studio/forge/scenes.ts':'94e6a0f10c1ec2a1564b13be550a2f7f783eb0772fe331675e4b295e7da405b5',
'src/resources/registry.ts':'c21d61b2c0c1dc759a42ec8f5a98cd96329ed032d488f7fca15fddb2b0029ea2',
'src/resources/e09-data.json':'bc24e6d8efb77fa014834a648c67253ec21f6e650cde25c221b460d6dd6743c1',
'studio/forge/scatter.ts':'a5a19072ad7f5794b5a8864770042a2ab2b47b1df7ea57a2b46b4804cecab6ad',
'studio/forge/compile.ts':'80cd868039bf470b2d71b9c169b87b230bf34d0b8a854a32e0cff55d80d0e76b',
'studio/forge/editor.ts':'3f1c6533b152c15d6dd34f5de6b462df0accfd6dafc1533e57e34ec49ab7dea5',
'tools/forge.mjs':'51f2d83d38fc5d9005e6a375423f88284a1a02d8aa58c36fb336988644c4a49d',
'package-lock.json':'42709e94cc046b50e3cc48bd459e8b8b19d0668e77df05e8fe71bee9c64de30f'}
def digest(p):
    with p.open('rb') as f:
        h=sha256()
        for block in iter(lambda:f.read(1<<20),b''):h.update(block)
        return h.hexdigest()
def check():
    assert __debug__ and all(p not in OUT.parents and p!=OUT for p in (WEB,SOURCE))
    h=digest(ZIP)
    assert h=='57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4'
    with ZipFile(ZIP) as z:
        assert len(z.namelist())==127
        for key,expected in FILES.items():
            [entry]=[s for s in z.namelist() if s.endswith('/web/'+key)]
            assert sha256(z.read(entry)).hexdigest()==digest(WEB/key)==expected
    for key,expected in PIN.items():assert digest(SOURCE/key)==expected,key
    paths=sorted(x for folder in ['src','studio','tools'] for x in (SOURCE/folder).rglob('*')
                 if x.is_file() and x.suffix in ('.ts','.js','.json','.mjs','.css','.mts','.html'))
    inv={p.relative_to(SOURCE).as_posix():digest(p) for p in paths}
    for k in ['studio.html','package-lock.json']:inv[k]=digest(SOURCE/k)
    tree=sha256(json.dumps(inv,sort_keys=True).encode()).hexdigest()
    assert tree=='4db3ace532b21819d1c3e85197ae2e3311abf6d88a3b1a37ac2802a5b35de19c','Use the pinned Studio host'
    return {'base':'63de75b59f15aaf1cebbc80daa60313360e010ab','webPackageSHA256':h,
      'previous':'088a9354f4f7632decec0664436c6e36489f220b','webAssets':FILES,
      'authoringSource':'7af70d50a5335db3a90c691e0fb26a9b685c16b4','authoringInputs':PIN,
      'sourceFilesChecked':len(inv),'authoringTreeSHA256':tree}
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Assertions required')
    proof=check();target=OUT/'sources.json'
    if target.exists():assert json.loads(target.read_text())==proof,'Pinned source changed'
    else:
        with target.open('x') as f:json.dump(proof,f,indent=2);f.write('\n')
    print('PINNED',proof['sourceFilesChecked'],proof['authoringTreeSHA256'])
