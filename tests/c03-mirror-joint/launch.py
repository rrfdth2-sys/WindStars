"""Native replay of the joint tree. State changes come from original controls, menu and physics only."""
from pathlib import Path
import sys, os, importlib.util
if not __debug__: raise RuntimeError('assertions required')
os.umask(0o077)
T=Path(__file__).resolve().parent
N=T.parent/'c03-mirror-nudge'
P=T.parent/'c03-mirror-pair'
F=T.parent/'c03-mirror-facing'
Q=T.parent/'c03-mirror-q'
sys.path.insert(0,str(Q))
import run as prior
from replay import sha, tree, digest, sub, span
assert sha((Q/'run.py').read_bytes())=='d4b865c43f37e0c39440d41b3dfb894d36d4f3f2e870cea11b34673fbe6a7495'
assert sha((F/'gestures.mjs').read_bytes())=='7c957d701f16adf5c68b950141e14181effd8c5d3da5edd73c563a17b98f5bbb'
assert sha((P/'station.mjs').read_bytes())=='7b3ed2b920cd07b50549d904668b774418951139b94c992163739b942ec966ff'
assert sha((P/'station-axes.json').read_bytes())=='135476fbbb8903536e15a7201bbf7ad6e05799cda789e84bdaa76420aaa3c7e6'
assert sha((F/'run.py').read_bytes())=='d56f34db09c44cb650cd5369acd50f7dd0574d4ded6ad0403b25b91d9dd645b9'
JOINT='8354f1e8f747af016adcd8c65d4dffc983b5fa04811f6dc31db964d99054a2d8'
GAME='1bc82bdbfecb980a264752cdf61193c5dca498317cc1cb0eb8e06956933f8fe5'
def adapter(root):
    files=tree(root/'coach')
    assert digest(files)==JOINT and sha(files['src/game.ts'])==GAME
    src=files['src/main.ts'].decode()
    expression=span(src,'    hero.root.rotation.y = ','    phys.draw(acc / step);').strip()
    assert expression=='hero.root.rotation.y = modelYaw();'
    a=(N/'replay.py').read_text()
    a=sub(a,"assert sha(files['src/game.ts']) == GAME",
          f"assert sha(files['src/game.ts']) in (GAME, '{GAME}')")
    a=sub(a,"assert changed in ([], ['src/main.ts', 'tools/m04-69.mjs'])",
          "assert changed == ['src/game.ts', 'src/main.ts', 'tools/m04-69.mjs']")
    a=sub(a,'game=GAME, model=MODEL',"game=sha(files['src/game.ts']), model=MODEL")
    key='  mode:()=>swordMode.click(),'
    a=sub(a,key,'  drawRoot(hero){'+expression+'return hero.root.rotation.y;},\n'+key)
    a=sub(a,'  read:()=>({keys:[...keys],','''  read:()=>({pending:actionTap?.kind??null,first:!!actionTap && actionTap.request===game.queue[0],
    thumb:nudge?.ticks??null,turn:dodgeTurn,keys:[...keys],''')
    return a

def schedule(case,menu):
    if case=='station':
        assert sha(menu.read_bytes())=='9129941dba75a15b5a7d4ad29b4b6c8e5d43719131b72d275376c87de2e659d9'
        src=sub((P/'station.mjs').read_text(),'// MENU FROM PERF',
                span(menu.read_text(),'// Exact production menu callbacks',' const evidence='))
        src=sub(src,'/* HISTORIC AXES */',(P/'station-axes.json').read_text().strip())
        src=sub(src,'hero.root.rotation.y=game.yaw','const display=io.drawRoot(hero);assert.equal(display,game.yaw)')
        src=sub(src,'return {n,phase,stick:', 'return {n,phase,pending:i.pending,first:i.first,thumb:i.thumb,turn:i.turn,stick:')
        src=sub(src,'   if(also){',"""   if(also==='Q'){
    fire('Q',3,'pointerdown',743,184,23);fire('Q',3,'pointerup',743,184,43)
    fire('Q',3,'lostpointercapture',743,184,43)
   }else if(also){""")
        src=sub(src,"push(true);mark('before-board')","push('Q');mark('before-board')")
        return sub(src,"assert(game.queue[0]?.code==='dodge')","assert(game.queue[0]?.code==='drive')")
    if case=='gap':
        src=prior.tape
    else:
        assert case=='hand'
        gestures=(F/'gestures.mjs').read_text()
        src=prior.prefix+gestures[:gestures.index("  trial('noStepSide'")]+(T/'hand.mjs').read_text()
    src=sub(src,'hero.root.rotation.y=g.yaw','io.drawRoot(hero)')
    # Read the same three bone vectors and combat fields as the archived facing run.
    m=span((F/'run.py').read_text(),'    const yaw=bone=>{','    rows.push({...state(),guarded,solver:seal.steps,buffers:seal.buffers,body,combat})')
    src=sub(src,'    const lock=g.foes.findIndex',m+'    const lock=g.foes.findIndex')
    return sub(src,'buffers:seal.buffers,lock,foes,time:g.time,','buffers:seal.buffers,body,combat,lock,foes,time:g.time,')

if __name__=='__main__':
    mobile,root,menu=(Path(x).resolve() for x in sys.argv[1:4])
    assert len(sys.argv[4:])==len(set(sys.argv[4:]))
    for case in sys.argv[4:]:
        folder=root/('adapter-'+case)
        folder.mkdir()
        p=folder/'adapter.py'
        p.write_text(adapter(root))
        (folder/'schedule.mjs').write_text(schedule(case,menu))
        spec=importlib.util.spec_from_file_location('joint_adapter',p)
        host=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(host)
        host.prepare(mobile,root/'coach',root/case,case)
