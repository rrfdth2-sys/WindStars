"""Re-run just the new ramp prompt in the rebuilt preview. Separate process, no saved game."""
from pathlib import Path
import os,sys,hashlib,json
assert __debug__
os.umask(0o077)
base=Path(__file__).resolve().parent
app,host,mods,tmp=[Path(p).resolve()for p in sys.argv[1:5]]
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert not tmp.exists()
tmp.mkdir(mode=0o700)
assert h(base/'trip.mjs')=='18bbbf8b0f574a3ec23b7059e0c3445360c575896817467e2daef0c4c6b6c952'
assert h(base/'route.txt')=='8ccd31cf047fe45e9249b1e55ad11e0e84528777448d4946f14a82cdf2e4780e'
assert h(app.parent/'files.json')=='78086dd9d88a842eef246a715835821ae2eaf5af1429c847b31d16a8941e67fe'
files=json.loads((app.parent/'files.json').read_bytes())
assert len(files)==121 and {p.relative_to(app).as_posix():h(p) for p in app.rglob('*')if p.is_file()}==files
def sub(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
s=(base/'run.py').read_text()
s=s[:s.index("assert h(app/'SHA256SUMS')")]+s[s.index("assert h(app/'play.mjs')"):]
for a,b in [
 ('4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f','781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'),
 ('60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041','5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'),
 ('136d19b7bbe2719c979157aa21834bcace5a5da4fbf7ea6155ec9b78c297d055','d80771d1c5162fb889d9e0a7697550d57b5469fa93fca1988b1d77b53a1bf6ce'),
 ('f0f692e4d82942f4a2c054827f15302ae0951a0a4b330f12e80ba9ad61f02413','c0f1a7c54941e50e114d43eb2f0f7a4a810fd8a4ac8e5cd7aac59f895236d1c7')]:
 s=sub(s,a,b)
(tmp/'run.py').write_text(s)
d=(base/'trip.mjs').read_text()
for a,b in [
 ("renderer='nr'","renderer='ur'"),("boot='ww',failure='_6'","boot='xw',failure='E6'"),
 ("_a(i1),u0-=i1","Ea(a1),u0-=a1"),("function C5(O){try{Ea(O)}","function _5(O){try{qa(O)}"),
 ("clk='Qt',dt='i1'","clk='ne',dt='a1'"),("stick:[d2,y1,A1],ground:x.grounded,cap:x.capsule","stick:[p2,y1,A1],ground:v.grounded,cap:v.capsule"),("delta:x.relative","delta:v.relative"),
 ("home=find('松岭南站 · 东坡绕行')","home=find('返回松岭南站')"),
 ("if(place==='platform')assert(last.offers.includes('passenger')&&last.yard.floor)","assert(place==='platform'&&last.offers.includes('passenger')&&last.yard.floor&&last.hint==='返回松岭南站 · 地图 → 步行导航'&&label==='home')"),
 ("dispatchEvent(new Event('pagehide'))","assert(controls().call?.textContent==='召唤潮汐矿车'&&last.service===code&&at(last,layout.home)&&!last.board&&!last.owner.calling);dispatchEvent(new Event('pagehide'))")]:
 d=sub(d,a,b)
(tmp/'trip.mjs').write_text(d)
cmd=(base/'route.txt').read_text().split('\nrequest\n')[0]
cmd=sub(cmd,'directions slope','observe auto-ramp')
(tmp/'route.txt').write_text(cmd+'\nfinish\n')
with (tmp/'route.txt').open()as f:os.dup2(f.fileno(),0)
os.execv(sys.executable,[sys.executable,'-B',str(tmp/'run.py'),str(app),str(host),str(mods),str(tmp/'cpu')])
