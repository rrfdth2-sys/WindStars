"""Pin previous driving scripts. Record the two production hooks during M02-56 touch."""
from north import *
def create(a,u,v,game,dest):
    meta=verify(game)
    prior=j(u/'build.json')['on']
    source=a/'private/drivers';t=a/'checks/unified-96-speed53-20261227'
    previous=j(t/'build.json');pins=j(t/'drivers.json')
    def prior101(k):return pin(source/k,pins[k]).decode()
    stock=prior101('web.mjs')
    js=(v/'again.mjs').read_text()
    for k in ('web','source','launcher','reference'):js=sub(js,prior[k],meta[k])
    js=sub(js,'build.flags===36','build.flags===38&&build.effective===55')
    js=sub(js,'query:!!c.__p0Query56',"""query:!!c.__p0Query56,
    motion83:typeof c.__p0Motion83==='function',cabin85:typeof c.__p0Cabin85==='function',
    speed:[...document.querySelectorAll('[data-m02="speed"]')].map(e=>[e.min,e.max,e.step,e.getAttribute('aria-label')])""")
    js=sub(js,' info.environment=environment;',""" assert(environment.motion83&&environment.cabin85)
 assert.deepEqual(environment.speed,[['0.5','3.1','.1','目标车速（米每秒）']])
 info.environment=environment;""")
    js=sub(js,'return {serial:f?.serial,step:p.steps,',"""return {motion83Fault:c.__p0Motion83().revokes||c.__p0Motion83().refused,cabin85Fault:c.__p0Cabin85().failure,
     serial:f?.serial,step:p.steps,""")
    js=sub(js,"assert(frames.every(q=>!q.block", "assert(frames.every(q=>!q.motion83Fault&&!q.cabin85Fault&&q.active>0&&q.active<7784&&!q.block")
    js=sub(js,"assert.equal(sha(checkpoint),clean.slot)","""assert.equal(sha(checkpoint),clean.slot)
assert.equal(sha(read(join(walk,'walk.json'))),'f7458fa84418c806fb7b0bc393b8a1d9317866da9cb685cd9fd9692ccea9a550')
assert.equal(sha(read(join(walk,'position.local.json'))),'b83eb6e5e868ab7639b2cb5e344d0fe87546df46ca2badcba5d32232e5f4a771')
assert.equal(build.observed.effective.VITE_WS_M02_PRIVATE_DRY_GROUND,'1')
assert.equal(build.observed.effective.VITE_WS_M02_UNIFIED_RIDER_SPEED,'1')""")
    put(dest/'again.mjs',js.encode())
    for name in ('land-again.mjs','walk.mjs'):put(dest/name,(v/name).read_bytes())
    for k in ('web','source','launcher','reference'):stock=sub(stock,previous[k],meta[k])
    stock=sub(stock,"assert.equal(build.effective,54)","""assert.equal(build.effective,55)
assert.equal(build.observed.effective.VITE_WS_M02_PRIVATE_DRY_GROUND,'1')""")
    stock=sub(stock,"['assets/index.css','assets/m02-dual-entry.js']",compact(meta['contentChanges']).decode())
    stock=sub(stock,'assert.equal(build.delta,sha(',f"assert.equal(build.delta,'{meta['delta']}')\nassert.equal('{previous['delta']}',sha(")
    put(dest/'web.mjs',stock.encode())
    for k in ['legacy.py','verify.py','rail.css']:
        put(dest/k,prior101(k).replace(WEB,NEW).replace(previous['launcher'],LAUNCHER).encode())
    for k in ['again.mjs','land-again.mjs','walk.mjs','web.mjs']:subprocess.run(['node','--check',dest/k],check=True)
    reg=prior101('regression.mjs')
    reg=sub(reg,"for(const k of frozen)assert.equal(hash(read(join(code,k))),orig[k])",
       """assert.equal(hash(read(join(candidate,'manifest.json'))),'"""+NEW+"""')
for(const k of frozen)assert.equal(hash(read(join(code,k))),k==='src/main.ts'?'"""+meta['changedSource'][MAIN]+"""':orig[k])""")
    put(dest/'regression.mjs',reg.encode())
    ref=inventory(a/'private/merge/candidate/coach')
    assert tree(ref)==BASE
    save(game.parent/'base/source.manifest.json',{k:sha(b) for k,b in sorted(ref.items())})
    audit=(t/'audit_web.py').read_text()
    audit=sub(audit,'from derive import *','from derive import *\nfrom pathlib import Path\nhere=Path(__file__).resolve().parent\nCANDIDATE="'+NEW+'"\nSOURCE="'+SRC+'"')
    audit=sub(audit,previous['launcher'],LAUNCHER)
    put(dest/'audit_web.py',audit.encode())
    save(dest/'drivers.json',{name:h(dest/name) for name in pins})
    print(json.dumps({k:sha(b) for k,b in sorted(inventory(dest).items())},indent=2))
if __name__=='__main__':create(*(Path(s).resolve() for s in sys.argv[1:]))
