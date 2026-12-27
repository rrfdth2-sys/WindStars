"""Read only the closed package launch, the original 101 and two production outputs. No new game run."""
from pack import *
from check_private import check
def inspect(p,logs,base):
    current=p/'merge/candidate'
    assert verify(current)==j(here/'build.json')
    old=inventory(base/'coach');new=inventory(current/'coach')
    assert tree(old)==BASE and tree(new)==SRC
    paths=sorted(k for k in old if k.startswith(('src/preview/m04-d/','src/preview/m04-tour/')))
    assert len(paths)==13
    paths += [CHOICE,CSS,'src/physics.ts','src/core/save.ts','src/core/u01-v2-copy.ts','src/world/sealed-cells.ts',
        'src/world/p0-owner53.ts','src/cartography/rail-cart.ts','src/cartography/rail-hold.ts',
        'src/cartography/m02-through-service.ts','src/cartography/m02-automatic-lap-host.ts']
    assert all(old[k]==new[k] for k in paths)
    prior=inventory(base/'runner/web')
    assert webhash(prior)==WEB
    rec=j(here/'zip-receipt.json')
    package=p/'package'/rec['archive']
    assert check(package)==rec['sha256']
    with ZipFile(package) as z:
        root=rec['name']+'/web/'
        latest={k[len(root):]:z.read(k) for k in z.namelist() if k.startswith(root)}
    assert latest==inventory(current/'runner/web')==inventory(p/'repro/candidate/runner/web')
    oldWeb=normalize(prior);web=normalize(latest)
    fixed=['assets/index.css','assets/sealed-cells.js','assets/p0-owner53.js','assets/p0-query56.js','assets/p0-warm59.js',
       'assets/p0-terrain59.js','assets/silver-ridge.earthwork.js','assets/rapier-wasm.js','assets/three.js','liora.glb']
    assert all(web[k]==oldWeb[k] for k in fixed)
    assert b'__p0Motion83' in web[fixed[1]] and b'__p0Cabin85' in web[fixed[2]]
    # Resolve only the names in an index.js named import against that same build's export aliases.
    # Never rename the local binding or the imported source symbol.
    def unalias(tab,key):
        idx=tab['assets/index.js'].rsplit(b'export{',1)[1].split(b'};',1)[0]
        pairs=[pair.split(b' as ') for pair in idx.split(b',')]
        exports={parts[-1]:parts[0] for parts in pairs}
        assert len(exports)==len(pairs)
        def convert(m):
            rows=[]
            for pair in m[1].split(b','):
                fields=pair.split(b' as ')
                assert len(fields) in (1,2)
                rows.append(exports[fields[0]]+b' as '+fields[-1])
            return b'import{'+b','.join(rows)+b'}from"./index.js"'
        return re.sub(rb'import\{([^{}]+)\}from"\./index\.js"',convert,tab[key])
    aliasOnly={};rest=[]
    for key in changed(oldWeb,web):
        left,right=unalias(oldWeb,key),unalias(web,key)
        if left==right:aliasOnly[key]=sha(left)
        else:rest.append(key)
    assert 'assets/ridge.js' in aliasOnly and 'assets/m02-unified-yard.local.js' in aliasOnly
    index=web['assets/index.js'];previous=oldWeb['assets/index.js']
    # A fixed window over the tour route definitions, instructions and menu in the pinned normalized output.
    window=index[1024:16000]
    assert window==previous[1024:16000]
    labels=['六境游记','风梳双岩','沿草坡往双岩','m04-six-walks','结束指引','霞荫花湾']
    assert all(k.encode() in window for k in labels)
    record=dict(status='PASS_STATIC',source=SRC,web=NEW,originalWeb=WEB,fromArchive=rec['sha256'],
        sourceUnchanged={k:sha(old[k]) for k in paths},normalizedWebUnchanged={k:sha(web[k]) for k in fixed},
        normalizedThenIndexImportResolved=aliasOnly,otherNormalizedChanges=rest,tour=dict(offset=1024,endExclusive=16000,
          labels=labels,sha256=sha(window)),scope='Static source, resolved index import names and compiled byte window only. No claim of menu or other unobserved behavior.')
    save(here/'preserved.json',record)
    high=p/'first';w=j(high/'first.json');raw=(p/'first.log').read_text()
    guard=[json.loads(v) for v in (logs/'first-guard.log').read_text().splitlines() if v.startswith('{')]
    assert guard[0]['driver']==h(here/'first-launch.mjs') and guard[1]['state']=='idle-start' and guard[1]['markers']==0
    assert guard[-1]['state']=='closed' and guard[-1]['status']==1
    assert guard[1]['unix']>j(here/'postflight.json')['guards']['wide']['closed']
    assert w['fresh'] and not w['seeded'] and not w['errors'] and w['status']=='PARTIAL'
    assert w['launcher']==LAUNCHER and w['web']==NEW and w['source']==SRC
    assert 'Game ready. Local files loaded 89' in raw and 'page.screenshot: Timeout 55000ms exceeded.' in raw
    assert 'first-launch.mjs:67:8' in raw and 'tour ' not in raw
    assert json.loads(raw.split('spawn ',1)[1].splitlines()[0])==w['start']
    last=json.JSONDecoder().raw_decode(raw.split('\nlast ',1)[1])[0]
    png=(high/'last.png').read_bytes()
    assert w['screens']=={'last':sha(png)} and png[16:24]==bytes.fromhex('0000024000000150')
    assert w['start']['step']==72 and last['step']==168
    for q in [w['start'],last]:
        assert q['quality']=='高' and q['rigQuality']==2 and q['adaptive'] and q['offline'] and q['ground'] and not q['busy']
        assert q['bones']==65 and q['clips']==28 and q['active']==106 and q['vehicles']==5 and q['lifts']==2
        assert q['originalKeys']==0 and q['candidateKeys']==2 and q['buffers']==[True,True]
        assert q['noPublic'] and not q['routable'] and q['closed']=='m02.ridge-link.run.end'
        assert not any(q[k] for k in ['motion','cabin','guard','fallback','lost'])
    save(here/'first-partial.json',w|dict(last=last,assets=89,driver=h(here/'first-launch.mjs'),archive=h(package),
        recoveryImageBytes=len(png),privateRawDigest=h(high/'first.json'),closed=guard[-1]['status'],
        reason='First screenshot timed out at 55000 ms after the game was ready. Error handler captured the grassland and a later sample. No new browser run.',
        notReached=['atlas','tour','keyboard walk']))
    print('PASS static',len(paths),len(aliasOnly),rest,'HIGH PARTIAL',w['start']['step'],last['step'])
if __name__=='__main__':inspect(*(Path(k).resolve() for k in sys.argv[1:]))
