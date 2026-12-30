import {createRequire}from'node:module'
import {readFileSync as read}from'node:fs'
import {resolve,join}from'node:path'
import {createHash}from'node:crypto'
import assert from'node:assert/strict'
const [root,copy]=process.argv.slice(2).map(k=>resolve(k))
const req=createRequire(join(root,'package.json')),ts=req('typescript')
const sha=b=>createHash('sha256').update(b).digest('hex')
const src=join(root,'src/nature.ts')
const patch=read(join(copy,'src/nature.ts'),'utf8')
assert.equal(sha(read(src)),'5ce21918696aca8422e0d498dc2676e6870dda8907fb4727cb5fea0c511c7e86')
assert.equal(sha(patch),'3412598b492b8588c24946b343554cb9034d1af32e7efbb8d210b91a2ce8fe4a')
const config=ts.readConfigFile(join(root,'tsconfig.json'),ts.sys.readFile)
assert(!config.error)
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,root)
assert.equal(parsed.errors.length,0)
const opts={...parsed.options,noEmit:true},host=ts.createCompilerHost(opts)
assert(opts.strict)
const readOld=host.readFile
host.readFile=f=>f===src?patch:readOld(f)
const program=ts.createProgram([src,join(root,'src/vite-env.d.ts')],opts,host)
assert.equal(program.getSourceFile(src).text,patch)
const diagnostics=ts.getPreEmitDiagnostics(program)
for(const d of diagnostics.slice(0,4))console.error(d.code,ts.flattenDiagnosticMessageText(d.messageText,' ').slice(0,180))
assert.equal(diagnostics.length,0)
console.log(JSON.stringify({compiler:ts.version,strict:opts.strict,files:program.getSourceFiles().length,noEmit:opts.noEmit,candidate:sha(patch),original:sha(read(src)),diagnostics:0,threeJSON:sha(read(join(root,'node_modules/three/package.json')))},null,2))
