"""Run the M02-65 real buttons, including a six-second occupied berth hold.
Extra terrain census is outside the performance comparison harness."""
from pathlib import Path
import sys
import driver
from run import sub,sha
def prepare(template,base,game,d,kind):
 m=driver.configure(template,base,game,d,kind)
 s=(d/'yard.mjs').read_text()
 s=sub(s,"  const init127=snap127();", """  const init127=snap127();
  const survey131={start:0, samples:[],changed:[],switchEdges:[],finished:[]};
  const stream131=phys.stream, key131=(p)=>p==null?null:[Math.floor(p.x/32),Math.floor(p.z/32)];
  const terrain131=()=>[phys.center,phys.railWindow??null,phys.seatWindow??null,phys.chunks.size];
  phys.stream=function(...args){
    const active=report.ticks>=10330;
    if(!active)return stream131.apply(this,args);
    const before=terrain131(),n=canvas.__p0SealedRead().fullIndexes;
    const out=stream131.apply(this,args);
    const after=terrain131(),delta=canvas.__p0SealedRead().fullIndexes-n;
    const cells=new Set([...phys.chunks.keys()]);
    const [a,b]=key131(args[0]);
    const extra=phys.railWindow??phys.seatWindow;
    assert(!(phys.railWindow&&phys.seatWindow));
    const expected=new Set();
    for(const [x,z]of [[a,b],...(extra?[extra]:[])])for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)expected.add([x+u,z+v].join(','));
    assert.equal(cells.size,expected.size);
    for(const k of expected)assert(cells.has(k));
    if(delta||before[3]!==after[3])survey131.changed.push([report.ticks,before,after,delta]);
    return out;
  };""")
 s=sub(s,"        rail.draw(1);","""        rail.draw(1);
        // Sample both edges again after the actual draw, when the classic
        // host has submitted its current pose. No caller injection or switch command.
        if(Math.abs(report.ticks-20405)<=2||Math.abs(report.ticks-20808)<=2){
          const get=()=>[JSON.parse(canvas.dataset.m02TideSwitch),JSON.parse(canvas.dataset.m02TideCall).position];
          const before=get();
          rail.updateUI();
          const after=get();
          const controls=nodes.filter(e=>e.dataset.m02Shaft).map(e=>[e.dataset.m02Shaft,e.hidden,e.disabled]);
          assert.equal(controls.length,2);
          assert(controls.every(c=>c[1]&&c[2]));
          survey131.switchEdges.push([report.ticks,before,after,controls]);
        }""")
 s=sub(s,'    const downSource=here("down65.mjs");',"""    assert.equal(report.ticks,10369);
    survey131.start=report.ticks;
    for(let i=0;i<360;i++){
      const before=canvas.__p0SealedRead().fullIndexes;
      tick(1,1);
      const t=call(),b=car(),l=lift();
      assert(rail.mounted()&&rail.busy()&&!phys.capsule.isEnabled()&&l.rider&&l.permit&&l.side==="high");
      assert(t.live&&!t.fault&&!recalling()&&b[1]===highM&&b[2]===0&&!phys.railWindow);
      survey131.samples.push([report.ticks,canvas.__p0SealedRead().fullIndexes-before,
        ...terrain131(),phys.world.colliders.len(),game.p.toArray(),t.position]);
    }
    console.log('HELD131',report.ticks,survey131.samples.length,survey131.changed.length);
    flush('terrain.local.json',survey131);
    const downSource=here("down65.mjs");""")
 s=sub(s,"  const end127=snap127();","""  const end127=snap127();
  survey131.finished=terrain131();
  assert(!phys.seatWindow&&!phys.railWindow&&phys.chunks.size===9);
  flush('terrain.local.json',survey131);""")
 (d/'yard.mjs').write_text(s);m['driver']=sha(s.encode())
 return m
driver.run.make=prepare
if __name__=='__main__':driver.run.run(*map(Path,sys.argv[1:]),'course')
