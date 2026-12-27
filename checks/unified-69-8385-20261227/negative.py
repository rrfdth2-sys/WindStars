"""Run the archived unexpected-attachment control in its own Node process, outside all scored trips."""
from stage import *
def negative(src,pkg,fixture,ref,work):
    original=work/'B1'
    root=work/'B/coach'
    profile=j(work/'B/stage.json')
    assert inv(inventory(root))==profile['candidate']
    yard=pin(original/'yard.mjs','0c7e3cf9d843d37bf99bd7296421ac3ef39a27a060c56e1323c90e921188ea83').decode()
    faults=pin(ref/'85-r8/faults.mjs','89835350048635dde5c533a2fb93b4899991814f61e6018f79faf3bfabeea0e3').decode()
    snippet=faults.split('mode==="unknown"?`')[1].split('`:"";')[0]
    assert snippet.count('w.createCollider(')==snippet.count('w.removeCollider(')==1
    out=work/'unexpected'
    out.mkdir()
    for k,v in [('host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),('input.json',profile['fixture'])]:
        put(out/k,pin(original/k,v))
    start=yard.index("        stepUntil('east',")
    end=yard.index('// From the untouched default spawn.',start)
    code=yard[:start]+"""
        stepUntil('same route to injection',()=>report.ticks===1684,110);
        const x=report.negative={},unit=w.bodies.get(q().handles[1]),before=p0();
        assert(before.active===106&&!before.fallback&&canvas.__p0Cabin85().live&&unit.numColliders()===16);
        assert(q().phase==='outbound'&&q().v>0&&q().lock&&!q().door);
        checkpoint();
        """+snippet+"""
        x.immediate=p0();
        tick(8,6);
        assert(q().phase==='outbound'&&q().lock&&q().v>0&&!q().door&&q().seat.phase==='seated');
        assert(p0().fallback==='new-attachment'&&p0().active===7784&&keysOK()===8);
        assert(button('stand').disabled&&button('deploy').disabled&&!phys.capsule.isEnabled());
        x.before=before;x.restored=unit.numColliders();x.after=p0();x.retained=8;x.locked=true;x.legacy=keysOK();
        checkpoint();reads.rawHash=ledger.digest("hex");reads.parts=part;
        report.state='PASS_NEGATIVE_ONLY';
      }
    }
  }
}

"""+yard[end:]
    put(out/'yard.mjs',code.encode())
    argv=['nice','-n','17','node',str(out/'yard.mjs'),str(root),str(pkg/'web'),str(src/'inputs/field-habitat-v1/districts.json'),str(src/'inputs/flora.json'),str(fixture/'seed.json')]
    subprocess.run(argv,env=env(out),cwd=root,check=True)
    assert inv(inventory(root))==profile['candidate']
    run=j(out/'complete.local.json')
    assert run['state']=='PASS_NEGATIVE_ONLY' and run['ticks']==1692
    def rows(d):
        data=b''.join(i.read_bytes() for i in sorted(d.glob('steps-*.local.jsonl')))
        assert sha(data)==j(d/'complete.local.json')['reads']['rawHash']
        return [json.loads(q) for q in data.splitlines()]
    baseline,actual=rows(original),rows(out)
    assert len(actual)==1692
    for x,y in zip(baseline[:1684],actual[:1684]):
        x.pop('time');y.pop('time');assert x==y,x['n']
    for y in actual[1684:]:
        assert y['active']==7784 and y['fallback']=='new-attachment' and y['buffers']==[True,True]
        assert y['vehicles']==5 and y['lifts']==2 and y['coach']['lock'] and y['coach']['receiver']
    save(out/'negative.json',dict(status=run['state'],scope="Separate in-memory world only. Not included in positive steps or timing.",source=profile['candidate'],
         originalDriver=h(original/'yard.mjs'),driver=sha(code.encode()),guardScript=sha(faults.encode()),mutationFragment=sha(snippet.encode()),
         raw=run['reads']['rawHash'],matchBeforeExceptTime=1684,observedFirstFull=run['reads']['firstFallback'],outcome=run['negative']))
    print(j(out/'negative.json'))
if __name__=='__main__':negative(*(Path(k).resolve() for k in sys.argv[1:]))
