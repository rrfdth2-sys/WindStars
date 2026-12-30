"""One sealed 7 by 7 window. The prior encoder is reused without repacking or replacing deployed assets."""
import hashlib,json,shutil,subprocess,sys,os,csv
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
mobile,host,old,prev,logs,p=map(lambda k:Path(k).resolve(),sys.argv[1:])
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def pin(f,h):assert sha(f)==h,f.name
pin(prev/'prepare.py','c870c4a470fc4c6851d4cf6c897a5f96e7028b8cc322a6859a64f3f42271aa42')
pin(prev/'adapter.mjs','6f7f29c58909455e2fc90723f8ac72aaeeee72a8521f38f9500e8689f86116a6')
pin(prev/'codec.mjs','8be75fc7c21d333434f0e9fd055114ba7a1ae6ed74dc80b78e2433dfc68cc341')
pin(old/'private.json','bcbaf47b1df2b317092c29c57eef9bca1c29aef55ebad73e19f073fad42562ef')
capacity=shutil.disk_usage(p.parent).free
avail=int(next(s for s in Path('/proc/meminfo').read_text().splitlines()if s.startswith('MemAvailable:')).split()[1])*1024
recent=max(int(r['maxRSS'])for r in csv.DictReader((logs/'memory.csv').open()))
assert capacity>128*2**20 and avail>recent+512*2**20
p.mkdir(exist_ok=True)
assert not (p/'area').exists()
(p/'budget.json').write_text(json.dumps(dict(diskAvailable=capacity,memAvailable=avail,priorMaxRSS=recent,oneRaw=30391784,maxInflightCells=2,activeWindows=1))+'\n')
subprocess.run([sys.executable,'-B',prev/'prepare.py',mobile,host,old,p],check=True)
pin(p/'profile.json','32c19dcd610f7b61062e780717db3e3b0b08b5803878c880a294e9c946aa028b')
coords=json.loads((old/'private.json').read_bytes())['groups']['arrival']
assert len(coords)==len(set(coords))==49
(p/'coords.json').write_text(json.dumps(coords))
s=(prev/'codec.mjs').read_text()
s='const profile=JSON.parse(here("profile.json")),current={trace:null},choose=()=>{throw Error("encoder is reference-only")}\n'+s[s.index("assert.equal(require('node:os')"):s.index('function expect12(')]
assert 'mode===\'raw\'?raw' in s
# Includes just the original tile observer and the f32ad3e encoder. Only raw mode is selectable.
code='\n'.join([(p/'prefix').read_text(),s,(prev/'adapter.mjs').read_text(),(here/'window.mjs').read_text()])
(p/'window.mjs').write_text(code)
subprocess.run(['node','--check',p/'window.mjs'],check=True)
print('Available disk and RAM, bytes',capacity,avail,'previous max RSS',recent)
