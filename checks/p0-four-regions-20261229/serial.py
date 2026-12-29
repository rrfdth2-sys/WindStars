"""Only run the isolated Linux session. Yield to any other heavy browser."""
from pathlib import Path
import fcntl,os,sys,json,subprocess,tempfile,shutil,hashlib,time,signal
assert __debug__ and sys.platform=='linux'
os.umask(0o077)
here=Path(__file__).resolve().parent
entry,chrome,out=[Path(s).resolve() for s in sys.argv[1:4]]
assert hashlib.file_digest(chrome.open('rb'),'sha256').hexdigest()=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert not out.exists() and out.parent.is_dir()
def mem():return int(next(a for a in Path('/proc/meminfo').read_text().splitlines() if a.startswith('MemAvailable:')).split()[1])//1024
def space(d):return shutil.disk_usage(d).free//1048576
def live(root=None):
    parents={};browsers=set()
    for k in Path('/proc').glob('[0-9]*'):
        try:
            st=(k/'stat').read_text().rsplit(')',1)[1].split()
            if st[0]=='Z':continue
            pid=int(k.name);parents[pid]=int(st[1])
            if (k/'comm').read_text().strip() in ('chrome','chromium','headless_shell','firefox','chrome-headless'):browsers.add(pid)
        except (OSError,ValueError,IndexError):pass
    def mine(n):
        while n and n!=root and n in parents:n=parents[n]
        return n==root
    return sum(not mine(n)for n in browsers)
# If a previous owner was interrupted, allow only independently
# confirmed, old, empty markers identified by device, inode and mtime_ns.
# Never rename or remove another task's files. All new markers still count.
import stat
retired=set(filter(None,os.environ.get('FOUR_REGIONS_RETIRED','').split(',')))
def art():
    total=0
    for p in Path('/tmp').glob('playwright-artifacts-*'):
        try:
            st=p.lstat()
            if (retired and f'{st.st_dev}:{st.st_ino}:{st.st_mtime_ns}' in retired
                and stat.S_ISDIR(st.st_mode) and st.st_uid==os.getuid()
                and time.time()-st.st_mtime>180 and not any(p.iterdir())):continue
            total+=1
        except FileNotFoundError:continue
    return total
def tick():
    a=list(map(int,Path('/proc/stat').read_text().splitlines()[0].split()[1:9]))
    return sum(a),a[3]
def emit(*a):print(time.strftime('%H:%M:%S',time.gmtime()),*a,flush=True)
cpus=sorted(os.sched_getaffinity(0));pick=cpus[:max(1,2*len(cpus)//3)]
os.sched_setaffinity(0,pick)
lock=open('/tmp/windstars-render-serial.lock','a')
emit('waiting for shared slot')
fcntl.flock(lock,fcntl.LOCK_EX)
idle=[];prev=tick()
for i in range(41 if retired else 4):
    if live() or art() or mem()<5000 or space(out.parent)<512 or space('/tmp')<850:
        raise SystemExit('another browser active, or insufficient space')
    if i:
        now=tick()
        idle.append(round(100*(now[1]-prev[1])/max(1,now[0]-prev[0]),2))
        prev=now
        if (retired and i>=5 and min(idle[-5:])>=65) or (not retired and i==3):break
    time.sleep(1.5)
else:raise SystemExit('insufficient idle capacity after previous session')
emit('preflight idle %',idle[-5:])
out.mkdir()
with tempfile.TemporaryDirectory(prefix='four-regions-') as profile:
    stamp=time.time()
    emit('start',sys.argv[4],len(pick),mem(),space(out))
    p=subprocess.Popen(['nice','-n','12','node',str(here/'bench.mjs'),str(entry),str(out),profile,*sys.argv[4:]],
        env={'PATH':os.environ['PATH'],'LANG':'C.UTF-8','HOME':profile,'CHROMIUM_BIN':str(chrome)},start_new_session=True)
    low=mem();other=0
    try:
        while p.poll()is None:
            try:p.wait(timeout=1);break
            except subprocess.TimeoutExpired:pass
            low=min(low,mem())
            other=max(other,live(p.pid),art()-1)
            if other>0 or low<2200 or space(out)<380 or space('/tmp')<400 or time.time()-stamp>930:
                emit('stop only this private session',other,low,space(out));raise SystemExit(7)
    finally:
        if p.poll() is None:
            os.killpg(p.pid,signal.SIGTERM)
            try:p.wait(timeout=10)
            except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
    def utc(t):return time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(t))
    last=time.time()
    with (out/'wall.json').open('x')as f:
        json.dump(dict(startUtc=utc(stamp),endUtc=utc(last),elapsedSeconds=round(last-stamp,3),code=p.returncode,foreignBrowsers=other,
             retiredMarkers=len(retired),preflightIdlePct=idle[-5:],cores=len(pick),totalCores=len(cpus),lowestAvailableMiB=low),f)
    emit('end',p.returncode,low,space(out),other)
    sys.exit(p.returncode)
