"""Reuse only the pinned, original A harness. Load the two-file arrival overlay locally."""
from pathlib import Path
import hashlib,sys,subprocess,json
assert __debug__
mobile,inputs,android,meter,webview,overlay,out=map(lambda p:Path(p).resolve(),sys.argv[1:8])
here=Path(__file__).resolve().parent
def sha(s):return hashlib.sha256(s).hexdigest()
def sub(s,x,y):
 assert s.count(x)==1,x[:60]
 return s.replace(x,y)
assert sha((meter/'prepare.py').read_bytes())=='171f28368792a71649cc6039d392ee20d1572302172ad55f451c889f8e879964'
assert sha((meter/'native.ts.in').read_bytes())=='423c98b80f1fcc1a2529d5e55f38e2dca908e7cfcf8f5936e2ef288dcdfe1581'
subprocess.run([sys.executable,'-B',meter/'prepare.py',mobile,inputs,android,meter,webview,out,'A'],check=True)
a='src/main.ts';m='src/cartography/m02-full-world-perf.local.ts'
assert (out/m).read_bytes()==(mobile/'coach'/m).read_bytes()
for f in [a,m]:(out/f).write_bytes((overlay/f).read_bytes())
s=(out/'driver.ts').read_text().split(' const openMap=()=>{')[0]+' const drag=(x,type=\'pointermove\')=>'+(out/'driver.ts').read_text().split(' const drag=(x,type=\'pointermove\')=>')[1].split(' const signature=')[0]
s=sub(s,'2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e", "body"',sha((out/m).read_bytes())+'", "body"')
s=sub(s,'if(cfg.mode===\'Q\')globalThis.__WS_QA_HISTORY55=true','')
s=sub(s,'"mode": "A"','"mode": "arrival"')
s=sub(s,'const main=read("src/main.ts","utf8")','const main=here("src/main.ts")')
s=sub(s,'dialog,androidPreviewScope,view}){','dialog,androidPreviewScope,view,fullMeter,readStamp}){')
s=sub(s,'body.replace("yaw=look;pitch=tilt;",','body.replace("arrival(dialog,()=>last,","arrival(dialog,readStamp,").replace("yaw=look;pitch=tilt;",')
s=sub(s,'view:io.view,','view:io.view,fullMeter:frameMeter,readStamp:()=>last,')
select=(out/'driver.ts').read_text().split('   const tabs=el("layerNav")')[1].split('   selected.click()')[0]
s+=sub((here/'native.ts.in').read_text(),'/* SELECT */','   const tabs=el("layerNav")'+select)
assert 'if(!active&&!trace)return;' in (out/m).read_text()
assert '__WS_QA_HISTORY55'not in s and 'const baseline='not in s
(out/'arrival.ts').write_text(s)
subprocess.run(['node','-e',"""
const ts=require('typescript'),fs=require('fs')
const r=ts.transpileModule(fs.readFileSync('arrival.ts','utf8'),{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
if(r.diagnostics.length)throw Error(JSON.stringify(r.diagnostics).slice(0,300))
fs.writeFileSync('arrival.mjs',fs.readFileSync('prefix','utf8')+'\\n'+r.outputText)
"""],cwd=out,check=True)
print('compiled isolated host',sha((out/'arrival.mjs').read_bytes()))
