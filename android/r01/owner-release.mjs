// WindStars owner-local tooling. Never sends a key, password or app off the computer.
import { spawnSync } from "node:child_process";
import { closeSync, existsSync, linkSync, mkdtempSync, openSync, readFileSync, realpathSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { readBadging, readSignedCert } from "./policy.mjs";
import { readFormalPin, checkFormalPrevious, checkFormalSigned, digest } from "./formal-policy.mjs";
import { OFFICIAL, checkOfficialInput, checkOfficialMeta, checkFirstOfficial, checkBackupMount, readPrivateEntry, checkSingleIssue } from "./official-policy.mjs";
const here=dirname(fileURLToPath(import.meta.url));
const windows=process.platform==="win32", ext=windows?".exe":"";
const confirmBackup="--owner-confirms-encrypted-second-backup";
const clean={...process.env};
for(const k of Object.keys(clean))if(/pass(word)?|keystore|secret|token/i.test(k) || /^(JAVA_TOOL_OPTIONS|JDK_JAVA_OPTIONS|_JAVA_OPTIONS|CLASSPATH)$/.test(k))delete clean[k];
function checked(predicate,msg){if(!predicate)throw Error(msg)}
function run(command,args,{capture=false,interactive=false}={}){
  const r=spawnSync(command,args,{env:clean,encoding:"utf8",maxBuffer:3*1024*1024,
    stdio:[interactive?"inherit":"ignore",capture?"pipe":"inherit",interactive?"inherit":capture?"pipe":"inherit"],
    windowsHide:false});
  checked(!r.error&&r.status===0,"本机 JDK / SDK 操作未通过。没有新的可安装文件。");
  return r.stdout;
}
function jdk(name){return process.env.JAVA_HOME?join(process.env.JAVA_HOME,"bin",name+ext):name}
function tools(){
  checked(process.env.BUILD_TOOLS_DIR,"请显式设置 BUILD_TOOLS_DIR 指向已安装的 Android Build Tools（推荐 35.0.0）。");
  const d=resolve(process.env.BUILD_TOOLS_DIR),aapt=join(d,"aapt2"+ext),zip=join(d,"zipalign"+ext),apksigner=join(d,"lib","apksigner.jar");
  checked([aapt,zip,apksigner].every(p=>existsSync(p)&&statSync(p).isFile()),"所选 SDK 目录缺少 aapt2、zipalign 或 apksigner.jar。");
  return { apk:(a,o)=>run(jdk("java"),["-jar",apksigner,...a],o),
    badging:p=>run(aapt,["dump","badging",p],{capture:true}),
    align:p=>run(zip,["-c","-P","16","4",p],{capture:true}) };
}
function interactiveOwner(){
  checked(windows&&process.stdin.isTTY&&process.stdout.isTTY,
    "密钥操作只允许在所有者 Windows 的交互终端执行，禁止管道和非交互输入。");
}
function under(p,d){
  const rel=relative(d,p);
  return !rel||(!isAbsolute(rel)&&rel!==".."&&!rel.startsWith(".."+sep));
}
function secureLocation(p){
  checked(!under(p,realpathSync(here)),"签名保管位置必须在发布工具包之外。");
  checked(!/(^|[\\/])(OneDrive[^\\/]*|Dropbox[^\\/]*|Google Drive[^\\/]*)([\\/]|$)/i.test(p),"签名文件不要放在常见自动同步目录。");
  for(let d=statSync(p).isDirectory()?p:dirname(p);;d=dirname(d)){
    checked(!existsSync(join(d,".git")),"签名保管位置不能在 Git 工作树中。");
    if(d===dirname(d))break;
  }
  return p;
}
function directory(p){
  const d=realpathSync(resolve(p));checked(statSync(d).isDirectory(),"请预先创建指定本机目录。");return d;
}
function localFile(p,max=100*1024*1024){
  const f=realpathSync(resolve(p)),stat=statSync(f);checked(stat.isFile()&&stat.size>0&&stat.size<=max,"文件缺失或大小不合规。");return f;
}
function createOnce(path,value){
  writeFileSync(path,value,{flag:"wx",mode:0o600});
}
function keyName(alias){
  checked(/^[A-Za-z0-9_.-]{1,72}$/.test(alias)&&!alias.startsWith("-"),"密钥别名应是 1–72 个英文字母、数字、下划线或点号。");
  return alias;
}
function backupCertificate(primary,backup,alias,flag){
  checked(flag===confirmBackup,"请先由所有者核对第二备份位于独立加密位置，再明确确认。");
  const p=secureLocation(localFile(primary,8*1024*1024)), b=secureLocation(localFile(backup,8*1024*1024));
  checkBackupMount(p,b);
  // Compare encrypted containers only in RAM. Never print or store their bytes or digests.
  checked(digest(readFileSync(p))===digest(readFileSync(b)),"第二备份不是这一签名库的完整加密副本。");
  const report=run(jdk("keytool"),["-J-Duser.language=en","-J-Duser.country=US","-list","-v","-keystore",b,"-alias",keyName(alias)],
    {capture:true,interactive:true});
  return {path:p,certificate:readPrivateEntry(report)};
}
function pinnedInput(sdk){
  const f=localFile(join(here,OFFICIAL.unsignedFile));
  const sha=digest(readFileSync(f)),text=sdk.badging(f);
  checkOfficialInput(readBadging(text),sha);
  checked(text.includes("application-label:'"+OFFICIAL.label+"'"),"正式显示名称不一致。");
  checked(text.includes("launchable-activity: name='art.windstars.realm.Game'"),"游戏启动类被更改。");
  sdk.align(f);return f;
}
function signed(sdk,p){
  const f=localFile(p),meta=readBadging(sdk.badging(f));checkOfficialMeta(meta);sdk.align(f);
  const cert=readSignedCert(sdk.apk(["verify","--verbose","--print-certs",f],{capture:true}),true);
  return {...meta,cert,sha256:digest(readFileSync(f))};
}
function record(c,theCert){
  const raw=Buffer.from(JSON.stringify({
    kind:"windstars.android-identity/1",applicationId:OFFICIAL.applicationId,certificateSha256:theCert,
    purpose:"first-install",ownerCustodyConfirmed:true,backupCertificateMatched:true,previous:null,
    next:{versionCode:OFFICIAL.versionCode,versionName:OFFICIAL.versionName}
  },null,2)+"\n");
  const checksum=digest(raw);checkFirstOfficial(readFormalPin(raw,checksum));
  createOnce(join(c,OFFICIAL.identityFile),raw);
  console.log("正式应用证书 SHA-256："+theCert);
  console.log("身份文件 SHA-256："+checksum);
  console.log("请将这两个公开指纹分别保留在自己的独立发布记录中。未签发应用。");
}
function readAnchor(c){
  checked(process.env.WS_FORMAL_IDENTITY_SHA256,"请设置此前独立记录的 WS_FORMAL_IDENTITY_SHA256，不要用未核对的配置重新取指纹。");
  const x=readFormalPin(readFileSync(localFile(join(c,OFFICIAL.identityFile),8192)),process.env.WS_FORMAL_IDENTITY_SHA256);
  checkFirstOfficial(x);checkFormalPrevious(x,null);return x;
}
function createKey(owner){
  const c=secureLocation(directory(owner)),key=join(c,"release-key.p12"),lock=join(c,"create-once.lock");
  checked(!existsSync(key)&&!existsSync(join(c,OFFICIAL.identityFile)),"已有签名库或正式身份，不要新建或更换。");
  closeSync(openSync(lock,"wx",0o600));
  let tmp;
  try {
    tmp=mkdtempSync(join(c,".owner-key-"));
    const staged=join(tmp,"key.p12");
    run(jdk("keytool"),["-genkeypair","-storetype","PKCS12","-keystore",staged,"-alias","windstars",
      "-keyalg","RSA","-keysize","3072","-validity","10950","-dname","CN=WindStars Android Release"],{interactive:true});
    linkSync(staged,key);
    console.log("已在保管目录生成 release-key.p12（别名 windstars）。请先完成独立加密备份，再登记，不要上传它。");
  } finally {
    if(tmp)rmSync(tmp,{force:true,recursive:true});
    unlinkSync(lock);
  }
}
function main(){
  const [mode,...args]=process.argv.slice(2);
  if(mode==="check"&&args.length===0){
    pinnedInput(tools());console.log(OFFICIAL.applicationId+" · versionCode "+OFFICIAL.versionCode+" · UNSIGNED");
    console.log(OFFICIAL.unsignedSha);return;
  }
  if(mode==="verify"&&args.length===2){
    const x=readAnchor(secureLocation(directory(args[0]))),a=signed(tools(),args[1]);checkFormalSigned(x,a);
    console.log(JSON.stringify({applicationId:a.applicationId,versionCode:a.versionCode,certificateSha256:a.cert,apkSha256:a.sha256},null,2));return;
  }
  if(mode==="create-key"&&args.length===1){interactiveOwner();return createKey(args[0]);}
  if(!((mode==="enroll"&&args.length===5)||(mode==="sign"&&args.length===6)))
    throw Error("请按 README 的 check / create-key / enroll / sign / verify 步骤操作。切勿将密码写成参数。");
  interactiveOwner();
  const [owner,primary,alias,backup,flag,out]=args;
  const c=secureLocation(directory(owner)),sdk=tools(),input=pinnedInput(sdk),identity=join(c,OFFICIAL.identityFile);
  if(mode==="enroll"){
    checked(!existsSync(identity),"已有固定身份，不会覆盖。");
    return record(c,backupCertificate(primary,backup,alias,flag).certificate);
  }
  const x=readAnchor(c),receipt=join(c,OFFICIAL.receiptFile);
  checkSingleIssue(existsSync(receipt));
  const o=directory(out),outfile=join(o,OFFICIAL.outputFile),lock=join(c,"issue-b12.lock");
  checked(!existsSync(outfile),"已有输出文件，不会覆盖。");
  closeSync(openSync(lock,"wx",0o600));
  let tmp;
  try {
    checkSingleIssue(existsSync(receipt));
    const owner=backupCertificate(primary,backup,alias,flag);
    checked(owner.certificate===x.certificateSha256,"密钥公证书与本机固定身份不一致。");
    tmp=mkdtempSync(join(o,".r01-candidate-"));
    const candidate=join(tmp,"candidate.apk");
    sdk.apk(["sign","--ks",owner.path,"--ks-key-alias",keyName(alias),
      "--v1-signing-enabled","false","--v2-signing-enabled","true","--v3-signing-enabled","true","--v4-signing-enabled","false",
      "--out",candidate,input],{interactive:true});
    const a=signed(sdk,candidate);checkFormalSigned(x,a);
    const note={applicationId:a.applicationId,versionCode:a.versionCode,versionName:a.versionName,certificateSha256:a.cert,apkSha256:a.sha256};
    // Record issuance before publishing. A rare disk/link error is fail-closed; do not redo the same version.
    createOnce(receipt,JSON.stringify(note,null,2)+"\n");
    linkSync(candidate,outfile);console.log(OFFICIAL.outputFile);console.log(JSON.stringify(note,null,2));
  } finally {
    if(tmp)rmSync(tmp,{recursive:true,force:true});
    unlinkSync(lock);
  }
}
try{main()}catch(e){console.error(e.code?"本机文件或 SDK 操作失败。不要删除旧版本或变更签名。":e.message);process.exitCode=1;}
