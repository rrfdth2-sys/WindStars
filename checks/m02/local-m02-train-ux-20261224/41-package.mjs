// Assemble a clean local WebView2 package from the user's existing host and verified private Web output.
// No directories are copied wholesale. Profiles, caches, logs, signing keys and saves are excluded.
import fs from "node:fs";
import {join,resolve,dirname} from "node:path";
import {pathToFileURL} from "node:url";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const d="checks/m02/local-m02-train-ux-20261224/",host="../../Windows-App-Preview-20261223",root="evidence/map-p019";
const app="WindStars-R20-D19-Experimental",src="Map-D19-R20",web=src+"/evidence/web-d19",zip=app+".zip";
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p));
const make=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:"wx"})};
const pins={"WindStarsHost.cs":"2d02fb98ae1d76546870cb704ae148dfd803c815b94a69489ba309c6429758c9",
 "WindStars.exe":"ef641f8d144936a3c9b6a06a12fa505fc488f8027f0dd7d10be0d7514b1849ca",
 "Microsoft.Web.WebView2.Core.dll":"e0d7ce1a7cd11f5ba3ca15986eef8fee405b40b72aa69d0fa98030baa910b9e7",
 "Microsoft.Web.WebView2.WinForms.dll":"8427511721a4cb7ada8d0e4466a46ef34106a20f9dfdf51f3ff0b12d969ec494",
 "WebView2Loader.dll":"aab9cedc175f7c4173a864e4d8b5708ccde7a2bd5fd07ea7365e85944e6aaff3",
 "sdk/package/LICENSE.txt":"0af8f1b807512aae39c2ac1aa4d0cae65cabecb6fd554b8439a5162a0d6eca55",
 "sdk/package/NOTICE.txt":"106423785c5b7eba0a8e61d1837f2132e9c828e20ad530f565d981c1df60dd90"};
for(const [file,h] of Object.entries(pins)){assert(!fs.lstatSync(join(host,file)).isSymbolicLink());assert.equal(hash(join(host,file)),h)}
assert.equal(fs.existsSync(app),false);assert.equal(fs.existsSync(zip),false);
const {verify,inventory}=await import(pathToFileURL(resolve(src,"tests/m02-r20-summon-build.local.mjs")));
const {inv,receipt}=verify(resolve(web)),build=json(d+"39-d19.json"),edge=json(d+"40-edge.json"),measured=edge.cases.find(c=>c.mode==="d19"&&c.site==="meadow");
const originalC=json(d+"38-package.json").zip;assert.equal(hash(originalC.file),originalC.sha256);assert.notEqual(app+".zip",originalC.file);
const originalA=json(d+"32-package.json").zip;
assert.equal(hash(originalA.file),originalA.sha256);assert.notEqual(app+".zip",originalA.file);
assert.equal(edge.status,"PASS");assert(measured.events.some(e=>e.stage==="cross-and-return"));
const rail=edge.cases.find(c=>c.mode==="d19"&&c.site==="yard");
assert.equal(rail.status,"PASS");assert.deepEqual(rail.source,build.inventory);
assert(rail.events.some(e=>e.stage==="blocked-close")&&rail.events.some(e=>e.stage==="reload-parked"&&e.data.unchangedKeys===8));
assert.deepEqual(receipt.result,build.inventory);assert.deepEqual(receipt.result,measured.source);
assert.equal(measured.status,"PASS");assert.equal(measured.events[0].data.ready,"1");
assert.equal(receipt.result.sha256,"75c64c8bab646f1a7f6ecf3ad41f041bcf5d4940eb483f1b5022c98935c598c7");
const original=Object.fromEntries(Object.entries(pins).map(([k,v])=>[k,v]));
make(root+"/package-before.json",JSON.stringify({original,web:receipt.result},null,2)+"\n");
for(const p of Object.keys(pins)){
 if(p==="WindStarsHost.cs")continue;
 const name=p.startsWith("sdk/")?"WebView2-"+p.split("/").at(-1):p;
 make(join(app,name),read(join(host,p)));
}
for(const {name,sha256} of inv){
 assert(!name.includes("..")&&!name.includes(":")&&!name.startsWith("/"));
 assert.equal(hash(join(web,name)),sha256);
 make(join(app,"game",name),read(join(web,name)));
}
assert.deepEqual(inventory(join(app,"game")),inv);
const note=[
 "风与群星之境  ·  R20 完整世界 D19 性能实验版",
 "仅供本机测试。保留原 A、C18 和旧目录。D19 启用第 17 阶段与第 19 阶段计数修正，保留停车缓存和原静态合批。实测移动帧间隔变长，60 FPS 未达标。",
 "",
 "将整个文件夹解压到较短的新可写目录，双击 WindStars.exe。保留 game 及同目录的三个 DLL。需要 Windows 和已安装的 Microsoft Edge WebView2 运行时。",
 "首次载入完整世界需要一段时间。游戏使用独立的 desktop-profile，保留该目录即可保留此预览进度。请勿拷入正式存档，也不要在压缩包内直接运行。",
 "用 WASD 或左侧摇杆移动，拖动画面转向。在银岭换乘站等原车停稳后，再放下踏板、走进车厢。离开时先起身并走回站台后再收起踏板。",
 "默认从原游戏入口开始。银岭矿车与封闭试验客车相互独立。没有开放封存接轨或新增线路。",
 "此包只供本机私有验证。已保留全图与原角色，PC 流畅度目标未通过。请勿公开分发私有资源。",
 "",
 "回退时关闭此窗口，重新使用上一版独立预览。不要用此包覆盖旧目录。",
 "版本依据  eb2ceebdef02389af9e2df927f9273d56150bdaa","Web 清单 SHA256  "+receipt.result.sha256
];
make(join(app,"使用说明.txt"),"\uFEFF"+note.join("\r\n")+"\r\n");
const files=inventory(app);assert(files.length===inv.length+7);
make(join(app,"SHA256SUMS.txt"),files.map(x=>x.sha256+"  "+x.name+"\n").join(""));
const exact=inventory(app);
for(const {name} of exact)assert(!/profile|savebook|\.log$|storage|node_modules|\.key$|\.pfx$|\.keystore$|^sdk\//i.test(name),name);
const tar=args=>{const r=spawnSync("tar.exe",args,{encoding:"utf8",windowsHide:true});assert.equal(r.status,0,r.stderr);return r.stdout};
tar(["-a","-cf",zip,app]);
const listed=tar(["-tf",zip]).trim().split(/\r?\n/);
assert(listed.every(x=>x.startsWith(app+"/")&&!x.includes("..")&&!x.includes(":")));
const scratch=fs.mkdtempSync(resolve(root,"unpacked-"));
tar(["-xf",resolve(zip),"-C",scratch]);
assert.deepEqual(inventory(join(scratch,app)),exact);
for(const [p,h] of Object.entries(pins))assert.equal(hash(join(host,p)),h);
assert.equal(hash(originalA.file),originalA.sha256);
assert.equal(hash(originalC.file),originalC.sha256);
const record={status:"PASS",experimental:true,priorC18:originalC.sha256,stableSHA256:originalA.sha256,scope:"local private archive verification only",source:"eb2ceebdef02389af9e2df927f9273d56150bdaa",app,web:receipt.result,host:pins,
 files:exact.length,allSHA256:sha(JSON.stringify(exact)),zip:{file:zip,sha256:hash(zip),bytes:fs.statSync(zip).size},
 unpackedMatch:true,profiles:0,saves:0,webviewLaunch:"NOT RUN",android:"NOT RUN",uploaded:false};
make(d+"41-package.json",JSON.stringify(record,null,2)+"\n");console.log(record.files,record.web,record.zip);
