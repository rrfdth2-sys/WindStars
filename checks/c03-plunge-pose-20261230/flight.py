"""Build a small test-only variation of the recorded 3cb8ea5 touch driver, never the game."""
from pathlib import Path
from hashlib import sha256
import sys
if not __debug__:raise RuntimeError('assertions required')
def driver():
    base=Path(__file__).resolve().parent.parent/'c03-plunge-20261230/touch.mjs'
    s=base.read_text()
    assert sha256(s.encode()).hexdigest()=='b52ff556e7d3654cc8a45d27a5947a18ee67131330bc7065f5c353d3f3c8ce96'
    def once(a,b):
        nonlocal s
        assert s.count(a)==1
        s=s.replace(a,b)
    once("['jump','attack']","['R','jump','attack']")
    once('points.jump.visible','points.R.visible&&points.jump.visible')
    once('let points,jumped=false,attacked=false,jumpStep,attackStep,highest=-Infinity,recovered=0',"""
  let points,start,launched=false,lifting=false,liftSent=false,released=false,diving=false,attackStep,landed=false,sword=false,cut=false,ended=false
  function lift(down,at){
    const {x,y}=points.jump
    log({kind:'request',key:down?'lift-start':'lift-end',after:at})
    cdp.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?[{x,y,id:1}]:[]}).catch(abort)
  }""")
    once('points=row.controls','points=row.controls;start=row.p')
    once("if(row.key==='jump'&&row.type==='pointerdown')jumpStep=row.step",
         "if(row.key==='jump'&&row.type==='pointerup')released=true")
    a=s.index('    if(!jumped&&')
    b=s.index('\n  })\n  await page.goto',a)
    once(s[a:b],"""    if(ended)return
    const rise=row.p[1]-start[1],drift=Math.hypot(row.p[0]-start[0],row.p[2]-start[2])
    if(drift>2.5||rise>24||frames>=68||rise<-.15){
      if(lifting&&!liftSent)lift(false,row.step)
      ended=true;finish('safety gate');return
    }
    if(!launched&&row.step>=36&&row.anim==='idle'&&row.grounded){
      launched=true;tap('R',row.step)
    }else if(launched&&row.anim==='flight'&&!lifting){
      lifting=true;lift(true,row.step)
    }else if(lifting&&!liftSent&&rise>=13.3){
      liftSent=true;lift(false,row.step)
    }else if(released&&!diving&&row.anim==='flight'&&rise>=12.5&&!row.grounded){
      diving=true;tap('attack',row.step)
    }else if(diving&&row.grounded&&row.anim==='plungeLand'){
      landed=true
    }else if(landed&&!sword&&row.grounded&&row.anim==='idle'&&row.pose==='idle'){
      sword=true;tap('attack',row.step)
    }else if(sword&&row.anim==='slash1'){
      cut=true
    }else if(cut&&row.grounded&&row.anim==='idle'&&row.pose==='idle'){
      ended=true;finish('recovered after sword')
    }""")
    return s
if __name__=='__main__':Path(sys.argv[1]).write_text(driver())
