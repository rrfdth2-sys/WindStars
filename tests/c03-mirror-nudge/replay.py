"""Replay the shipped Mirror K input handlers with the existing private CPU host.
No game state setters. Node receives only a schedule of pointer, focus, UI and frame events.
"""
from pathlib import Path
from hashlib import sha256
import gzip, json, os, re, subprocess, sys

if not __debug__: raise RuntimeError("Run without -O")
SCRIPT = Path(__file__).resolve().parent
MOBILE = '5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
MAIN = 'ef7cc22ccd2dd6a3885212f5bb96ba856edc47e78fba57d2c23f6963b4dda517'
GAME = '7993754669f1a275eccccd4e6cfab22541daa711879897129121539d53218c31'
WEB = '9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
MODEL = 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'


def sha(b):
    return sha256(b).hexdigest()


def sub(s, before, after):
    assert s.count(before) == 1, before[:65]
    return s.replace(before, after)


def span(s, start, end):
    i = s.index(start)
    return s[i:s.index(end, i + len(start))]


def tree(root):
    return {f.relative_to(root).as_posix(): f.read_bytes() for k in root.iterdir() if k.name != 'node_modules'
            for f in ([k] if k.is_file() else k.rglob('*')) if f.is_file()}


def digest(files):
    h = sha256()
    for key, b in sorted(files.items()):
        h.update(key.encode() + b'\0' + b + b'\0')
    return h.hexdigest()


def check(root):
    files = tree(root)
    proof = json.loads(files['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
    assert len(files) == 861 and len(proof['files']) == 87
    assert all(sha(files[key]) == h for key, h in proof['files'].items())
    assert sha(files['src/game.ts']) == GAME
    assert sha(files['src/physics.ts']) == '7beee52c5558f34252a57da25db0ddc16fcb5590850c75c1696ec313ec8fb89c'
    return files


def source(mobile, dest):
    files = check(mobile / 'coach')
    assert digest(files) == MOBILE
    assert sha(files['src/main.ts']) == MAIN
    assert not dest.exists()
    dest.mkdir(mode=0o700, parents=True)
    for key, b in files.items():
        t = dest / 'coach' / key
        t.parent.mkdir(parents=True, exist_ok=True)
        t.write_bytes(b)
    deps = dest / 'coach/node_modules'
    deps.mkdir()
    for item in (mobile / 'coach/node_modules').iterdir():
        if not item.name.startswith('.'):
            (deps / item.name).symlink_to(item.resolve(), target_is_directory=item.is_dir())
    flags = (mobile / 'flags.json').read_bytes()
    assert sha(flags) == 'c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
    (dest / 'flags.json').write_bytes(flags)
    assert check(dest / 'coach') == files


def prepare(mobile, root, out, scenario):
    files = check(root)
    original = check(mobile / 'coach')
    assert digest(original) == MOBILE
    changed = sorted(k for k in files if original.get(k) != files[k])
    assert changed in ([], ['src/main.ts', 'tools/m04-69.mjs'])
    src = files['src/main.ts'].decode()
    web = mobile / 'web1/runner/web'
    assert sha((web / 'liora.glb').read_bytes()) == MODEL
    assert subprocess.check_output(['node', 'play.mjs', '--verify'], cwd=web.parent, text=True).strip() == 'OK 101 ' + WEB
    ref = mobile / 'menu'
    b = (ref / 'bindings.ts').read_text()
    assert sha(b.encode()) == '42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6'
    host = (ref / 'host.mjs').read_text().split('const run=async')[0]
    base = json.loads(span(host, 'const base={', ',{web,disk,flora}=base').split('=', 1)[1])
    assert Path(base['web']).resolve() == web.resolve()
    assert sha(Path(base['disk']).read_bytes()) == '5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
    assert sha(Path(base['flora']).read_bytes()) == '6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
    pinned = sha(host.replace(json.dumps(base), '<paths>').encode())
    assert pinned == '33295ee8060ae184aa202471cbaffb5631cfcf2a29457203f44ea4cd9c628416', pinned
    flags = json.loads(span(host, 'const flags={', ';\nfunction browserAdapter').split('=', 1)[1])
    assert len(flags) == 57 and flags == json.loads((mobile / 'web1/observed.json').read_bytes())['effective']
    host = sub(host, 'getBoundingClientRect(){return {width:844,height:390,left:0,top:0}}',
               'getBoundingClientRect(){return this===document.getElementById("stick")?'
               '{width:110,height:110,left:32,top:248}:{width:844,height:390,left:0,top:0}}')
    host = sub(host, 'controls=makeControls({game,', 'controls=makeControls({canvas,step:(await mod("physics")).step,game,')
    b = sub(b, 'phys,controls,T})', 'phys,controls,T,canvas,step})')
    b = sub(b, ' const pointers=new Map()', ' const hypot=Math.hypot;let onblur,distance=6.25')
    # Include the original mode switch, camera, touch, owner and focus handlers, and actual simulate().
    handlers = span(src, '  const commands: Record', '    world.tick(p);')
    b = sub(b, span(b, '  const commands: Record', '    world.tick(p);'), handlers)
    b = sub(b, '  read:()=>({keys:Array.from(keys),stickX,stickY,yaw,stickId})', '''
  mode:()=>swordMode.click(),
  blur:()=>onblur(),
  send(k,id,type,x,y,source='touch',timeStamp=0,isPrimary=true){
    if(type==="pointerdown")window.dispatchEvent(new Event('pointerdown'))
    const target=k==="world"?canvas:el(k)
    if(type==="lostpointercapture")target.releasePointerCapture(id)
    target["on"+type]?.({pointerId:id,button:0,timeStamp,isPrimary,pointerType:source,type,clientX:x,clientY:y})
    if(type==="pointerup"||type==="pointercancel")target.releasePointerCapture(id)
  },
  read:()=>({keys:[...keys],stickX,stickY,stickId,heading,directed,yaw,pitch,distance,
    cameraFingers:pointers.size,up,down,attack:attackOwner??null,mode:game.courtSkills})''')
    frame = span(src, '    let dt = clamp((now - last) / 1000, 0, 0.1);', '    let region = area(p.x, p.z, p.y),')
    assert frame == span(original['src/main.ts'].decode(), '    let dt = clamp((now - last) / 1000, 0, 0.1);',
                         '    let region = area(p.x, p.z, p.y),')
    # The real accumulator is visible to simulate(). Keep the same binding in this module.
    # Separate animation timestamp, event timestamp and wall receipt for the CPU replay only.
    b = 'let acc=0, wall=0; const performance={now:()=>wall};\n'+b
    b += '''
export function scheduler(clamp,step,simulate,flags) {
  let last=0,t=0,ms=0,hour=0,fixed=0
  const dialog={open:false},input=()=>({checked:false})
  const renderer={info:{reset(){}}},frameMeter={begin(){},simBegin(){},fixed(){fixed++},simEnd(){}}
  return (now:number,received:number)=>{
    wall=received
''' + frame.replace('import.meta.env.', 'flags.') + '''
    return {ms,dt,acc,fixed}
  }
}
'''
    tape = (SCRIPT / 'schedule.mjs').read_text()
    if scenario=='detail':
        tag = "  }else if(profile==='edges'){"
        tape = sub(tape, tag, (SCRIPT / 'detail.mjs').read_text() + tag)
    host += '\n' + tape
    assert all(s not in host for s in ('game.warp(', 'g.warp(', 'game.p.set(', 'g.p.set(', 'game.p.copy(',
                                        'setTranslation(', 'setNextKinematic', 'setEnabled(', 'setVelocity(', 'shaft.request('))
    config = dict(source=digest(files), scenario=scenario, main=sha(files['src/main.ts']), game=GAME, model=MODEL,
                  baselineWeb=WEB, flags=len(flags), host=pinned, input=sha(handlers.encode()),
                  bindings=sha(b.encode()), frame=sha(frame.encode()), schedule=sha(tape.encode()))
    out.mkdir(mode=0o700)
    (out / 'node_modules').symlink_to(root / 'node_modules')
    (out / 'host.mjs').write_text(host)
    (out / 'bindings.ts').write_text(b)
    if scenario == 'hit':
        archive = SCRIPT.parents[1] / 'checks/c03-quad-web-20261229/quad.json.gz'
        raw = gzip.decompress(archive.read_bytes())
        assert sha(raw) == '8a55d20ce0c116cc7a1ed37fcfbdde6ad09cf1fdfd1301827bb5d2953bff622d'
        edges = [[e[k] for k in ['step','control','id','type','x','y']] for e in json.loads(raw)['events'][:19]]
        (out / 'approach.json').write_text(json.dumps(edges))
    (out / 'config.json').write_text(json.dumps(config))
    env = dict(HOME=str(out), LANG='C.UTF-8', NODE_ENV='production', PATH=os.environ['PATH'], GOMAXPROCS='1',
               UV_THREADPOOL_SIZE='1', RAYON_NUM_THREADS='1', OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1')
    subprocess.run(['node', '--check', out / 'host.mjs'], env=env, cwd=root, check=True)
    subprocess.run(['node', '--v8-pool-size=1', out / 'host.mjs', out], env=env, cwd=root, check=True)
    assert check(root) == files


if __name__ == '__main__':
    mode, src, work, *cases = sys.argv[1:]
    src, work = Path(src).resolve(), Path(work).resolve()
    if mode == 'copy':
        source(src, work)
    elif mode == 'run':
        for case in cases:
            prepare(src, work / 'coach', work / case, case)
    else:
        raise ValueError(mode)
