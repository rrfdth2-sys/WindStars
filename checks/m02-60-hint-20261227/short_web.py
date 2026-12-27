"""Reuse 60's isolated production touch test. Keep all frames including a continuous 63-frame prefix."""
from rebuild import *
from closed import closed
import touch
initial=touch.prepare
def short(d,p):
    digest=initial(d,p)
    assert digest=='9044e4109d16c7f438f1f60aa712122d390cee963868820f97643cbaccaea573'
    path=p/'drivers/touch.mjs'
    script=pin(path,digest).decode()
    script=swap(script,"return {frame:f?.serial,n:p.steps",'''return {frame:f?.serial,perf:f&&[f.frame,f.sim,f.rapier,f.solver,f.readMs,f.reads,f.render,f.draw,f.tri],n:p.steps''')
    script=swap(script,"  await take('ready');await tap('call')","""  assert(a.text.endsWith('点按请求召车 · 将核验站位与线路'))
  await take('ready')
  await page.waitForFunction(()=>window.frames59.length>=16,null,{timeout:90000})
  await tap('call')""")
    script=swap(script,"  await take('speed');await legacy()","""  await take('speed');await legacy()
  await page.waitForFunction(()=>window.frames59.length>=63,null,{timeout:90000})""")
    script=swap(script,"  report.status='PASS';persist()",r"""  assert(frames.length>=63&&frames[62].stock[2]>0)
  const idle=frames.filter(q=>q.n<=click),last=idle.at(-1)
  assert(idle.length>=16&&idle.every(q=>q.call&&q.text.endsWith('点按请求召车 · 将核验站位与线路')))
  const summary=arr=>{
    const first=arr[0],end=arr.at(-1)
    const m=arr.map(q=>q.perf)
    assert(m.every(row=>row.every(Number.isFinite)))
    const times=m[0].map((_,i)=>{
      const sorted=m.map(row=>row[i]).sort((a,b)=>a-b)
      return [sorted[Math.ceil(sorted.length/2)-1],sorted[Math.ceil(sorted.length*.95)-1]]
    })
    return {frames:arr.length,start:[first.frame,first.n,first.fullIndexes],end:[end.frame,end.n,end.fullIndexes],
      steps:arr.reduce((s,q)=>s+q.fixed,0),solves:arr.reduce((s,q)=>s+q.solves,0),delta:end.fullIndexes-first.fullIndexes,times}
  }
  report.timeKeys=['frame','sim','rapier','solver','readMs','reads','render','draw','tri']
  report.timeStats=['median','p95']
  report.waiting=summary(idle)
  report.prefix63=summary(frames.slice(0,63))
  report.rolling=summary(frames.filter(q=>q.n>click))
  report.status='PASS';persist()""")
    path.write_text(script)
    subprocess.run(['node','--check',path],check=True)
    return h(path)
if __name__=='__main__':
    check()
    touch.prepare=short
    touch.launch(D,P,Path(os.environ['CHROME']).resolve())
    report=closed(O,P)
    save(P/'closed.json',report)
    print('closed storage',report)

