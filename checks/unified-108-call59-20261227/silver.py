"""Run identical short prefixes of the original silver trip on exact R8-108 and the new candidate."""
from build import *
import math
YARD='b6a86dc37eff78cfb25bda4acac2088ffd0f95f390c934f65bc5db8d733be13c'
SEED='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
LENGTH=1680
def prepare(ref,game):
    files=inventory(game/'coach');rec=j(game/'result.json')
    assert tree(files)==rec['source'] and webhash(inventory(game/'runner/web'))==rec['web']
    assert webhash(inventory(game/'runner/runtime'))==RUNTIME and h(game/'runner/play.mjs')==rec['launcher']
    assert len(rec['observed']['effective'])==55 and proof(files)[1]['flags']==rec['observed']['flags']==j(game/'flags.json')
    y=pin(ref/'yard.mjs',YARD).decode()
    pin(ref/'complete.local.json','c25a8cd57d1904fbd5d658102f8ad6cc740b38715f234bc852ae378a4e319b3e')
    old=j(ref/'complete.local.json')
    assert old['state']=='PASS_RIDE' and old['ticks']==5063 and old['flags']==rec['observed']['effective']
    y=swap(swap(y,old['source'],rec['source']),old['inputs']['manifest'],rec['web'])
    start=y.index(',changes:')+len(',changes:');end=y.index(',\n  scope: field',start)
    info=json.loads(y[start:end])
    assert info==old['changes']
    edit=set(FILES+[LOCK,'src/cartography/m02-dry-step.ts'])
    assert all(sha(files[k])==val for k,val in info.items() if k not in edit)
    y=swap(y,y[start:end],compact(info|{k:sha(files[k]) for k in sorted(edit)}).decode())
    y=swap(y,'  rail = await openM02WorldRail({','  rail = await openM02WorldRail({\n    dryGroundWorld:world,')
    y=swap(y,'    assert.equal(record.legacyCount,8);',"""    assert.equal(record.legacyCount,8);
    assert(!phys.railWindow&&phys.chunks.size===9&&!rail.calling?.());
    assert.equal(s.active,106);assert(!s.fallback&&!guard.fallbacks);
    const {motion:m,cabin:c85}=record.perf;
    assert(!m.refused&&!m.revokes&&!m.revoked&&!m.reason&&!c85.failure);""")
    start=y.index("        stepUntil('east',()=>q().phase==='east',1400);")
    end=y.index('  checkpoint();reads.rawHash=',start)
    y=y[:start]+"""        stepUntil('outbound-prefix',()=>report.ticks===1680,150);
        assert(q().phase==='outbound'&&q().v>1&&q().lock&&!q().door&&q().same&&q().receiver);
        mark('outbound-prefix',{speed:q().v,at:q().s});
      }
    }
  }
"""+y[end:]
    y=swap(y,"  assert(!q().door&&!q().fixed&&q().blocked===2&&phys.grounded&&!rail.busy());",
        "  assert(!q().door&&q().seat.phase==='seated'&&rail.busy()&&lockedTicks===92);")
    y=swap(y,"  report.state='PASS_'+lane.toUpperCase();","  report.state='PASS_PREFIX_1680';")
    return {'yard.mjs':y.encode(),'host.ts':pin(ref/'host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),
        'input.json':pin(ref/'input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')}
def run(ref,game,w,seed,out):
    assert h(seed)==SEED
    scripts=prepare(ref,game);out.mkdir()
    for k,v in scripts.items():put(out/k,v)
    cmd=['node',out/'yard.mjs',game/'coach',game/'runner/web',w/'base/inputs/field-habitat-v1/districts.json',w/'base/inputs/flora.json',seed]
    subprocess.run(cmd,cwd=game/'coach',env=env(out),check=True)
    assert tree(inventory(game/'coach'))==j(game/'result.json')['source']
def rows(out):
    src=j(out/'complete.local.json')
    raw=b''.join(p.read_bytes() for p in sorted(out.glob('steps-*.local.jsonl')))
    assert sha(raw)==src['reads']['rawHash']
    data=[json.loads(x) for x in raw.splitlines()]
    assert len(data)==src['ticks']
    for x in data:
        assert all(math.isfinite(t) and t>=0 for t in x.pop('time'))
    return data[:LENGTH],src
def verify(ref,base,p):
    archive,old=rows(ref); sets=[];digests=[]
    for sub,game in [('silver108',base),('silver59',p/'candidate')]:
        r=p/sub; material=prepare(ref,game)
        assert all((r/k).read_bytes()==v for k,v in material.items())
        data,meta=rows(r)
        assert meta['state']=='PASS_PREFIX_1680' and meta['ticks']==LENGTH and len(data)==LENGTH
        assert meta['flags']==old['flags'] and meta['tour']['quality']==2 and meta['tour']['collisionDelta']==0
        assert meta['reads']['legacy']==8 and not meta['walk']['firstFailure'] and not meta['walk']['firstFallback']
        for i,row in enumerate(data,1):
            assert row['steps']==row['solves']==row['n']==i and row['active']==106 and not row['fallback'] and not row['guardFallbacks']
            assert row['buffers']==[True,True] and row['vehicles']==5 and row['lifts']==2 and row['legacyCount']==8
            m=row['perf']['motion'];c=row['perf']['cabin']
            assert not (m['revokes'] or m['refused'] or m['reason'] or m['revoked'] or c['failure'])
            assert c['live']==(i>=1589)
            if i>=1589:
                q=row['coach'];assert q['same'] and q['receiver'] and q['lock'] and not q['door'] and not row['enabled']
                assert c['members']==16 and m['run'] and q['seat']=='seated'
        skin=[]
        for v in data:
            z=v['support6']
            if not z:continue
            # Use the archived extract.mjs definition for a top-face contact. Keep edge hits as separate evidence.
            xyz=z['topLocal']; half=z['half']
            face=abs(xyz[1]-half[1])<.0001 and all(abs(xyz[i])<half[i]-.0001 for i in (0,2)) and z['normalDot']>.999 and z['normalY']>.94
            if not face or abs(z['gap']-z['offset'])>.002:continue
            assert abs(z['gap']-.012)<.0005
            assert z['enabled'] and z['normalY']>.946 and abs(z['normalDot']-1)<1e-5 and abs(xyz[1]-half[1])<1e-5
            assert min(half[i]-abs(xyz[i]) for i in (0,2))>.009 and v['ground'] and v['computed'] and not v['climb']
            skin.append(v['n'])
        assert skin==[466,467,468,469]
        sets.append(data)
        digests.append(dict(source=meta['source'],web=meta['inputs']['manifest'],driver=h(r/'yard.mjs'),raw=meta['reads']['rawHash'],
             allButTiming=sha(compact(data)),input=sha(compact([z['input'] for z in data])),trace=meta['path']['trace'],coachTrace=meta['path']['coachTrace']))
    for i,(x,y) in enumerate(zip(*sets),1):assert x==y,(i,[k for k in x if x[k]!=y[k]])
    a,b=sets
    changes=sorted({k for x,y in zip(a,archive) for k in x.keys()|y.keys() if x.get(k)!=y.get(k)})
    assert not changes,changes
    frames=[1,460,461,466,467,468,469,666,667,1000,1358,1362,1453,1588,1589,1680]
    points=[{k:b[n-1][k] for k in ('n','ground','active','label','enabled','busy','support6','coach','perf')} for n in frames]
    out=dict(status='PASS_PREFIX',reference=YARD,seed=SEED,sources=digests,stepsEach=LENGTH,solvesEach=LENGTH,quality=2,
        compared='All fields except time. Same as recorded 103 prefix and fresh 108, including exact inputs.',
        historical103Differences=changes,changedFields=[],commands=sum(len(x['input'][1]) for x in b),
        activeRange=[min(z['active'] for z in b),max(z['active'] for z in b)],fallbacks=0,legacy=8,
        cabinLive=sum(x['perf']['cabin']['live'] for x in b),motionLive=sum(x['perf']['motion']['run'] for x in b),
        walking=sum(x['computed'] is not None for x in b),grounded=sum(x['computed'] is True for x in b),
        tread=meta['walk']['tread'],buffers=2,vehicles=5,lifts=2,clicks=meta['reads']['clicks'],samples=points)
    save(p/'silver.json',out)
    print('PASS',digests)
if __name__=='__main__':
    ref,base,p,w,seed=[Path(x).resolve() for x in sys.argv[2:]]
    if sys.argv[1]=='verify':verify(ref,base,p)
    else:
        assert sys.argv[1] in ('silver108','silver59')
        run(ref,base if sys.argv[1]=='silver108' else p/'candidate',w,seed,p/sys.argv[1])

