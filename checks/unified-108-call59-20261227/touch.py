"""Short offline touchscreen check only. Omit the long return and boarding from M02-59."""
from build import *
import time,signal,shutil
def prepare(d,p):
    drv=p/'drivers'
    web=pin(d/'web.mjs','86915cc562f08dd6f714cf8fa40bc3cc1825ff1c2006e8f3ca3c6d16fcfacd2a').decode()
    web=swap(web,"const hero=canvas.c03ReadOnly","const hero=canvas.c03ReadOnly,m=canvas.__p0Motion83(),c=canvas.__p0Cabin85()")
    web=swap(web,"good:p.buffers.length","""active:p.active,fullIndexes:p.fullIndexes,revokes:m.revokes,refused:m.refused,cabinFailure:c.failure,
        good:!m.revokes&&!m.refused&&!m.reason&&!m.revoked&&!c.failure&&!m.run&&!c.live&&p.active>=106&&p.active<7784&&p.buffers.length""")
    i=web.index("  await wait('approach'")
    e=web.index('  const {frames,touches}',i)
    web=web[:i]+"""  await wait('speed',q=>q.motion?.[0]>=190&&q.stock[2]>3.05&&!q.board&&!q.call&&!q.busy&&q.foot&&q.capsule,285)
  await take('speed');await legacy()
"""+web[e:]
    web=swap(web,"['call','board','exit']","['call']")
    web=swap(web,"phase\\tflags'","phase\\tflags\\tactive\\tindexes'")
    web=swap(web,".map(Number).join('')].join", ".map(Number).join(''),q.active,q.fullIndexes].join")
    web=swap(web,"  report.status='PASS';persist()",r"""  const click=touches.find(e=>e[1]==='click')[0],train=read(join(native,'motion.tsv'),'utf8').trimEnd().split('\n')
  let compared=0,moving=0,peakError=0
  assert.equal(touches.length,3);assert.equal(sha(read(join(native,'motion.tsv'))),json(join(native,'result.json')).trace)
  for(const q of frames){
    assert(!q.board&&!q.busy&&q.phase==='walk'&&q.foot&&q.capsule)
    if(q.n<=click){assert(q.stock[1]===3.6&&q.stock[2]===0);continue}
    const id=q.motion[0];assert.equal(id,q.n-click)
    const row=train[id].split('\t').map(Number)
    assert.equal(row[0],286+id)
    assert.deepEqual([+q.stock[1].toFixed(9),+q.stock[2].toFixed(9),q.stock[3],+q.motion[1].toFixed(9)],[row[1],row[2],row[4],row[3]])
    const err=Math.hypot(...q.cart.map((v,i)=>v-row[i+5]))
    assert(err<.000009);peakError=Math.max(err,peakError)
    compared++;moving+=+(q.stock[2]>0)
  }
  assert(moving>=25&&report.peak>3.05)
  report.short={click,compared,moving,peakError,active:[Math.min(...frames.map(q=>q.active)),Math.max(...frames.map(q=>q.active))],
    last:frames.at(-1).stock,scope:'dispatch and acceleration only, stopped sampling in motion'}
  report.status='PASS';persist()""")
    put(drv/'touch.mjs',web.encode())
    subprocess.run(['node','--check',drv/'touch.mjs'],check=True)
    return h(drv/'touch.mjs')
def peers():return len(list(Path('/tmp').glob('playwright-artifacts-*')))
def mem():return int(next(i.split()[1] for i in Path('/proc/meminfo').read_text().splitlines() if i.startswith('MemAvailable:')))//1024
def launch(d,p,chrome):
    assert h(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
    assert h(p/'full/copy.local.json')==j(d/'native.json')['checkpoint']
    assert j(p/'candidate/result.json')==j(p/'drivers/build.json')
    assert not (p/'touch').exists()
    if peers() or mem()<5900 or shutil.disk_usage(p).free<1024**3:raise SystemExit('busy, no browser opened')
    digest=prepare(d,p);print('driver',digest,flush=True)
    cmd=['chrt','--idle','0','ionice','-c','3','nice','-n','19','node',p/'drivers/touch.mjs',p/'candidate',p/'full',p/'touch',chrome]
    if peers() or mem()<5800:raise SystemExit('busy, no browser opened')
    start=time.monotonic()
    proc=subprocess.Popen(cmd,start_new_session=True,env=env(p))
    while proc.poll() is None:
        try:proc.wait(timeout=3);break
        except subprocess.TimeoutExpired:pass
        if peers()>1 or mem()<3750 or time.monotonic()-start>230:
            os.killpg(proc.pid,signal.SIGTERM)
            try:proc.wait(timeout=8)
            except subprocess.TimeoutExpired:os.killpg(proc.pid,signal.SIGKILL);proc.wait()
            raise RuntimeError('ended short run for shared resources or time')
    assert proc.returncode==0 and j(p/'touch/web.json')['status']=='PASS'
    print('closed',round(time.monotonic()-start,2),j(p/'touch/web.json')['short'])
if __name__=='__main__':launch(*(Path(s).resolve() for s in sys.argv[1:]))

