"""Adapt both M02-55 native hosts to the compiled candidate. Keep the exact driving and cold-start inputs."""
from compose import *
from derive import sub
SRC='ad821900819bd171a302fe0b07a2212e85cb8e04ee19531894bfab0506e6a42f'
NEW='8f4c748acd67bd7522f91d62f39583c7ceb607a872567e5d756787d5d4c99712'
LAUNCHER='1518cf34d25f0d1db6e9bcf5dd319145723e844348251a3c3d5e44ad02d9de5e'
def verify(game):
    out=j(game/'result.json')
    assert out['source']==SRC==tree(inventory(game/'coach')) and out['web']==NEW==webhash(inventory(game/'runner/web'))
    assert out['launcher']==LAUNCHER==h(game/'runner/play.mjs') and out['observed']==j(game/'runner/observed.json')
    assert out['observed']['flags']==proof(inventory(game/'coach'))[1]['flags']==j(game/'flags.json')
    assert out['flags']==38 and out['effective']==55 and out['privateGround']
    return out
def run(b,game,dest):
    audit=verify(game);u=b/'checks/m02-55-69'
    base55=j(u/'build.json')['on']
    for name,codehash in [('host.mjs','2ba18d324008cf4520da00993455cc60d03c267c364e5e23c3e969ff2ecf2e00'),
                           ('coldhost.mjs','79dc585526306ad4061984e061abd87d95ddbeba577c6cb57bb45134a2bed41d')]:
        js=pin(b/'local'/name,codehash).decode()
        js=sub(sub(js,base55['baseSource'],BASE),base55['reference'],WEB)
        js=sub(js,'assert.equal(t.hash,build.source)',f"""assert.equal(t.hash,build.source)
 assert(enabled&&t.count===854&&t.hash==='{SRC}'&&build.web==='{NEW}')
 assert.equal(sha(read(join(candidate,'runner/play.mjs'))),'{LAUNCHER}')
 assert.equal(sha(read(join(web,'liora.glb'))),'{MODEL}')""")
        js=sub(js,"const baseFlags={...spec.flags,WS_M02_UNIFIED_RIDER_SPEED:'1'}",
             "const baseFlags={...spec.flags,WS_M02_UNIFIED_RIDER_SPEED:'1',VITE_WS_PRIVATE_P0_MOTION_83:'1',VITE_WS_PRIVATE_P0_CABIN_85:'1'}")
        js=sub(js,"assert.equal(Object.keys(baseFlags).length,enabled?36:35)","""assert.equal(Object.keys(baseFlags).length,38)
 assert.deepEqual(baseFlags,build.observed.flags)
 assert.equal(Object.keys(build.observed.effective).length,55)""")
        js=sub(js," sub('cacheDir:",''' sub('function browserAdapter(web){','assert.deepEqual(Object.fromEntries(Object.entries(flags).map(([k,v])=>["VITE_"+k,v])),'+JSON.stringify(build.observed.effective)+');\\nfunction browserAdapter(web){')
 sub('cacheDir:''')
        js=sub(js,'const originalStep=w.step',"""const counts={}, legacyWrites=new Set()
  const originalStep=w.step""")
        js=sub(js,'stats.ticks++;guard()',"""stats.ticks++;const sample=guard()
     counts[sample.active]=(counts[sample.active]||0)+1
     const m=canvas.__p0Motion83(),c=canvas.__p0Cabin85()
     assert(!m.refused&&!m.revokes&&!m.revoked&&!m.reason&&!c.failure)
     for(const [k,v] of Object.entries(legacy))assert.equal(localStorage.getItem(k),v)
     for(const k of globalThis.changed54)legacyWrites.add(k)
     assert(!d.m02Blocker)""")
        js=sub(js,"stats.saves=globalThis.changed54.length;", """assert([...legacyWrites].every(k=>[prefix+slot,prefix+'wind-stars-v1'].includes(k)))
  stats.ownKeys=legacyWrites.size;stats.activeSteps=counts;stats.effective=55;stats.legacyChecks=stats.ticks*6
  stats.saves=globalThis.changed54.length;""")
        put(dest/name,js.encode())
    for k in ['drive.mjs','cold.mjs']:put(dest/k,(u/k).read_bytes())
    for k in ['drive.mjs','cold.mjs','host.mjs','coldhost.mjs']:subprocess.run(['node','--check',dest/k],check=True)
    print(json.dumps({k:h(dest/k) for k in ['drive.mjs','cold.mjs','host.mjs','coldhost.mjs']},indent=2))
if __name__=='__main__':run(*(Path(s).resolve() for s in sys.argv[1:]))
