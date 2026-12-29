"""Pin the existing private host, study and editable source. No game assets are copied."""
from pathlib import Path
import hashlib
import json
import os

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify():
    if not __debug__:
        raise RuntimeError('Enable assertions')
    four, studio, field, template, web, job = [Path(os.environ[k]).resolve(strict=True) for k in
        ('WS_FOUR','WS_STUDIO','WS_FIELD','WS_MINE_TEMPLATE','WS_WEB','WS_JOB')]
    assert all(root != job and root not in job.parents for root in (four,studio,web))
    files = [f for t in four.iterdir() if t.name!='node_modules'
             for f in ([t] if t.is_file() else t.rglob('*')) if f.is_file()]
    h = hashlib.sha256()
    for f in sorted(files, key=lambda f:f.relative_to(four).as_posix()):
        assert not f.is_symlink()
        h.update(f.relative_to(four).as_posix().encode()+b'\0'+f.read_bytes()+b'\0')
    assert len(files)==857 and h.hexdigest()=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
    assert sha(field)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
    assert sha(template)=='95c242ba7035550ed67638f76fde6c634a11f58144b9d778b91df635f89a9b7e'
    ui = {p.relative_to(studio).as_posix():sha(p)
          for sub in ('src','studio','tools') for p in (studio/sub).rglob('*')
          if p.is_file() and p.suffix in ('.ts','.js','.json','.mjs','.css','.mts','.html')}
    for key in ('studio.html','package-lock.json'):
        ui[key]=sha(studio/key)
    ui_hash=hashlib.sha256(json.dumps(ui,sort_keys=True).encode()).hexdigest()
    assert ui_hash=='4db3ace532b21819d1c3e85197ae2e3311abf6d88a3b1a37ac2802a5b35de19c'
    for name in ('scenes','editor'):
        key='studio/forge/'+name+'.ts'
        assert ui[key]==sha(four/key)
    inputs={'scenery.glb':'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7',
            'pavilion.glb':'e0b00a21b62f9e806d8bcc8e1f578975e45d451cbbfc3a37c27c86122a28c15c',
            'pavilion-far.glb':'8c96697b11121e0f7316ceb34cb9e5d54644a890ec645f1fb9fda80253f58e1a'}
    for name,value in inputs.items():
        assert sha(web/name)==value
    native={k:sha(four/k) for k in ('studio/examples/m04b-lamina.json','studio/forge/m04b-relief.ts',
             'tools/m04b-forge.mjs','src/cartography/m04b-lamina.local.ts','src/cartography/mine-kit.ts',
             'src/cartography/miner-lanterns.ts','src/cartography/karst.ts','src/cartography/excavation.ts',
             'studio/forge/compile.ts','studio/forge/editor.ts','studio/forge/scenes.ts')}
    return dict(base='63de75b59f15aaf1cebbc80daa60313360e010ab',sourceFiles=len(files),fourSourceSHA256=h.hexdigest(),
                style='95a46cc371b6d382a8535df8b5624e55a4a09f06',originalWall='c4469dc6124b38c9b4e56e85e301decc37293fa9',
                templateSHA256=sha(template),fieldSHA256=sha(field),originalModules=native,
                studio='7af70d50a5335db3a90c691e0fb26a9b685c16b4',studioInputs=len(ui),studioSHA256=ui_hash,
                studioWeb=inputs,studioCompilerSHA256=ui['studio/forge/compile.ts'])


if __name__=='__main__':
    proof=verify()
    path=Path(os.environ['WS_JOB'])/'pins.json'
    if path.exists():
        assert json.loads(path.read_bytes())==proof
    else:
        with path.open('x') as f:
            json.dump(proof,f,indent=2)
            f.write('\n')
    print('PINNED',proof['sourceFiles'],proof['studioInputs'],proof['templateSHA256'])
