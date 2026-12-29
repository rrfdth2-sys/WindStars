// No emit. Compile both candidate modules in memory under the project's actual options.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const root=process.cwd(),ts=require("node:module").createRequire(path.join(root,"package.json"))("typescript")
const config=ts.readConfigFile("tsconfig.json",ts.sys.readFile)
assert(!config.error)
const c=ts.parseJsonConfigFileContent(config.config,ts.sys,root,{noEmit:true})
assert(!c.errors.length)
const host=ts.createCompilerHost(c.options),read=host.readFile.bind(host)
const files=new Map(),seen=new Set()
for(const [name,a,b]of JSON.parse(fs.readFileSync(path.join(__dirname,"trial.json")))){
 const f=path.resolve("src/cartography",name+".ts")
 const src=files.get(f)??read(f)
 assert.equal(src.split(a).length,2)
 files.set(f,src.replace(a,b))
}
host.readFile=f=>{
 const name=path.resolve(f)
 if(!files.has(name))return read(f)
 seen.add(name)
 return files.get(name)
}
const prog=ts.createProgram(c.fileNames,c.options,host)
assert.equal(seen.size,2)
const issues=ts.getPreEmitDiagnostics(prog)
console.log("modules",seen.size,"diagnostics",issues.length,"roots",c.fileNames.length,"ts",ts.version)
for(const i of issues.slice(0,8))console.log(i.file?.fileName.split('/').pop(),i.code,ts.flattenDiagnosticMessageText(i.messageText,' ').slice(0,125))
process.exitCode=+(issues.length>0)
