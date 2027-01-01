from common import *
def reader(prior,reader):
 # Keep W01's raw-frame audit and A06's start/end backing-store guard.
 assert h(prior)=='cfd927998dba3e9a249ce005155a7f78b68b6ec202df88faaa8d887974e4a3e3'
 assert h(reader/'read-trace.mjs')=='3d1322e1bb1b6dc4f773340f6f7440c9b62ba8e1cc4bb60716028c4c4eb3a2a4'
 assert h(reader/'check-report.mjs')=='5c6965cca85cfa34dca9f3bbaf2307cfe5951c6c988ddf23b33a0d00c19c599e'
 old=prior.read_text();audit=old[old.index('const finite='):old.index('if(process.argv[1]')]
 audit=once(audit,"j.build==='DryBank-876'","j.build==='"+APP+"'")
 audit=once(audit,"['D876-W01','D876-A01'].includes(j.recorder)","j.recorder==='D877-W02'&&!('spanProbe'in j)")
 audit=once(audit,'34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145',SOURCE)
 # Wrap the original audit to avoid name conflicts with the reader.
 audit="const auditW02=(()=>{\n"+audit.replace('export function inspect','function inspect')+"return inspect})()\n"
 verify=(reader/'check-report.mjs').read_text()
 verify=verify[verify.index('const small='):verify.index('if(process.argv[1]')].replace('D877-A06',REC)
 source=(reader/'read-trace.mjs').read_text()
 source=once(source,'// Offline A06','// Offline W02')
 source=once(source,'A06 记录','W02 记录')
 i=source.index('export async function readTrace')
 j=source.index(' const j=JSON.parse',i)
 source=source[:i]+audit+verify+"export async function readTrace(bytes){\n"+source[j:]
 source=once(source,"readFileSync(file),new URL('./check-report.mjs',import.meta.url)","readFileSync(file)")
 source=once(source," guard(!f.some(r=>r.region==='SYNTHETIC_FIXTURE')", """ assert(j.recorder==='D877-W02'&&!('spanProbe'in j)&&f.every(r=>!('s1'in r)))
 const audited=auditW02(j)
 for(const issue of audited.issues)issues.add(issue)
 guard(!f.some(r=>r.region==='SYNTHETIC_FIXTURE'||r.region==='QA-DOM-only')""")
 source=once(source,'simulatedPerElapsedSecond:round(x.simulatedSeconds*1000/j.elapsedMs),','simulatedPerElapsedSecond:issues.size?null:audited.simulatedPerWallS,')
 source=once(source,' const data={status:',""" guard(f.every(r=>typeof r.region==='string'&&r.region.length>0),'region-missing')
 const data={status:""")
 source=once(source,'  const r=f[data.gameplayIntervals.afterFrame]',"""  const d=audited.ordinary
  data.hostElapsedMs={simulation:d.simMs,submission:d.renderMs,callback:d.callbackMs,solver:d.solverMs,rail:d.railMs,query:d.queryMs}
  data.counts={drawCalls:d.draws,triangles:d.triangles,activeSealed:d.active,totalColliders:d.colliders}
  data.gpu={valid:audited.gpu.validAll,states:audited.gpu.states,measuredMs:d.gpuMs.n?d.gpuMs:null}
  data.unavailable={cpuThreadMs:null,nestedSubmissionPasses:null,gpuByPassMs:null}
  data.rawGameDeltasOver100ms=audited.over100msRawGameDeltas
  data.notes=audited.notes
  data.positions={first:f[0].xyz??null,last:f.at(-1).xyz??null}
  const r=f[data.gameplayIntervals.afterFrame]""")
 source=once(source,'  data.beforeLongest={','  data.beforeLongest={region:r.region,layer:r.layer,xyz:r.xyz??null,')
 source=once(source,'rAF intervals only.','rAF intervals only. Host submission elapsed time contains nested calls. Do not add intervals or treat them as GPU time.')
 assert 'D877-A06'not in source and 'D876-W01'not in source
 return source.encode()

def launch(folder,base,side):
 meta=load(base/'identity.json')
 info=load(folder/'derived.json')
 assert meta['output']==info['output']=='df0ae8ce603bb15ffccc67c020e5bd297dabf13fe4c8e64f4c6ae43341c0bd66' and meta['delta']==h(base/'web.delta')
 assert h(base/'identity.json')=='6f8f5597582cca236723ac7ea0ff9b0e7185f98e4b6c1819d6090c7cd1f95587'
 assert h(folder/'w01/trace.mjs')=='0ba2b3805de3afbd2d9f604c45c28124927695ef6b2c7383ec0650ef52a8c583'
 assert h(folder/'w01/save-trace.mjs')=='b8f26663f38328b7a0d6426ad1c525b2496804f080076e078c67717ac4b389e1'
 source=(folder/'w01/trace.mjs').read_text()
 save=(folder/'w01/save-trace.mjs').read_text()
 body=save[save.index('const key='):]
 body=once(body,'34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145',SOURCE)
 body=once(body,"j.build==='DryBank-876'&&j.recorder==='D876-W01'","j.build==='"+APP+"'&&j.recorder==='"+REC+"'")
 body=once(body,"  await mkdir(directory,{recursive:true,mode:0o700})","""  assert.equal(directory,join(homedir(),'Downloads','WindStars','DryBank-877-W02'))
  ensure(homedir(),['Downloads','WindStars','DryBank-877-W02'])""")
 prefix=(HERE/'head.mjs').read_text()
 prefix=once(once(prefix,'@OUTPUT@',meta['output']),'@IDENTITY@',h(base/'identity.json'))
 prefix=once(prefix,'@LOCKS@',compact(inv(side)).decode())
 mime=source[source.index('const mime='):source.index('export function inventory')]
 tail=source[source.index('function desktopBrowser()'):]
 tail=once(tail,"return join(parent,'WindStars','R8-63-DryBank-876-W01-Trace-20270101','Profile');",
 "return ensure(parent,['WindStars','"+PROFILE+"','Profile']);")
 before=tail[tail.index('export async function openWorld'):tail.index('  console.log(')]
 tail=once(tail,before,"""export async function openWorld(){
  const {body:getBody,pins}=inventory(),high=true;
  const byPath=new Map(pins.target.map(f=>['/'+f.name,f]));
  const require=createRequire(pathToFileURL(join(root,'play.mjs')));
  const {chromium}=require('./runtime/index.js');
  const executablePath=desktopBrowser(),errors=[],seen=new Set();
  const profile=profileDir();
  const fresh=!existsSync(join(profile,'Default'));
  if(!fresh)dir(join(profile,'Default'));
""")
 tail=once(tail,'DryBank 876 W01 Trace','DryBank 877 W02 Trace',2)
 tail=once(tail,"headless:!!test,chromiumSandbox:!test","headless:false,chromiumSandbox:true")
 tail=once(tail,tail[tail.index('    viewport:test?'):tail.index("      ['--start-maximized'")],"    viewport:null,args:\n")
 tail=once(tail,"test?join(test.directory,'exports'):join(homedir(),'Downloads','WindStars','DryBank-876-W01')","join(homedir(),'Downloads','WindStars','DryBank-877-W02')")
 assert tail.count('if(test)')==3
 tail='\n'.join(line for line in tail.split('\n')if 'if(test)'not in line)
 tail=once(tail,"if(url.origin!==new URL(entry).origin","if(url.search||url.hash||url.origin!==new URL(entry).origin")
 tail=once(tail,"const body=read(join(original(f.name)?web:join(root,'trace'),f.name));","const body=getBody('/'+f.name);")
 tail=once(tail,"if(arg[0]==='--verify'){console.log('OK',validate().length,expected);return}","""if(arg[0]==='--verify'){
    const {pins}=inventory()
    console.log(JSON.stringify({ok:true,source:pins.source,player:pins.raw,web:pins.output,files:pins.target.length,version:pins.version,profile:pins.profile}))
    return
  }""")
 tail=once(tail,"await openWorld({high:arg[0]==='--high'})","await openWorld()")
 tail=once(tail,"启动未完成，请确认文件已完全解压，且没有另一个 DryBank 877 W02 Trace 在运行。","未启动。请将 W02 与原 WindStars-Journal-Straight-20270101 完整目录并排放置，确认版本正确且没有另一个 W02 在运行。")
 assert not any(t in tail for t in ('test?','if(test)','!test','W01','876'))
 product=prefix+'\n'+mime+body+'\n'+tail
 product=once(product,'@SELF@',sha(once(product,'@SELF@','0'*64).encode()))
 assert 'desktop-save.mjs'not in product and 'addInitScript'not in product
 return product.encode()
def make(folder,audit,checker):
 base=folder/NAME
 cmd=('@echo off\nsetlocal\ncd /d "%~dp0" || exit /b 1\nnode trace.mjs --high\nif errorlevel 1 (\n  echo W02 requires an intact WindStars-Journal-Straight-20270101 folder next to this folder, Node and Edge or Chrome.\n  pause\n  exit /b 1\n)\n').replace('\n','\r\n').encode('ascii')
 files={'Play-Trace.cmd':cmd,'read-trace.mjs':reader(audit,checker)}
 files['trace.mjs']=launch(folder,base,files)
 for k,b in files.items():put(base/k,b)
 for k in ('trace.mjs','read-trace.mjs'):run(base,'node','--check',k)
 result=run(base,'node','trace.mjs','--verify')
 a=json.loads(result.stdout)
 assert a['ok']and a['files']==101 and a['version']==REC and a['web']==load(folder/'derived.json')['output'] and a['profile']==PROFILE
 assert not result.stderr
 save(folder/'entry.json',dict(**a,locks=inv(tree(base)),runtime=RT,app=APP,diagnosticOnly=True,checkOnlyNoBrowser=True,
  previousAudit=h(audit),previousReader=h(checker/'read-trace.mjs'),previousChecker=h(checker/'check-report.mjs')))
 print(result.stdout.decode().strip())
if __name__=='__main__':make(*map(Path,sys.argv[1:]))
