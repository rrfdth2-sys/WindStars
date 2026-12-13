// Owner-local R01 signer. B12 -> B13 only. No generated key, secret parameter,
// networking, installation, backup enrolment, or certificate bypass.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, linkSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { readBadging, readSignedCert } from "./policy.mjs";
import { readPrivateEntry } from "./official-policy.mjs";
const here=dirname(fileURLToPath(import.meta.url)),win=process.platform==="win32",ext=win?".exe":"";
const app="art.windstars.realm.official",cert="8a1c21386d766f8699808ec115235313260c0dd455d4c462dd010de3f724d97a";
const previousSha="faee1e6fa922f26024f7e824482d5845504f6eebec4854b3c8288c0d0e8808ae";
const inputSha="70fdda29ad858b15fa4cf1bfb3be784ded0e03159ae03b82a1db6276673d6b99";
const inputFile="WindStars-0.4.0-B13-S6B-Official-INPUT-UNSIGNED.apk";
const outputFile="WindStars-0.4.0-B13-S6B-Official-UPDATE.apk";
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
function file(raw,max=100*1024*1024){
 const p=realpathSync(resolve(raw)),s=statSync(p);
 check(s.isFile()&&s.size>0&&s.size<=max,"需要可读取的本机文件。");
 return p;
}
const digest=p=>createHash("sha256").update(readFileSync(p)).digest("hex");
function sdk(){
 check(process.env.BUILD_TOOLS_DIR,"请设置 Windows 上实际安装的 BUILD_TOOLS_DIR（Android SDK Build Tools 35.0.0）。");
 const root=resolve(process.env.BUILD_TOOLS_DIR),aapt=join(root,"aapt2"+ext),zip=join(root,"zipalign"+ext),jar=join(root,"lib","apksigner.jar");
 check([aapt,zip,jar].every(p=>existsSync(p)&&statSync(p).isFile()),"build-tools 路径不正确。");
 const java=tool=>process.env.JAVA_HOME?join(process.env.JAVA_HOME,"bin",tool+ext):tool;
 const clean={...process.env};
 for(const k of Object.keys(clean))if(/keystore|secret|token|pass(word)?/i.test(k)||/^(JAVA_TOOL_OPTIONS|JDK_JAVA_OPTIONS|_JAVA_OPTIONS|CLASSPATH)$/.test(k))delete clean[k];
 const call=(what,args,{ask=false,capture=true}={})=>{
   const x=spawnSync(what,args,{env:clean,encoding:"utf8",maxBuffer:3*1024*1024,
     stdio:[ask?"inherit":"ignore",capture?"pipe":"inherit",ask?"inherit":"pipe"]});
   check(!x.error&&x.status===0,"Android SDK 或本机证书操作失败；未交付升级 APK。");
   return x.stdout;
 };
 return {meta:p=>readBadging(call(aapt,["dump","badging",p])),
   align:p=>call(zip,["-c","-P","16","4",p]),
   apk:(a,o)=>call(java("java"),["-jar",jar,...a],o),
   keytool:(a,o)=>call(java("keytool"),a,o)};
}
function meta(x,p,code){
 const m=x.meta(p);check(m.applicationId===app&&m.versionCode===code&&m.versionName==="0.4.0"&&
  m.minSdk===26&&m.targetSdk===35&&!m.declaresNetwork,"包名、版本、SDK 或权限不匹配。");
 x.align(p);return m;
}
function signed(x,p,code){
 const m=meta(x,p,code);
 const fingerprint=readSignedCert(x.apk(["verify","--verbose","--print-certs",p]),true);
 check(fingerprint===cert,"签名与原正式版的证书不一致。停止，不卸载或清除原应用。");
 return {package:m.applicationId,versionCode:m.versionCode,certificateSha256:fingerprint,apkSha256:digest(p)};
}
function signerKey(raw){
 const p=file(raw,8*1024*1024),rel=relative(realpathSync(here),p);
 check(isAbsolute(rel)||rel===".."||rel.startsWith(".."+sep),"现有签名库应留在工具目录之外。");
 for(let d=dirname(p);;d=dirname(d)){
  check(!existsSync(join(d,".git")),"签名库不可放进 Git 工作树。");
  if(d===dirname(d))break;
 }
 return p;
}
function autoSdk(){
 const good=p=>p&&["aapt2.exe","zipalign.exe","lib/apksigner.jar"].every(n=>existsSync(join(p,n)));
 if(good(process.env.BUILD_TOOLS_DIR))return process.env.BUILD_TOOLS_DIR;
 const local=process.env.LOCALAPPDATA;
 if(!local)return;
 const wind=join(local,"WindStars","BuildTools-35.0.0"), stock=join(local,"Android","Sdk","build-tools","35.0.0");
 const dirs=[wind,stock];
 for(let i=0;i<dirs.length&&i<65;i++){
   const p=dirs[i];if(good(p))return p;
   if(!p.startsWith(wind) || relative(wind,p).split(sep).filter(Boolean).length>=3)continue;
   try {
     for(const sub of readdirSync(p,{withFileTypes:true}))if(sub.isDirectory()&&!sub.isSymbolicLink()&&dirs.length<65)
       dirs.push(join(p,sub.name));
   } catch {}
 }
}
function autoOld(){
 const home=process.env.USERPROFILE;
 const folders=[here,...(home?[join(home,"Downloads"),join(home,"Desktop")]:[])];
 for(const d of [...new Set(folders)]) {
   try {
     const list=readdirSync(d,{withFileTypes:true}).filter(e=>e.isFile()&&/^WindStars.*B12.*\.apk$/i.test(e.name));
     list.sort((a,b)=>a.name.localeCompare(b.name));
     for(const e of list.slice(0,20)){
       const p=join(d,e.name);
       if(statSync(p).size===13_403_919 && digest(p)===previousSha)return p;
     }
   } catch {}
 }
}
function autoKey(){
 const root=process.env.LOCALAPPDATA;
 if(!root)return;
 const p=join(root,"WindStars","Release-Custody","release-key.p12");
 try { if(statSync(p).isFile())return p; } catch {}
}
async function wizard(){
 check(win&&process.stdin.isTTY&&process.stdout.isTTY,"请在所有者 Windows 上双击签发脚本。");
 const rl=createInterface({input:process.stdin,output:process.stdout});
 const cleanPath=s=>s.trim().replace(/^"([^"]+)"$/,"$1").replace(/^'([^']+)'$/,"$1");
 try {
   console.log("仅使用正式 Build 12 的现有签名继续签发；请勿在下列文件路径提示输入密码。");
   const sdk=autoSdk();if(sdk)console.log("找到本机 Android 签发工具。");
   process.env.BUILD_TOOLS_DIR=sdk??cleanPath(await rl.question("粘贴 Android SDK Build Tools 35.0.0 的目录，回车："));
   const knownOld=autoOld();if(knownOld)console.log("找到 SHA-256 完全匹配的正式 Build 12。");
   const old=knownOld??cleanPath(await rl.question("拖入或粘贴【已签的正式 Build 12 APK】，回车："));
   const knownKey=autoKey();
   if(knownKey)console.log("找到原签发目录；将验证 windstars 别名的正式公证书。");
   const key=knownKey??cleanPath(await rl.question("拖入或粘贴【原正式版现有签名库】，回车："));
   const alias=knownKey?"windstars":(await rl.question("原正式版密钥别名（如原来为 windstars 可直接回车）：")).trim()||"windstars";
   return ["sign",old,key,alias];
 } finally { rl.close(); }
}
async function main(){
 const raw=process.argv.slice(2);
 const [mode,...args]=raw.length===1&&raw[0]==="wizard"?await wizard():raw;
 if(mode==="verify"&&args.length===1){console.log(JSON.stringify(signed(sdk(),file(args[0]),13),null,2));return;}
 check(mode==="check"&&!args.length||mode==="sign"&&args.length===3,
  "用法：node sign-b13-s6b.mjs check | verify <已签APK> | sign <原B12签包> <现有签名库> <别名>。不输入密码参数。");
 if(mode==="sign")check(win&&process.stdin.isTTY&&process.stdout.isTTY,"只在所有者 Windows 的交互终端续签。");
 const x=sdk(),input=file(join(here,inputFile));
 check(digest(input)===inputSha,"未签输入 SHA-256 不匹配。");
 meta(x,input,13);
 if(mode==="check"){console.log(app+" / 13 / unsigned SHA-256 "+inputSha);return;}
 const [oldRaw,keyRaw,alias]=args,old=file(oldRaw);
 check(digest(old)===previousSha,"未提供上次实际交付的已签 Build 12。");
 signed(x,old,12);
 const out=join(here,outputFile);check(!existsSync(out),"已有升包输出，不覆盖。");
 check(/^[A-Za-z0-9_.-]{1,72}$/.test(alias)&&!alias.startsWith("-"),"请输入签发正式 Build 12 时同一个别名。");
 const key=signerKey(keyRaw);
 const pub=readPrivateEntry(x.keytool(["-J-Duser.language=en","-J-Duser.country=US","-list","-v","-keystore",key,"-alias",alias],{ask:true}));
 check(pub===cert,"现有别名不是正式 Build 12 的证书。未签发。");
 const temp=mkdtempSync(join(here,".r01-s6b-"));
 try{
   const draft=join(temp,"candidate.apk");
   x.apk(["sign","--ks",key,"--ks-key-alias",alias,
    "--v1-signing-enabled","false","--v2-signing-enabled","true","--v3-signing-enabled","true","--v4-signing-enabled","false",
    "--out",draft,input],{ask:true,capture:false});
   const evidence=signed(x,draft,13);
   linkSync(draft,out);
   console.log(outputFile);console.log(JSON.stringify(evidence,null,2));
 } finally{rmSync(temp,{force:true,recursive:true});}
}
try{await main()}catch(e){console.error(e.code?"文件或 SDK 操作失败。保留原 APK 和签名；不要覆盖或清除原数据。":e.message);process.exitCode=1;}
