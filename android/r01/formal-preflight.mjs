// Offline, read-only release gate. No keystore arguments or build/sign/install actions.
import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { readBadging, readSignedCert } from "./policy.mjs";
import { checkFormalPrevious, checkFormalSigned, digest, readFormalPin } from "./formal-policy.mjs";

function sdkInspect(apk) {
  const fsdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT;
  if(!process.env.BUILD_TOOLS_DIR && !fsdk) throw Error("需设置 Android SDK Build Tools 35.0.0 路径。");
  const sdk=resolve(process.env.BUILD_TOOLS_DIR||join(fsdk,"build-tools","35.0.0"));
  const exe=process.platform==="win32"?".exe":"";
  const java=process.env.JAVA_HOME?join(process.env.JAVA_HOME,"bin","java"+exe):"java";
  const clean={...process.env};
  for(const key of ["JAVA_TOOL_OPTIONS","JDK_JAVA_OPTIONS","_JAVA_OPTIONS","CLASSPATH","WS_STORE_PASS","WS_KEYSTORE"])
    delete clean[key];
  const run=(cmd,args)=>{
    const r=spawnSync(cmd,args,{encoding:"utf8",env:clean,stdio:["ignore","pipe","pipe"],maxBuffer:2*1024*1024});
    if(r.error||r.status!==0) throw Error("Android SDK 校验失败：仅接受有效签名、对齐的 APK。");
    return r.stdout;
  };
  const p=resolve(apk);
  if(!statSync(p).isFile() || statSync(p).size>500*1024*1024) throw Error("需要完整的本地 APK（不超过 500 MiB）。");
  const meta=readBadging(run(join(sdk,"aapt2"+exe),["dump","badging",p]));
  run(join(sdk,"zipalign"+exe),["-c","4",p]);
  const cert=readSignedCert(run(java,["-jar",join(sdk,"lib","apksigner.jar"),"verify","--verbose","--print-certs",p]),true);
  return {...meta,cert,sha256:digest(readFileSync(p))};
}
function main() {
  const [mode,identityPath,previousPath,signedPath,...excess]=process.argv.slice(2);
  if(!identityPath || !previousPath || excess.length || !(mode==="plan"&&!signedPath || mode==="verify"&&signedPath))
    throw Error("用法：node formal-preflight.mjs plan <身份JSON> <上一正式APK或->；verify <身份JSON> <上一正式APK或-> <已签APK>");
  const pin=process.env.WS_FORMAL_IDENTITY_SHA256;
  if(!pin) throw Error("尚未提供经所有者核验的身份配置指纹。没有正式发布资格。");
  const p=resolve(identityPath);
  if(!statSync(p).isFile()||statSync(p).size>8192) throw Error("身份应为公开小型 JSON 记录。");
  const x=readFormalPin(readFileSync(p),pin);
  checkFormalPrevious(x,previousPath==="-"?null:sdkInspect(previousPath));
  let result={mode,purpose:x.purpose,applicationId:x.applicationId,certificateSha256:x.certificateSha256,
    versionCode:x.next.versionCode, versionName:x.next.versionName,identitySha256:pin,installAttempted:false};
  if(mode==="verify") {
    const app=sdkInspect(signedPath);
    checkFormalSigned(x,app);
    result={...result,signedApkSha256:app.sha256};
  }
  console.log(JSON.stringify(result,null,2));
  if(x.purpose==="first-install") console.log("这是首次正式安装，不能覆盖旧版，须保留两边导出后手动迁移。");
  if(mode==="plan") console.log("仅核验计划，没有构建、签名或安装应用。");
  else console.log("元数据门禁通过；还需真实 Android 验收、内容确认与所有者批准发布。");
}
try{main()}catch(error){console.error(error.code||error instanceof SyntaxError?"身份文件或 SDK 校验失败。没有发布任何 APK。":error.message);process.exitCode=1;}
