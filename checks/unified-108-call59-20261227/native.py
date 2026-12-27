"""Derive native test adapters from pinned 59 controls and 55 synthetic cold host. No edits under coach."""
from build import *
HOST='79dc585526306ad4061984e061abd87d95ddbeba577c6cb57bb45134a2bed41d'
def prepare(d,host,base,p,prior,w):
    on=p/'candidate'
    src=j(on/'result.json'); assert src['baseSource']==BASE and src['reference']==WEB
    assert src['source']=='99f6851d1dd8039ec1195d38cc0aa0ee2d74e915ee5400ea1a0ac55aa6d1d78f'
    assert src['web']=='e27ab71f785b38cbc138fef3fb4e3d03bd46a0d6e141a94e6346b6e77aae41db'
    assert j(base/'result.json')['web']==WEB
    out=p/'drivers';out.mkdir()
    for k in ('station.patch','before.json','before.tsv'):put(out/k,(d/k).read_bytes())
    put(out/'build.json',(on/'result.json').read_bytes())
    assert h(out/'station.patch')==PATCH and h(out/'before.tsv')==j(out/'before.json')['trace']
    b=pin(host,HOST).decode()
    a=b.index(" const original='");e=b.index(" execFileSync(process.execPath",a)
    b=b[:a]+""" assert.equal(t.count,854)
 assert.equal(t.hash,build.source)
 assert(enabled&&['"""+BASE+"','"+src['source']+"""'].includes(t.hash))
 assert.equal(sha(read(join(candidate,'manifest.json'))),build.web)
 assert.equal(build.web,t.hash==='"""+BASE+"'?'"+WEB+"':'"+src['web']+"""')
"""+b[e:]
    b=swap(b,"assert.equal(Object.keys(baseFlags).length,enabled?36:35)","""Object.assign(baseFlags,{VITE_WS_PRIVATE_P0_MOTION_83:'1',VITE_WS_PRIVATE_P0_CABIN_85:'1'})
 assert.equal(Object.keys(baseFlags).length,38)
 assert.deepEqual(baseFlags,build.observed.flags)
 assert.equal(Object.keys(build.observed.effective).length,55)""")
    b=swap(b," mkdirSync(out)",r""" sub('function browserAdapter(web){','assert.deepEqual(Object.fromEntries(Object.entries(flags).map(([k,v])=>["VITE_"+k,v])),'+JSON.stringify(build.observed.effective)+');function browserAdapter(web){')
 mkdirSync(out)""")
    # Independently compute both 3x3 sets from arguments at each completed stream, including synchronous rejects.
    b=swap(b,'  const nil=new T.Vector3()',r"""  const extra={streamCalls:0,remote:0,release:0,windows:{},remoteWindows:{},samples:0,changes:[],streams:[],peakActive:0,minActive:7784}
  const terrain=phys.stream
  let area=null
  const sample=(what)=>{
   const s=canvas.__p0SealedRead(),g=canvas.__p0Guard53(),m=canvas.__p0Motion83(),c=canvas.__p0Cabin85()
   assert(s.total===7784&&s.retirement&&s.active<7784&&s.active>=106&&!s.fallback&&g.owned===7784&&!g.fallbacks)
   assert(s.buffers.length===2&&s.buffers.every(Boolean)&&g.vehicles===5&&g.lifts===2)
   assert(!m.revokes&&!m.revoked&&!m.refused&&!m.reason&&!c.failure)
   // No silver coach trip can run during the northern car test.
   assert(!m.run&&!m.starts&&!c.live&&c.members===1)
   if(!extra.first)extra.first={motion:m,cabin:c,fullIndexes:s.fullIndexes}
   extra.last={motion:m,cabin:c,fullIndexes:s.fullIndexes}
   extra.peakActive=Math.max(s.active,extra.peakActive);extra.minActive=Math.min(s.active,extra.minActive)
   if(what==='tick'){
    extra.samples++
    const x=[s.active,phys.chunks.size,+!!r.calling?.(),+r.busy()]
    if(x.join()!=extra.changes.at(-1)?.slice(1).join())extra.changes.push([stats.ticks,...x])
   }
  }
  phys.stream=function(pos,rail){
   const val=terrain.apply(this,arguments)
   const key=v=>[Math.floor(v.x/32),Math.floor(v.z/32)]
   if(rail!==undefined)area=rail?key(rail):null
   const want=new Set(),here=key(pos)
   for(const [cx,cz] of area?[here,area]:[here])for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++)want.add(i+','+j)
   assert.equal(want.size,this.chunks.size)
   for(const k of want)assert(this.chunks.get(k)?.[0]?.isEnabled())
   assert(want.size>=9&&want.size<=18)
   extra.streamCalls++;extra.windows[want.size]=(extra.windows[want.size]??0)+1
   if(rail!==undefined){
    if(rail){extra.remote++;extra.remoteWindows[want.size]=(extra.remoteWindows[want.size]??0)+1}
    else{assert(!this.railWindow&&this.chunks.size===9);extra.release++}
    const x=[...here,...(area??[null,null]),want.size,canvas.__p0SealedRead().active]
    if(!rail||x.join()!=extra.streams.at(-1)?.slice(1).join())extra.streams.push([stats.ticks,...x])
    sample('stream')
   }
   return val
  }
  const nil=new T.Vector3()""")
    b=swap(b,'stats.ticks++;guard()',"stats.ticks++;guard();sample('tick')")
    b=swap(b,"  put('result.json'",r"""  assert.equal(extra.samples,stats.solves);assert(!area&&phys.chunks.size===9&&!phys.railWindow)
  extra.finalCount=phys.chunks.size
  put('guard.json',JSON.stringify(extra,null,2)+'\n')
  put('result.json'""")
    put(out/'cold.mjs',b.encode())
    def make(k,digest):
        text=pin(d/k,digest).decode()
        return swap(text,HOST,h(out/'cold.mjs'))
    ctrl=make('probe.mjs','9a41aed128ed802ccac8affb004c813de647f00a59729fbe570de9f0db9c8446')
    put(out/'probe.mjs',swap(ctrl,src['prior57'],BASE).encode())
    run=make('native.mjs','01d2cb603d3fc29120c4e64595e142116b60a6a7e08a71e76b4c994ab3a9f423')
    put(out/'native.mjs',swap(run,'stats.files===850&&stats.flags===36','stats.files===854&&stats.flags===38').encode())
    save(p/'drivers.json',{k:h(out/k) for k in ('native.mjs','probe.mjs','cold.mjs')})
def run(mode,d,host,base,p,prior,w):
    if mode=='prepare':return prepare(d,host,base,p,prior,w)
    assert mode in ('control','full','brake')
    path=p/'drivers';assert all(h(path/k)==v for k,v in j(p/'drivers.json').items())
    control=mode=='control';game=base if control else p/'candidate'
    assert tree(inventory(game/'coach'))==j(game/'result.json')['source']
    assert webhash(inventory(game/'runner/web'))==j(game/'result.json')['web']
    args=['node',path/('probe.mjs' if control else 'native.mjs'),w,game,p/mode,prior,path/'cold.mjs']
    if mode!='full':args.append('C' if control else 'brake')
    subprocess.run(args,check=True,env=env(p))
    if control:assert h(p/'control/near.tsv')==h(d/'before.tsv')
    assert tree(inventory(game/'coach'))==j(game/'result.json')['source']
if __name__=='__main__':run(sys.argv[1],*(Path(s).resolve() for s in sys.argv[2:]))

