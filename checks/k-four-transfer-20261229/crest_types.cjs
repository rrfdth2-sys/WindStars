const ts=require("typescript"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto")
const config=ts.readConfigFile("tsconfig.json",ts.sys.readFile)
const {options,fileNames,errors}=ts.parseJsonConfigFileContent(config.config,ts.sys,process.cwd(),{noEmit:true})
const host=ts.createCompilerHost(options),read=host.readFile,slot=path.resolve("src/game.ts")
let use=0
const hash=p=>crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex")
const test=process.argv[2]
host.readFile=(f,...a)=>path.resolve(f)===slot?(use++,fs.readFileSync(test,'utf8')):read.call(host,f,...a)
host.writeFile=()=>{throw new Error("read only")}
const p=ts.createProgram(fileNames,options,host)
const diagnostics=[...errors,...ts.getPreEmitDiagnostics(p)]
const mine=diagnostics.filter(z=>z.file&&path.resolve(z.file.fileName)===slot)
console.log(JSON.stringify({version:ts.version,count:fileNames.length,used:use,original:hash(slot),checked:hash(test),errors:diagnostics.length,game:mine.length,first:diagnostics.slice(0,4).map(z=>[z.code,z.file&&path.basename(z.file.fileName),String(z.messageText).slice(0,120)])}))
if(!use||diagnostics.length)process.exitCode=1
