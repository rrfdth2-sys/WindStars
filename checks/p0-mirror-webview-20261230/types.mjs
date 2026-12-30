// Type-check without writing any files in the authorized source tree.
import {createRequire}from'node:module'
import {readFileSync as read}from'node:fs'
import {resolve,join}from'node:path'
import {createHash}from'node:crypto'
import assert from'node:assert/strict'
const root=resolve(process.argv[2]),ts=createRequire(join(root,'package.json'))('typescript')
const sha=b=>createHash('sha256').update(b).digest('hex')
const src=join(root,'src/cartography/m02-full-world-perf.local.ts')
const base=read(src,'utf8')
const code=base.replace('if(!active&&!trace)return;','if(!active)return;')
assert.equal(sha(base),'2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e')
assert.equal(sha(code),'7018c249b3fb94f686009812721e53f1a632d9ff74e8d3e44d90eab7b77e58e8')
const conf=ts.readConfigFile(join(root,'tsconfig.json'),ts.sys.readFile)
assert(!conf.error)
const parsed=ts.parseJsonConfigFileContent(conf.config,ts.sys,root)
assert.equal(parsed.errors.length,0)
const opts={...parsed.options,noEmit:true},host=ts.createCompilerHost(opts),original=host.readFile
assert(opts.strict)
host.readFile=f=>f===src?code:original(f)
const program=ts.createProgram([src,join(root,'src/vite-env.d.ts')],opts,host)
assert.equal(program.getSourceFile(src).text,code)
const diagnostics=ts.getPreEmitDiagnostics(program)
for(const d of diagnostics.slice(0,3))console.error(d.code,ts.flattenDiagnosticMessageText(d.messageText,' ').slice(0,180))
assert.equal(diagnostics.length,0)
assert.equal(sha(read(src)),sha(base))
console.log(JSON.stringify({compiler:ts.version,strict:opts.strict,noEmit:opts.noEmit,files:program.getSourceFiles().length,candidate:sha(code),source:sha(base),diagnostics:0},null,2))
