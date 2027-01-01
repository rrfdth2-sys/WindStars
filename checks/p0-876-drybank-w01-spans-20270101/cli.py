"""Exercise the CLI as a process with synthetic data from the original recorder only."""
from pathlib import Path
import json,sys,subprocess,tempfile
from check import prepare,here,h
assert __debug__
prior=Path(sys.argv[2]) if len(sys.argv)>2 else here.parent/'p0-876-drybank-rail-structure-20270101/frame-audit.mjs'
audit=prior.read_bytes().replace(b'\r\n',b'\n')
assert h(audit)=='cfd927998dba3e9a249ce005155a7f78b68b6ec202df88faaa8d887974e4a3e3'
pin=json.loads((here/'evidence.json').read_text())['contract']['synthetic']
result={'scope':'Synthetic report only. Offline parser command and exit codes.'}
with tempfile.TemporaryDirectory(prefix='w01-cli-')as d:
    root=Path(d)
    prepare(Path(sys.argv[1]),root/'disposable')
    src=(here/'contract.mjs').read_text(encoding='utf-8')
    key='const result=analyze(normal,inspect,true)'
    assert src.count(key)==1
    src=src.split(key)[0]+'\nconsole.log(JSON.stringify(first));console.log(JSON.stringify(normal));\n'
    out=subprocess.check_output(['node','--input-type=module','-',str(root/'disposable'),str(prior.resolve())],
                                input=src.encode(),cwd=here,timeout=20).splitlines()
    assert len(out)==2 and h(out[0])==pin['first'] and h(out[1])==pin['extended']
    folder=root/'checks'/'qa'
    folder.mkdir(parents=True)
    reader=folder.parent/'p0-876-drybank-rail-structure-20270101/frame-audit.mjs'
    reader.parent.mkdir()
    reader.write_bytes(audit)
    for f in ('w01-spans.mjs','read-spans.mjs'):
        (folder/f).write_bytes((here/f).read_bytes())
    fixture=root/'synthetic.json'
    def run(name,content,code,old=False,rows=True):
        fixture.write_bytes(content)
        cmd=['node',str(reader)]if old else ['node','read-spans.mjs']
        r=subprocess.run(cmd+[str(fixture)]+(['--rows'] if rows and not old else []),
                         capture_output=True,cwd=folder,timeout=10)
        assert r.returncode==code,(name,r.returncode,r.stderr[:120])
        result[name]=r.returncode
        if code==1:
            assert not r.stdout and r.stderr
        else:
            return json.loads(r.stdout)
    orig=run('stockOnStock',out[0],0,True)
    valid=run('s1Rows',out[1],0)
    assert valid['original']==orig and valid['decision']=='CONSISTENT_INPUT_ONLY' and not valid['invalid']
    assert len(valid['rows'])==198 and valid['rows'][5]==pin['firstSixSteps'] and valid['rows'][82]==pin['subsurface']
    brief=run('s1Summary',out[1],0,rows=False)
    assert 'rows' not in brief and brief['ordinaryGroups']==valid['ordinaryGroups']
    result['ordinaryGroups']=[[x['layer'],x['mirror'],x['count']] for x in brief['ordinaryGroups']]
    run('plainRejected',out[0],1)
    obj=json.loads(out[1])
    run('missingId',json.dumps({k:v for k,v in obj.items() if k!='id'}).encode(),1)
    obj['frames'][82]['s1']['i']=81
    fail=run('frameMismatch',json.dumps(obj).encode(),2)
    assert fail['decision']=='REVIEW' and fail['invalid']==[[82,'frame-index']]
    result['reported']=fail['invalid']
    obj['spanProbe']['web']='wrong'
    run('wrongWeb',json.dumps(obj).encode(),1)
    run('brokenJson',out[1][:-1],1)
    reader.write_bytes(audit+b' ')
    run('changedAnalyzer',out[1],1)
print(json.dumps(result,indent=1))
