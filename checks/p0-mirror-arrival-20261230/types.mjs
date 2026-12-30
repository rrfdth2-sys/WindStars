// Strict TypeScript check in memory with the shipped tsconfig and flag types.
import {createRequire}from'node:module'
import {readFileSync as read}from'node:fs'
import {resolve,join,relative}from'node:path'
import assert from'node:assert/strict'
const root=resolve(process.argv[2]),tmp=resolve(process.argv[3]),ts=createRequire(join(root,'package.json'))('typescript')
const files=['src/main.ts','src/cartography/m02-full-world-perf.local.ts']
const conf=ts.readConfigFile(join(root,'tsconfig.json'),ts.sys.readFile);assert(!conf.error)
const parsed=ts.parseJsonConfigFileContent(conf.config,ts.sys,root);assert.equal(parsed.errors.length,0)
const opts={...parsed.options,noEmit:true}
function run(patched){
 const host=ts.createCompilerHost(opts),original=host.readFile
 assert(opts.strict)
 if(patched)host.readFile=f=>files.includes(relative(root,f))?read(join(tmp,relative(root,f)),'utf8'):original(f)
 const program=ts.createProgram(parsed.fileNames,opts,host)
 for(const f of files)assert.equal(program.getSourceFile(join(root,f)).text,read(join(patched?tmp:root,f),'utf8'))
 const diagnostics=ts.getPreEmitDiagnostics(program)
 for(const x of diagnostics.slice(0,10))console.error(x.file&&relative(root,x.file.fileName),x.code,ts.flattenDiagnosticMessageText(x.messageText,' ').slice(0,170))
 return {files:program.getSourceFiles().length,diagnostics:diagnostics.length}
}
const candidate=run(true)
const base=run(false)
console.log(JSON.stringify({compiler:ts.version,strict:opts.strict,noEmit:opts.noEmit,candidate,base},null,2))
assert.equal(candidate.diagnostics,0);assert.equal(base.diagnostics,0)
