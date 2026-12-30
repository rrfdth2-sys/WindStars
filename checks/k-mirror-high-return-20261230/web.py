"""Run at most once if the shared cloud renderer is immediately available."""
import hashlib,json,os,sys,pathlib,shutil,subprocess
from pathlib import Path
assert __debug__
os.umask(0o077)
work,base,run,bin,dest=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert not dest.exists() and not (dest.parent/'browser.mjs').exists()
here=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(base/'touch.mjs')=='30c741a683622e626eaeee10acf69116e06b980002c52961c3d46bac2f42664b'
assert sha(bin)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert sha(work/'delivery'/json.loads((work/'signed.json').read_bytes())['apk'])=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
assert sha(run/'platform.local.json')==json.loads((run/'platform-summary.json').read_bytes())['sha']
prefix=(base/'touch.mjs').read_text().split('const layer=async')[0]
assert 'const out=path.join(work,label);'in prefix
prefix=prefix.replace('const out=path.join(work,label);','const out=path.resolve(process.argv[5]);')
code=prefix+(here/'web-rail.mjs').read_text()
js=dest.parent/'browser.mjs';js.write_text(code)
subprocess.run(['node','--check',js],check=True)
mem=int(next(x.split()[1]for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
if mem<4*1024**2 or shutil.disk_usage(dest.parent).free<800*1024**2:
 print('insufficient resources')
 sys.exit(72)
# Bound the Web smoke. No wait on the renderer lock or long through run.
args=['flock','-n','-E','73','/tmp/windstars-render-serial.lock','nice','-n','10','ionice','-c3','taskset','-c','0-5','node',js,work,bin,'high',dest,run]
status=subprocess.run(args).returncode
print('browser exit',status)
sys.exit(status)
