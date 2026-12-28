// Inspect only the two touched TypeScript modules in the K project context.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
const [root,out]=process.argv.slice(2),ts=createRequire(join(root,'package.json'))('typescript')
const overlay=JSON.parse(read(join(out,'overlay.json')))
const seen=new Set(),files=new Map(overlay.loaded.map(k=>[resolve(root,k),k]))
assert.equal(ts.version,'5.9.3')
const config=ts.readConfigFile(join(root,'tsconfig.json'),ts.sys.readFile)
assert(!config.error)
const settings=ts.parseJsonConfigFileContent(config.config,ts.sys,root,{noEmit:true})
assert(!settings.errors.length)
const host=ts.createCompilerHost(settings.options)
const get=host.readFile.bind(host)
host.readFile=name=>{
  const k=files.get(name)
  if(!k)return get(name)
  const buf=read(join(out,'overlay',k))
  assert.equal(createHash('sha256').update(buf).digest('hex'),overlay.changed[k])
  seen.add(k)
  return buf.toString()
}
const program=ts.createProgram(settings.fileNames,settings.options,host)
const receipt={ts:ts.version,files:[]}
for(const [path,k] of files){
  const f=program.getSourceFile(path)
  assert(f&&seen.has(k))
  const errors=[...program.getSyntacticDiagnostics(f),...program.getSemanticDiagnostics(f)]
  for(const e of errors)console.error(k,e.code,ts.flattenDiagnosticMessageText(e.messageText,' '))
  receipt.files.push([k,errors.length])
  if(errors.length)process.exitCode=1
}
console.log(JSON.stringify(receipt))
