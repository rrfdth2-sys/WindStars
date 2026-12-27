// Generate only the test adapters. No legacy host, old game binary or trace is replayed.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync,symlinkSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync as run} from 'node:child_process'
process.umask(0o077)
const [refs,base,combined,fixture,out]=process.argv.slice(2).map(k=>resolve(k))
assert(out&&!existsSync(out))
const sha=b=>createHash('sha256').update(b).digest('hex')
function pin(file,hash){const b=read(join(refs,file));assert.equal(sha(b),hash,file);return b.toString()}
const put=(name,b)=>write(join(out,name),b,{flag:'wx'})
pin('48/inputs.mjs','519ecfc8a2f86ad49782135b2206d92e4a1c19706721701ff4c06a4c12a784a1')
pin('48/drive.mjs','7c7977faa1891829ba9d8d016108158419623d15ed1e826d4995d6060e905a44')
const {source,baseEnv,sub}=await import(pathToFileURL(join(refs,'48/inputs.mjs')))
const stage=JSON.parse(pin('stage.json','f127849ba8c080ac06bc75b186978480c9f9b0f008834ec9edda6fee9638ed60'))
const root=join(combined,'coach'),candidate=source(root),host69=source(join(base,'coach'))
assert.equal(host69.sha256,stage.original)
assert.equal(candidate.sha256,stage.candidate)
assert.equal(candidate.count,852)
const expected={...host69.files}
for(const d of stage.deltas){assert.equal(expected[d.file]??null,d.before);expected[d.file]=d.after}
assert.deepEqual(candidate.files,expected)
const v2=read(join(fixture,'input.json')),seed=read(join(fixture,'seed.json'))
assert.equal(sha(v2),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
assert.equal(sha(seed),'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
const v=JSON.parse(seed);v.position=JSON.parse(v2).position;assert.deepEqual(v,JSON.parse(v2))
const text=pin('48/native.mjs','3cbdcbfd242801c049095b8184263ff5e64926707ef4eff952d5144d546dbd06')
const meta=JSON.parse(pin('48/source.json','3d17727ba7cb49e6051d200ab7d829fda93e7553b893e68565ab00512993eda3')).modes.coach
const proof=JSON.parse(pin('48/web-coach.json','08d719f5789ac13492204218827a32ba22bc198e62bfd3f80c8a3330020b093e'))
assert.equal(meta.sha256,proof.source)
const extract=(a,b)=>{let i=text.indexOf(a),j=text.indexOf(b,i+1);assert(i>=0&&j>i);return text.slice(i,j)}
// Only pure substitution blocks of the original generator. Both output bytestrings must match the original M02-50 pins.
const generate=extract('import assert','const lane=')+
'const lane="ride",c03='+JSON.stringify(refs)+',meta='+JSON.stringify({sha256:meta.sha256})+',proof='+JSON.stringify({manifest:proof.manifest})+';\n'+
extract('const template=','const memory=')+extract("replace('72eaf86",'assert(!existsSync(out))')+'\nexport {code,host};\n'
mkdirSync(out);mkdirSync(join(out,'path2'));mkdirSync(join(out,'50'))
put('48.mjs',sub(generate,"'./inputs.mjs'",JSON.stringify(pathToFileURL(join(refs,'48/inputs.mjs')).href)))
const {code,host}=await import(pathToFileURL(join(out,'48.mjs')))
assert.equal(sha(code),'1eb55834336e621bc181d5dce62794aa216981a98de5a04a57becbadb4f43879')
assert.equal(sha(host),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef')
assert.equal(sha(code+host),'dd2c19e5851b8579d8c480c14e96d41960bae32453715c402aec6d3ca1ce8377')
put('path2/yard.mjs',code);put('path2/host.ts',host);put('path2/input.json',v2)
const gen50=pin('50/native.mjs','438da8f4723ab7f10002151414bd37502c2904531f507dc4816bfafaca5b4094')
const changed=Object.fromEntries(Object.entries(host69.files).filter(([k,h])=>k.startsWith('src/')&&candidate.files[k]!==h).map(([k])=>[k,candidate.files[k]]))
assert.equal(Object.keys(changed).length,6)
put('50.mjs',sub(gen50,"assert.deepEqual(Object.keys(changes),['src/cartography/m02-transfer-native-fixture.ts']);",
 'assert.deepEqual(changes,'+JSON.stringify(changed)+');'))
run(process.execPath,[join(out,'50.mjs'),out,base,root,join(out,'50'),'ride'],{stdio:'inherit',env:baseEnv()})
const driver=read(join(out,'50/yard.mjs'))
assert.equal(sha(read(join(out,'50/host.ts'))),sha(host))
const record={status:'PASS_ADAPTER_ONLY',drive48:sha(code),host48:sha(host),combined48:sha(code+host),generator50:sha(gen50),ride50WithCombinedAllowList:sha(driver),source:candidate.sha256,files:candidate.count,fixture:sha(v2)}
put('adapter.json',JSON.stringify(record,null,2)+'\n')
console.log(record)
