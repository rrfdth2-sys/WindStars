"""Run the delivered CMD files, one at a time. Run only from the fresh 65 test parent."""
import datetime as dt, hashlib, json, pathlib, subprocess, sys
from pathlib import Path
assert not sys.flags.optimize
folder=Path('WindStars-R8-65').resolve()
original=Path('../rx62-20261226-1558/WindStars-R8-62').resolve()
def utc(): return dt.datetime.now(dt.timezone.utc).isoformat(timespec='milliseconds')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def snap():
    raw=subprocess.check_output(['node','-e',"""const os=require('node:os');const times=os.cpus().map(x=>x.times);
console.log(JSON.stringify({freeMiB:Math.round(os.freemem()/2**20),idle:times.reduce((s,t)=>s+t.idle,0),total:times.flatMap(x=>Object.values(x)).reduce((s,t)=>s+t,0)}))"""])
    return dict(utc=utc(),**json.loads(raw))
pins={'Check-First-Turn.cmd':'d200346fb32e410411dd3136021efb313f94c48504ca79a943dbc56ed91add1a','Check-Q2.cmd':'5bba53a82cc165903b7d7b13cb0aba40bb826ef37f23187b7d36da1c87f23cfa'}
for job in sys.argv[1:]:
    assert job in ['turn62','turn65','dash62','dash65']
    v=job[-2:];case=job[:-2]
    cmd='Check-Q2.cmd' if case=='dash' else 'Check-First-Turn.cmd'
    logfile=Path(job+'.log')
    receipt=Path(job+'-record.json')
    assert sha(folder/cmd)==pins[cmd] and not receipt.exists() and not logfile.exists()
    glob=case+'-'+v+'-*.json'
    assert not list(folder.glob(glob))
    before=snap();assert before['freeMiB']>1588
    print(job,'Start',before,flush=True)
    args=['cmd.exe','/d','/c',cmd]+([str(original)] if v=='62' else [])
    with logfile.open('xb') as f:
        run=subprocess.run(args,cwd=folder,input=b'\r\n',stdout=f,stderr=subprocess.STDOUT)
    after=snap()
    files=list(folder.glob(glob))
    print(job,'End',after,run.returncode,len(files),flush=True)
    if run.returncode or len(files)!=1:
        print(logfile.read_bytes()[-1200:].decode('ascii','replace'))
        sys.exit(1)
    report=json.loads(files[0].read_bytes())
    assert report.get('browser',report['version'])=='159.0.4402.78' and 'RX 7700S' in report['engine'] and 'D3D11' in report['engine']
    with receipt.open('x',encoding='ascii') as f:
        json.dump(dict(before=before,after=after,command=sha(folder/cmd),result=sha(files[0]),status=run.returncode),f,indent=2)
    print(job,report.get('timing'),report.get('gl'),report.get('compare'),report.get('repeatOffset'),report.get('repeatHeight'),report['summary'],flush=True)
