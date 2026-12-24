// Run from M02 root. Check five local contexts, simulate the actual keyboard,
// pointer and gamepad handlers, and only then write an exact main.ts delta.
import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {resolve} from "node:path";
import ts from "typescript";
import * as T from "three";
const candidate="Unified-Core-7ee4e10-M02",review="checks/m02/local-m02-train-ux-20261224/",rel="src/main.ts";
const read=f=>fs.readFileSync(f,"utf8"),json=p=>JSON.parse(read(p)),sha=s=>createHash("sha256").update(s).digest("hex");
const source=read(candidate+"/"+rel),controls=read(candidate+"/src/controls.ts"),files=json("evidence/core-p014/integrated-files.json");
const edits=[["    Space: \"jump\",\n  };\n  let stickId=-1,heading=0,directed=false;\n  // An unrelated key-up, camera drag or pad disconnect must never resolve a hold.\n  // A numeric owner is the captured attack button pointer, not a device index.\n  type AttackSource = \"mouse\" | \"keyboard\" | \"pad\" | number;","    Space: \"jump\",\n  };\n  let stickId=-1,heading=0,directed=false;\n  const held: Partial<Record<\"jump\" | \"run\", number>> = {};\n  // An unrelated key-up, camera drag or pad disconnect must never resolve a hold.\n  // A numeric owner is the captured attack button pointer, not a device index.\n  type AttackSource = \"mouse\" | \"keyboard\" | \"pad\" | number;"],["  function releaseControls(){\n    keys.clear();\n    up=down=directed=false;\n    centerStick();\n    attackOwner=undefined;\n    pointers.clear();","  function releaseControls(){\n    keys.clear();\n    up=down=directed=false;\n    held.jump = held.run = undefined;\n    centerStick();\n    attackOwner=undefined;\n    pointers.clear();"],["  onkeydown = (e) => {\n    start();\n    if(rail?.keyEvent(e,true)){e.preventDefault();return;}\n    if (e.repeat || dialog.open || (rail?.busy()&&e.code===\"KeyX\")) return;\n    if (\n      e.code === \"KeyH\" ||\n      (document.body.classList.contains(\"hidden\") && e.code === \"Escape\")","  onkeydown = (e) => {\n    start();\n    if(rail?.keyEvent(e,true)){e.preventDefault();return;}\n    if (e.repeat || dialog.open) return;\n    // A docked passenger owns the avatar even when no train consumes keys.\n    // Keep train commands above this guard and allow free-camera navigation.\n    if (!lens && rail?.busy() &&\n        (Object.hasOwn(commands, e.code) || /^(Key[WASDZ]|ShiftLeft|ShiftRight|ControlLeft)$/.test(e.code))) {\n      e.preventDefault();\n      return;\n    }\n    if (\n      e.code === \"KeyH\" ||\n      (document.body.classList.contains(\"hidden\") && e.code === \"Escape\")"],["  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{\n    if(e.pointerId===stickId)centerStick();\n  };\n  el(\"jump\").onpointerdown = (e) => {\n    if(rail?.busy())return;\n    el(\"jump\").setPointerCapture(e.pointerId);\n    up = true;\n    if (!lens) game.press(\"jump\");\n  };\n  el(\"run\").onpointerdown = (e) => {\n    if(rail?.busy())return;\n    el(\"run\").setPointerCapture(e.pointerId);\n    down = true;\n  };\n  el(\"jump\").onlostpointercapture = () => (up = false);\n  el(\"run\").onlostpointercapture = () => (down = false);\n  const key = (s: string) => Number(keys.has(s)),\n    dir = new V();\n  let shoulder = 0, swimDrop = 0;","  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{\n    if(e.pointerId===stickId)centerStick();\n  };\n  for (const code of [\"jump\", \"run\"] as const) {\n    const button = el(code);\n    button.onpointerdown = (e) => {\n      if (rail?.busy() || dialog.open || held[code] !== undefined) return;\n      button.setPointerCapture(e.pointerId);\n      held[code] = e.pointerId;\n      if (code === \"jump\") {\n        up = true;\n        if (!lens) game.press(\"jump\");\n      } else down = true;\n    };\n    button.onpointerup = button.onpointercancel = button.onlostpointercapture = (e) => {\n      if (held[code] !== e.pointerId) return;\n      held[code] = undefined;\n      if (code === \"jump\") up = false;\n      else down = false;\n    };\n  }\n  const key = (s: string) => Number(keys.has(s)),\n    dir = new V();\n  let shoulder = 0, swimDrop = 0;"],["      return;\n    }\n    const transported=rail?.tick(dt);\n    if(!transported)game.tick(dir, run, up || pad.up || !!key(\"Space\"), heading);\n    world.tick(p);\n    school.tick(dt,p,quality);","      return;\n    }\n    const transported=rail?.tick(dt);\n    // An axis pressed during stand-up must pass through neutral before walking.\n    if (transported && !rail?.busy()) pad.clear();\n    if(!transported)game.tick(dir, run, up || pad.up || !!key(\"Space\"), heading);\n    world.tick(p);\n    school.tick(dt,p,quality);"]];
assert.equal(sha(controls),files["src/controls.ts"]);
const pre=files[rel],after=process.argv.includes("--verify");
const original=after?read("evidence/core-p014/main-before-input.ts"):source;
assert.equal(sha(original),pre);
let revised=original;
for(const [a,b] of edits){assert.equal(revised.split(a).length,2,a.slice(0,56));revised=revised.replace(a,()=>b)}
if(after)assert.equal(revised,source);
function exact(s,a,b){
 const i=s.indexOf(a),j=s.indexOf(b,i+a.length);
 assert(i>=0&&j>i,a);return s.slice(i,j);
}
async function make(text){
 const buttons={},events=[],drives=[],keys=new Set(),axis=[0,0,0,0],pad={index:1,mapping:"standard",connected:true,axes:axis,buttons:[]};
 const el=code=>buttons[code]??={setPointerCapture(i){this.owner=i}};
 const game={hold:-1,queue:[],press(s){events.push(s);if(s==="down")game.hold=0;if(s==="up"||s==="attackCancel")game.hold=-1},
   tick(v,run,jump){drives.push({x:v.x,z:v.z,run,jump})}};
 let busy=true,releasing=false,train=false;
 const rail={busy:()=>busy,keyEvent:(e,pressed)=>{if(train&&e.code==="KeyF"){events.push("rail-"+pressed);return true;}return false;},
   tick(){const result=busy;if(releasing){busy=false;releasing=false;}return result;}};
 const src=`export function bind(T,el,keys,game,rail,navigator){\n${controls.replaceAll("export ","")}
 const V=T.Vector3,{sin,cos}=Math,clamp=T.MathUtils.clamp,androidPreviewScope=false,pointers=new Map(),dialog={open:false};
 const start=()=>{},document={body:{classList:{contains:()=>false}}};
 const KeyboardEvent=class{constructor(t,d){this.code=d.code}};
 let up=false,down=false,stickX=0,stickY=0,yaw=0,pitch=0,lens=false,onkeydown,onkeyup,onblur;
 ${exact(text,"  const commands: Record<string, string>","  const swordMode=")}
 ${exact(text,"  function releaseControls(){",'  window.addEventListener("pointerdown", start);')}
 ${exact(text,text.includes("const held: Partial")?'  for (const code of ["jump", "run"] as const)':'  el("jump").onpointerdown =','    world.tick(p);')}
 }
 return {onkeydown,onkeyup,releaseControls,simulate,dialog,lens:v=>lens=v,buttons:()=>({up,down})};
 }`;
 const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 const {bind}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
 const h=bind(T,el,keys,game,rail,{getGamepads:()=>[pad]});
 const press=(code,up=false)=>{let prevented=false;h[up?"onkeyup":"onkeydown"]({code,repeat:false,preventDefault(){prevented=true}});return prevented;};
 const tick=()=>h.simulate(1/60);
 train=true;assert(press("KeyF")&&press("KeyF",true));assert.deepEqual(events.splice(0),["rail-true","rail-false"]);train=false;
 const attempts=["KeyW","KeyA","KeyS","KeyD","ShiftLeft","ShiftRight","ControlLeft","Space","KeyQ","KeyR","KeyE","KeyX","KeyZ","KeyF"];
 const blocked=attempts.filter(code=>press(code)),leaked=[...keys],actions=events.splice(0);
 h.releaseControls();h.lens(true);press("KeyW");assert(keys.has("KeyW"));press("KeyW",true);h.lens(false);
 h.releaseControls();tick();axis[1]=-1;releasing=true;tick();for(let i=0;i<36;i++)tick();
 const drift=drives.filter(d=>Math.abs(d.z)>.001).length;
 axis[1]=0;tick();axis[1]=-1;tick();assert.equal(drives.at(-1).z,-1);
 axis[1]=0;tick();press("KeyQ");assert(events.includes("Q"));press("KeyQ",true);
 const held={};
 for(const [name,k] of [["jump","up"],["run","down"]]){
   const b=buttons[name];h.releaseControls();events.length=0;
   b.onpointerdown({pointerId:21});b.onpointerdown({pointerId:22});b.onlostpointercapture({pointerId:22});
   held[name]={owner:b.owner,heldAfterOtherRelease:h.buttons()[k],commands:events.length};
   b.onlostpointercapture({pointerId:21});assert(!h.buttons()[k]);
   if(text===revised){
     for(const end of ["onpointerup","onpointercancel","onlostpointercapture"]){
       b.onpointerdown({pointerId:23});assert(h.buttons()[k]);b[end]({pointerId:23});assert(!h.buttons()[k]);
     }
     h.dialog.open=true;b.onpointerdown({pointerId:24});assert(!h.buttons()[k]);h.dialog.open=false;
     b.onpointerdown({pointerId:25});h.releaseControls();b.onpointerdown({pointerId:26});b.onlostpointercapture({pointerId:25});
     assert(h.buttons()[k]);b.onpointerup({pointerId:26});
   }
 }
 return {blocked:blocked.length,attempts:attempts.length,leaked,actions,axisTicksAfterRelease:drift,held,
   trainFirst:true,lensNavigation:true,footAfterNeutral:true};
}
const prior=await make(original),now=await make(revised);
assert(prior.axisTicksAfterRelease===36&&prior.leaked.includes("KeyW")&&prior.actions.includes("Q")&&!prior.held.run.heldAfterOtherRelease);
assert(now.axisTicksAfterRelease===0&&now.blocked===now.attempts&&!now.leaked.length&&!now.actions.length);
assert(now.held.jump.commands===1&&Object.values(now.held).every(z=>z.owner===21&&z.heldAfterOtherRelease));
const receipt={status:"PASS",reviewBase:"cec52e13a61b8f3190975a92bb6f3e01617ed486",donor:"dfe7baa6e86bb6b177f7e0fa3bfe7477a5e0033d",donorBlob:"7bee0a53616a2d83f978a025304ed5a3ad279fa5",
 originalDonorEntry:"173f581c41e59ff63540a9fa376f3b7df232fb09056382a9ff31cb9a9f8fc835",sha256Before:pre,sha256After:sha(revised),controls:sha(controls),matchedHunks:edits.length,
 prior,now,scope:"Candidate main.ts input handlers, real StandardPad and synthetic events. No R8 builder, no movement or physics replacement.",
 realTouch:"NOT RUN",fullWorld:"HOLD",android:"NOT RUN"};
if(!after){
 const write=(p,b)=>fs.writeFileSync(p,b,{flag:"wx"}),old="evidence/core-p014/main-before-input.ts",next="evidence/core-p014/main-after-input.ts";
 for(const p of [old,next,review+"24-input.patch",review+"24-input.json"])assert(!fs.existsSync(p));
 write(old,original);write(next,revised);
 const git=(cwd,args,want=0)=>{const r=spawnSync("git",["-c","core.autocrlf=false",...args],{cwd,windowsHide:true,encoding:"utf8"});assert.equal(r.status,want,r.stderr.slice(0,360));return r.stdout};
 const patch=git(".",["diff","--no-index","--full-index","--",old,next],1).replaceAll("a/"+old,"a/"+rel).replaceAll("b/"+next,"b/"+rel);
 assert.equal(patch.match(/^@@ /gm).length,5);write(review+"24-input.patch",patch);
 const path=resolve(review+"24-input.patch");
 git(candidate,["apply","--check",path]);git(candidate,["apply",path]);assert.equal(sha(read(candidate+"/"+rel)),receipt.sha256After);git(candidate,["apply","--reverse","--check",path]);
 write(review+"24-input.json",JSON.stringify({...receipt,patch:sha(patch)},null,2)+"\n");
}
console.log(JSON.stringify(receipt));
