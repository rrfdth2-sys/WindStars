"""Bounded, independent check of the failed station XZ map entry. No rail movement."""
from pathlib import Path
import sys,hashlib,subprocess,os
os.umask(0o077)
assert __debug__
here=Path(__file__).resolve().parent
assert hashlib.sha256((here/'low.py').read_bytes()).hexdigest()=='a92f8ac0b4f36da86ceeda186cfd919c62a926b1ffb626fb2ed4448d7601eb61'
dest=Path(sys.argv[-1]).resolve()
dest.mkdir()
mode=dest/'side';mode.mkdir()
(mode/'inputs.jsonl').write_text('[["finish","end"]]\n')
driver=(here/'low.py').read_text()
p=driver.index("(adapter/'start.mjs').write_text(begin)")
extra="""begin=begin[:begin.index('assert(stationary76()&&!rail.calling())')]+'''
phase76="settle"
tick(120)
event76("wait","two-seconds")
phase76="west"
aim76(-1,0,"pointerdown")
tick(44)
aim76(0,0,"pointerup")
tick(36)
event76("walk","release")
phase76="menu-return"
el("map").click()
assert(dialog.open)
el("layerNav").children.find(b=>b.dataset.layer==="L-2").click()
const next=el("journey").children.find(p=>p.id==="mapPanel").children.find(p=>p.id==="destinations")
const shrine=next.children.find(b=>b.id==="windstars.base.network.tide")
assert(shrine&&!shrine.disabled)
const snapBefore=canvas.__p0SealedRead().steps
shrine.click()
const snapAfter=canvas.__p0SealedRead().steps
if(!dialog.open){
 assert(snapAfter===snapBefore+1&&snapBefore===report.ticks)
 worldSteps=report.ticks=snapAfter
 snap121()
 tick(42)
}
event76("arrival","menu-recovery",{accepted:!dialog.open,before:snapBefore,after:snapAfter,button:shrine.id})
'''
"""
(mode/'test.py').write_text(driver[:p]+extra+driver[p:])
subprocess.run([sys.executable,'-B',mode/'test.py',*sys.argv[1:-1],dest/'walk'],check=True)
