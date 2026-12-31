// Run the original R8-69 tsconfig with the same one-file substitution as Vite.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {apply,done,stamp} from './trial.mjs'
const ts=createRequire(resolve('package.json'))('typescript')
assert.equal(ts.version,'5.9.3')
const config=ts.readConfigFile('tsconfig.json',ts.sys.readFile)
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,process.cwd(),{noEmit:true})
assert.deepEqual(parsed.errors,[])
const host=ts.createCompilerHost(parsed.options)
const get=host.getSourceFile.bind(host)
host.getSourceFile=(file,...args)=>{
 if(resolve(file)!==resolve(stamp.path))return get(file,...args)
 const src=apply(ts.sys.readFile(file),resolve(file))
 return ts.createSourceFile(file,src,ts.ScriptTarget.ES2022,true)
}
const prog=ts.createProgram(parsed.fileNames,parsed.options,host)
const err=ts.getPreEmitDiagnostics(prog)
done()
if(err.length)throw Error(ts.formatDiagnostics(err,host).slice(0,1000))
console.log(JSON.stringify({compiler:ts.version,files:parsed.fileNames.length,digest:stamp.variant,noEmit:parsed.options.noEmit,errors:err.length}))
