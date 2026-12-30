import {createRequire}from'node:module'
import {readFileSync as read,writeFileSync as write}from'node:fs'
import {resolve,join}from'node:path'
import {createHash}from'node:crypto'
import assert from'node:assert/strict'
const [root,copy]=process.argv.slice(2).map(k=>resolve(k))
const ts=createRequire(join(root,'package.json'))('typescript')
const sha=b=>createHash('sha256').update(b).digest('hex')
const meta=JSON.parse(read(join(copy,'patch.json')))
const config=ts.readConfigFile(join(root,'tsconfig.json'),ts.sys.readFile)
assert(!config.error)
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,root)
assert.equal(parsed.errors.length,0)
const opts={...parsed.options,noEmit:true},host=ts.createCompilerHost(opts)
assert(opts.strict)
const previous=host.readFile,files=new Map()
for(const k of ['src/nature.ts','src/main.ts']){
 const src=join(root,k),code=read(join(copy,k),'utf8')
 assert.equal(sha(read(src)),meta.original[k]);assert.equal(sha(code),meta.candidate[k])
 files.set(src,code)
}
host.readFile=f=>files.get(f)??previous(f)
const program=ts.createProgram([...files.keys(),join(root,'src/vite-env.d.ts')],opts,host)
for(const [file,code] of files)assert.equal(program.getSourceFile(file).text,code)
const errors=ts.getPreEmitDiagnostics(program)
for(const d of errors.slice(0,6))console.error(d.file?.fileName.split('/').pop(),d.code,ts.flattenDiagnosticMessageText(d.messageText,' ').slice(0,220))
assert.equal(errors.length,0)
const report={compiler:ts.version,strict:opts.strict,files:program.getSourceFiles().length,noEmit:opts.noEmit,diagnostics:0,...meta}
write(join(copy,'types.json'),JSON.stringify(report,null,2)+'\n')
console.log('Strict OK',report.files)
