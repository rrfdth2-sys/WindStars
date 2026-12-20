// Private Web-only candidate. This never signs or decides a release surface.
import {createHash} from "node:crypto";
import {readFileSync,realpathSync} from "node:fs";
import path from "node:path";
import {defineConfig} from "vite";
import main from "./vite.config";
import {railRecipe} from "./tools/u01-rail-mount.mjs";
import {shaftCivilSHA,shaftPath} from "./tools/m02-shaft-pin.mjs";
const pin=process.env.WS_M02_DISTRICT_SHA256;
const source=process.env.WS_M02_DISTRICTS;
const verifiedPublic=process.env.WS_M02_PUBLIC;
if(!pin||!/^[a-f0-9]{64}$/.test(pin)||!source||!verifiedPublic)throw Error("M02 pinned field input and approved public assets required");
const f=realpathSync(source),bytes=readFileSync(f);
if(createHash("sha256").update(bytes).digest("hex")!==pin)throw Error("M02 tested terrain fingerprint mismatch");
const values=JSON.parse(bytes.toString("utf8"));
if(!Array.isArray(values)||values.filter(d=>d.exterior).length!==1||!values.some(d=>d.id==="creekwind"&&d.exterior?.tributary))
  throw Error("M02 requires the actual sampled Creekwind district");
process.env.VITE_WS_M02_WORLD="1";
const dual=process.env.WS_M02_DUAL==="1";
const regional=railRecipe(pin)?"1":"";
const joint=process.env.WS_U01_JOINT??"";
if(!["","1"].includes(joint)||joint&&!dual)throw Error("U01 requires both verified regional services");
if(dual&&process.env.WS_M02_THROUGH!=="1")throw Error("Dual candidate requires sealed through source");
const manualGLift=process.env.WS_U01_G_MANUAL_LIFT??"";
if(!["","1"].includes(manualGLift)||manualGLift&&(!joint||!dual||process.env.WS_U01_G!=="1"||
  process.env.WS_M02_THROUGH!=="1"||
  createHash("sha256").update(readFileSync("studio/examples/m02/meadow-jade-lift.geometry.json")).digest("hex")!=="855bdc1f1ab92851ec12696c6cce466111e628f85b4bc2c8eb363c727dc0881d"))
  throw Error("Private opt-in lift requires pinned complete G and lift geometry");
const labS43=process.env.WS_U01_G_S43??"";
if(!["","1"].includes(labS43)||labS43&&(!manualGLift||
   createHash("sha256").update(readFileSync("studio/examples/m02/creekwind-return-foothill-s43.candidate.json")).digest("hex")!=="5f5974e08638741a7b9c1f745c054587e8486c4185f60a56ebbd93663ac800af"))
  throw Error("s43 lab requires the independent pinned G manual branch");
const returnCold=process.env.WS_U01_RETURN_COLD??"";
const returnPilot=process.env.WS_U01_RETURN_MOUTH_PILOT??"";
const returnAuto=process.env.WS_U01_RETURN_AUTOMATIC==="1";
if(returnAuto&&returnPilot!=="lap")throw Error("Automatic trial requires isolated physical return");
if(returnCold&&(!labS43||process.env.WS_U01_S43_NEXT||process.env.WS_U01_WEST_CHAIN||
  process.env.WS_U01_JADE_BANK_NEXT||returnCold!==(returnPilot==="lap"?"33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868":"ece9a83632874055b21f231c16c3babc636973ab26e451ef5a2c4ce927c5c70c")))
 throw Error("Unified return verification must be explicit, closed, exact, and not duplicate either existing segment");
if(returnPilot&&(!["s43","both","lap"].includes(returnPilot)||!returnCold))throw Error("Dry engineering receiver requires the exact complete built closure");
const s43next=process.env.WS_U01_S43_NEXT??"",s43withhold=process.env.WS_U01_S43_NEXT_WITHHOLD??"";
if(!["","1"].includes(s43next)||!["","1"].includes(s43withhold)||s43withhold&&!s43next||
  s43next&&(!labS43||createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-foothill-next.candidate.json")).digest("hex")!=="f6bfd3818f3ea17cdb99d99add4af143acc83b577d5aa2bbc4c17303423c93ee"||
    createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-inner-turn.candidate.json")).digest("hex")!=="a7154a9c5c9b8e0075c942a1aebbf56350ce9782d5d38b03fcf6865e3292f6af"))
 throw Error("s43 native extension requires its original isolated pin and exact next dry formation");
const s43front=process.env.WS_U01_S43_FRONT??"";
const s43frontFiles=[
 ["north-elbow","b6ac5cf2f9cc8671ade061d9fee9a9c0fc7eed93b512884e871be3857e70854a"],
 ["s43-farm-bypass","6db213e41fac57d7c1597ab0b6c0f91e8495435cec546f80acd4a19509d9cb13"],
 ["cw-ring-span-rev2","638c4bfc9af606959e8a0ebf47825432d480578d98e7897661ff18543780b2ee"],
 ["cw-ring-span-rev3","6269ae0a1f6fe97f62c2e3fe63ca0c407310a2807d2cec982eb3832b1b46cc21"]
];
const bridgePick=s43front==="bridge"?2:s43front==="bridge3"?3:-1;
if(!["","farm","bridge","bridge3"].includes(s43front)||s43front&&(!s43next||s43frontFiles.some(([id,sha],i)=>
   (i<2||i===bridgePick)&&createHash("sha256").update(readFileSync(`studio/examples/m02/jade-s43-return-${id}.candidate.json`)).digest("hex")!==sha)))
 throw Error("S43 front requires exact sealed dry sections");
// Structural source is part of the strict production build contract, not
// merely a consequence of a later Rapier query. Refuse bad Forge bytes before
// allocating a production browser or writing any candidate profile.
if(bridgePick>=0){
 const {geometry}=JSON.parse(readFileSync(`studio/examples/m02/jade-s43-return-${s43frontFiles[bridgePick][0]}.candidate.json`,"utf8"));
 const invalid=geometry.parts.filter((p:{id:string;role:unknown;vertices:unknown[][]})=>
  typeof p.role!=="string"||p.vertices.some(row=>row.length!==3||row.some(v=>!Number.isFinite(v))));
 if(invalid.length)throw Error("S43 bridge refuses "+invalid.length+" malformed numeric Forge meshes; first "+invalid[0].id);
}
const jadeBank=process.env.WS_U01_JADE_BANK_NEXT??"",jadeWithhold=process.env.WS_U01_JADE_BANK_WITHHOLD??"";
if(!["","1"].includes(jadeBank)||!["","1"].includes(jadeWithhold)||jadeWithhold&&!jadeBank||
  jadeBank&&(!joint||!dual||manualGLift||labS43||process.env.WS_U01_G!=="1"||
    createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-jade-bank-south.candidate.json")).digest("hex")!=="973125e0921918c828f572253148304c1bcbcc791b6598ca8748b0334278057b"||
    createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-jade-bank-south-outer.candidate.json")).digest("hex")!=="8ddd77b2f59972033a7395616715042383df590a420a33aa88e92ee919df613b"||
    createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-jade-pine-bypass.candidate.json")).digest("hex")!=="d9a93d69e02f5e4486f609c398f7a63462aa12e8495cd06d00dd0f514d1d8de3"))
 throw Error("Jade bank must be an isolated verified geometry pair without other mechanical owner");
const mirrorTrunk=process.env.WS_M02_MIRROR_TRUNK_POCKET??"";
if(!["","1"].includes(mirrorTrunk)||mirrorTrunk&&(!joint||!dual||manualGLift||labS43||jadeBank||
   process.env.WS_U01_G!=="1"||createHash("sha256")
   .update(readFileSync("studio/examples/m02/mirror-east-world-trunk-01.candidate.json"))
   .digest("hex")!=="24b14a635de4a07354af785095fff6468fb890f39eb06bfd3e9fda2b6daf83e2"))
 throw Error("Mirror trunk is a private engineering pocket of standalone G only");
const mirrorShore=process.env.WS_M02_MIRROR_TRUNK_SHORE??"";
if(!["","1"].includes(mirrorShore)||mirrorShore&&(!mirrorTrunk||
   createHash("sha256").update(readFileSync("studio/examples/m02/mirror-east-world-trunk-02-shore-span.candidate.json"))
     .digest("hex")!=="9d34598543014968671038e8c47da28d36195b9d8a816e5a0fa6862e5035dfa8"))
 throw Error("Mirror shore requires exact closed physical geometry");
const dualEnd=process.env.WS_M02_DUAL_END_POCKETS??"";
if(!["","1"].includes(dualEnd)||dualEnd&&(!mirrorTrunk||!mirrorShore||process.env.WS_M02_SILVER_WEST_POCKET!=="1"))
 throw Error("Private dual-end mode requires both exact mounted end pockets");
const ridgeWest=process.env.WS_M02_RIDGE_WEST??"";
if(!["","1"].includes(ridgeWest)||ridgeWest&&(!dualEnd||!regional||manualGLift||labS43||process.env.WS_U01_G!=="1"||
   createHash("sha256").update(readFileSync("studio/examples/m02/ridge-west.candidate.json"))
   .digest("hex")!=="7a7890c0215b305e7341af301377f332f3f8955702f3e585cfb0a2bef82b92d1"))
  throw Error("Ridge continuation needs exact registered dual-end candidate and sealed extension");
const ridgeLink=process.env.WS_M02_RIDGE_LINK??"";
if(!["","1"].includes(ridgeLink)||ridgeLink&&(!ridgeWest||
   createHash("sha256").update(readFileSync("studio/examples/m02/ridge-link.candidate.json")).digest("hex")!=="d56f747bc5aaaae62b720e12dc212d2d62d108e5c8c6fba9d820e338d67a0584"||
   createHash("sha256").update(readFileSync("src/world/plots.json")).digest("hex")!=="668bf91d20cbac07bb8be8f83ac0a1e66d007adf24ed2c02a142b152d8b793fe"))
  throw Error("South saddle requires approved vegetation and the sealed private Ridge West build");
const silverWest=process.env.WS_M02_SILVER_WEST_POCKET??"";
if(!["","1"].includes(silverWest)||silverWest&&(!joint||!dual||manualGLift||labS43||jadeBank||mirrorTrunk&&!dualEnd||
   process.env.WS_U01_G!=="1"||createHash("sha256")
   .update(readFileSync("studio/examples/m02/silver-foothill-west-trunk-01.candidate.json"))
   .digest("hex")!=="50164718c9b13acd39614ad399772931c0b3cfb1aeedf643fff02146172bc952"))
 throw Error("Silver West is an independent exact private candidate, never mixed with eastern trials");
const westInspect=process.env.WS_U01_WEST_REV2_INSPECT??"";
if(!["","1"].includes(westInspect)||westInspect&&(jadeBank!=="1"||jadeWithhold||!joint||!dual||manualGLift||labS43))
 throw Error("West Rev2 inspection requires the original real Jade pine construction stop in a private G build");
const pineTransplant=process.env.WS_U01_WEST_PINE_TRANSPLANT??"";
if(!["","1"].includes(pineTransplant)||pineTransplant&&(!westInspect||
 createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-pine-490-transplant.candidate.json")).digest("hex")!=="0425681f2604d0ab80f721f551bf8891db3e5be9ffb96c09406677d2088fdda2"||
 createHash("sha256").update(readFileSync("src/world/plots.json")).digest("hex")!=="668bf91d20cbac07bb8be8f83ac0a1e66d007adf24ed2c02a142b152d8b793fe"))
 throw Error("Tree relocation requires exact Forge proposal and original legacy vegetation source");
const westChain=process.env.WS_U01_WEST_CHAIN??"";
if(!["","baseline","cut"].includes(westChain)||westChain&&(!westInspect||
    (westChain==="cut"?pineTransplant!=="1":!!pineTransplant)||
    createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-west-chain-rev2-batch.hold.json")).digest("hex")!=="4f22e0e18c834ae6310428eab8f1c9173142f74315f8f9f29938c0ff02dc4e8d"))
 throw Error("West chain must be an explicitly closed baseline or pinned isolated overlay");
const westRunoff=process.env.WS_U01_WEST_RUNOFF??"";
if(!["","1","2"].includes(westRunoff)||westRunoff&&(westChain!=="cut"||
 createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-west-runoff.candidate.json")).digest("hex")!=="5be6f4de3936bf80bcde938f60964fd7723f57e8c402b53473caaea4227d530d"))
 throw Error("Exact west runoff hardware requires a closed isolated west construction scene");
if(westRunoff==="2"&&createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-west-runoff-saddle-rev2.candidate.json")).digest("hex")!=="2d9ddb653ec765f8356e3945375b413594d698a19b58bf9c1b823ec350c13b90")
 throw Error("Wrong exact revised west drainage saddles");
const layout=process.env.WS_M02_TEMPLATE??"", obstruction=process.env.WS_M02_TEMPLATE_OBSTRUCTION??"";
const through=process.env.WS_M02_THROUGH??"";
if(!["","1"].includes(through)||through&&(layout||obstruction))throw Error("Invalid M02 through preview selector");
if(!["","hillside","shore-span"].includes(layout) || !["","1"].includes(obstruction) || obstruction&&!layout)
  throw Error("Invalid M02 isolated template build selector");
const returning=process.env.WS_M02_RETURN_SAMPLE??"";
const northBore=process.env.WS_M02_NORTH_BORE??"";
const wallRelief=process.env.WS_M02_NORTH_WALL_RELIEF??"";
const bayRelief=process.env.WS_M02_NORTH_BAY_RELIEF??"";
const batchFile=process.env.WS_M02_NORTH_BATCH_DATA??"",spliceFile=process.env.WS_M02_NORTH_SPLICE_DATA??"",
 oldRidgeFile=process.env.WS_M02_NORTH_OLD_RIDGE??"";
const batchSHA="d2ccd83c79ebecd6df6f59ccd29c0961bd2102e0391c7f603a66bf2f463ea495",
 spliceSHA="5e70841957b272c2a191ffabfc5bca8f6ae98b054458065c30365a70b8138a93",
 oldRidgeSHA="6bddb54e1feefca8ebd6c7bc1d77f8cdcf2c82f8d8491fee76c01a95077cdc45";
const pinnedNorth=(path:string,digest:string)=>{if(!path)return "";
 const bytes=readFileSync(path);
 if(createHash("sha256").update(bytes).digest("hex")!==digest)throw Error("Unpinned North assembly geometry "+digest);
 return bytes.toString("utf8");
};
if(batchFile&&![northBore,wallRelief,bayRelief].every(x=>x==="1")||
  (spliceFile||oldRidgeFile)&&!(batchFile&&spliceFile&&oldRidgeFile))
 throw Error("North trial requires the tested prototype and complete pinned dry assembly");
const batchData=pinnedNorth(batchFile,batchSHA),spliceData=pinnedNorth(spliceFile,spliceSHA),oldRidgeData=pinnedNorth(oldRidgeFile,oldRidgeSHA);
const weldFile=process.env.WS_M02_NORTH_WELD_DATA??"",weldSHA="97497b3e65de73a3797a95454e6a8037ae0c842bdd87454da9b9ae785a50e0dd";
if(weldFile&&!spliceData)throw Error("North shared rail reference applies to the full exact occupied engineering chain only");
const weldData=pinnedNorth(weldFile,weldSHA);
const pineFile=process.env.WS_M02_NORTH_PINE_DATA??"",pineSHA="de59faea7ca3807e446881b45f65275c492ad406cc42148949ea82394454fae2";
if(pineFile&&!weldData)throw Error("Pine trial requires the exact welded 71m engineering baseline");
const pineData=pinnedNorth(pineFile,pineSHA);
if(!["","1"].includes(bayRelief)||bayRelief&&(wallRelief!=="1"||
 createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-north-cw-main-platform-clearance.candidate.json")).digest("hex")!=="ac7b0af6be48a6a16913deea1ebf85c5421b3226b877eef6e10235ed06259974"))
  throw Error("North bay clearance requires its exact inspection footprint with the four surveyed right plates");
if(!["","1"].includes(wallRelief)||wallRelief&&(northBore!=="1"||
 createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-north-cw-main-wall-relief.candidate.json")).digest("hex")!=="0e8bac45b75eca3d2decdfae2b43e5f86ceaf7e69ab4888fa8b8a81f5b2147ae"))
  throw Error("North wall relief requires its exact four-panel candidate in isolated North mode");
if(!["","1"].includes(northBore)||northBore&&(layout||through||dual||joint||returning||
   createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-north-cw-main-underpass.candidate.json")).digest("hex")!=="67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795"||
   createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-north-cw-main-inspection.candidate.json")).digest("hex")!=="b047b513f3d077bcfe599e070b984d323dd9af43545631cd6f8f467b4e2e4fe7"))
  throw Error("North bore requires isolated mode and exact base/inspection artifacts");
const rawReturning=process.env.WS_M02_RETURN_RAW??"";
const westReturning=process.env.WS_M02_RETURN_WEST??"";
if(!["","1"].includes(westReturning)||westReturning&&(!returning||rawReturning||
  createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-batch-west.json")).digest("hex")!=="3eae08026808b9051e1f5ad8a617ed39e56a3f3ac4c806d2cc7f747117fd05dd"))
  throw Error("west sample requires pinned real braced rail geometry in the cut candidate");
const valleyReturning=process.env.WS_M02_RETURN_VALLEY??"";
if(!["","1"].includes(valleyReturning)||valleyReturning&&(!westReturning||
  createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-west-valley.candidate.json")).digest("hex")!=="5facea3abb9ea64946a540da6fd9d4b7fe66306dc7f3f2965092069c7c8c50d7"))
  throw Error("valley bridge requires the surveyed sealed second west construction batch");
let returnDock="";
if(!["","1"].includes(returning)||!["","1"].includes(rawReturning)||rawReturning&&!returning)
  throw Error("Invalid explicit sample build selector");
if(returning){
 const d=process.env.WS_M02_RETURN_DOCK;
 const digest=process.env.WS_M02_RETURN_DOCK_SHA256;
 if(dual||joint||layout||through||!d||!digest||
   createHash("sha256").update(readFileSync("studio/examples/m02/jade-s43-return-bridge-portal.candidate.json")).digest("hex")!=="4b0e43ec6f89c0cf0a7637ae661b09fb0becfd253231770b3aca33bf2a5341da")
  throw Error("Return sample is isolated and requires exact construction plus dry dock input");
 const b=readFileSync(d);
 if(createHash("sha256").update(b).digest("hex")!==digest)
  throw Error("Return sample dock changed after survey");
 returnDock=b.toString("utf8");
}
const privateFlora=process.env.WS_U01_FLORA_INSTANCES;
const floraPin=process.env.WS_U01_FLORA_SHA256;
const sealedNativeFlora=privateFlora?realpathSync(privateFlora):null;
const v2copy=process.env.WS_U01_V2_COPY??"";
if(!["","1"].includes(v2copy)||v2copy&&(!joint||!regional||!sealedNativeFlora||
  process.env.WS_U01_SIGHT!=="1"||process.env.WS_U01_NORTH!=="1"||
  floraPin!=="6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c"))
  throw Error("U01 v2 copy trial requires exact F configuration");
if(sealedNativeFlora){
  const flora=readFileSync(sealedNativeFlora);
  if(!dual||pin!=="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4"||
    createHash("sha256").update(flora).digest("hex")!==floraPin)
    throw Error("reviewed dry flora only on exact private dual world");
}
const unified=process.env.WS_M02_UNIFIED??"",shaft=process.env.WS_M02_SHAFT_PIN??"";
if(unified&&(unified!=="1"||!shaft||!manualGLift||!labS43||returnPilot!=="lap"||
   !returnCold||returnAuto||mirrorTrunk||mirrorShore||dualEnd||silverWest||ridgeWest||ridgeLink||process.env.VITE_WS_M02_JADE_MIRROR||
   createHash("sha256").update(readFileSync("studio/examples/m02/jade-mirror-intertie.candidate.json")).digest("hex")!=="544056fb0767adc753d92d34fe915a85215e173e0de1b62a01eb1ec010d94322"))
  throw Error("M02 unified requires two sealed disjoint donors with standalone entries off");
if(shaft&&(shaft!==shaftCivilSHA||!joint||(!unified&&(!dualEnd||!ridgeWest||!ridgeLink||manualGLift||labS43||returnCold))||!regional||!v2copy||jadeBank||westChain||process.env.WS_U01_G!=="1"||
   createHash("sha256").update(readFileSync(path.join(realpathSync(verifiedPublic),shaftPath))).digest("hex")!==shaftCivilSHA))
  throw Error("M02 requires the complete G snapshot and the measured private shaft input, with no competing civil owner");
const androidRailPreview=process.env.WS_ANDROID_RAIL_PREVIEW??"";
if(!["","yard","shaft"].includes(androidRailPreview)||
  androidRailPreview&&(!unified||!shaft||process.env.WS_RECOVERY_SEALED_FORGE!=="1"||
   (process.env.WS_M02_UNIFIED_YARD_OPTIN==="1")!==(androidRailPreview==="yard")||
   !!process.env.WS_M03_RIVER_LOOKOUT_RECEIPT))throw Error("Android rail preview requires its exact isolated entry");
const androidRailMini=process.env.WS_ANDROID_RAIL_PREVIEW_MINI??"";
if(!["","1"].includes(androidRailMini)||androidRailMini&&!androidRailPreview)
  throw Error("Mini cap-only assembly requires the explicit isolated Android Preview");
const sealedForgeRecovery=process.env.WS_RECOVERY_SEALED_FORGE??"";
if(!["","1"].includes(sealedForgeRecovery)||sealedForgeRecovery&&(!unified||!shaft))throw Error("Sealed Forge commissioning requires the verified unified host");
const unifiedYard=process.env.WS_M02_UNIFIED_YARD_OPTIN??"";
if(!["","1"].includes(unifiedYard)||unifiedYard&&(!unified||!shaft||sealedForgeRecovery!=="1"))throw Error("Unified yard needs pinned sealed shared candidate");
const unifiedYardDock=process.env.WS_M02_UNIFIED_YARD_DOCK_OPTIN??"";
if(!["","1"].includes(unifiedYardDock)||unifiedYardDock&&unifiedYard!=="1")throw Error("Docked minecart walk requires the private unified yard");
const unifiedYardBench=process.env.WS_M02_UNIFIED_YARD_BENCH_OPTIN??"";
if(!["","1"].includes(unifiedYardBench)||unifiedYardBench&&unifiedYardDock!=="1")throw Error("Mine bench survey requires the measured dock");
const unifiedYardSeat=process.env.WS_M02_UNIFIED_YARD_SEAT_OPTIN??"";
if(!["","1"].includes(unifiedYardSeat)||unifiedYardSeat&&unifiedYardBench!=="1")throw Error("Mine seat requires the verified stationary bench");
const closedYardShaftReceiver=process.env.WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN??"";
if(!["","1"].includes(closedYardShaftReceiver)||closedYardShaftReceiver&&unifiedYard!=="1")throw Error("Closed shaft receiver trial requires the private unified yard");
const yardSafeReload=process.env.WS_M02_YARD_SAFE_RELOAD_OPTIN??"";
if(!["","1"].includes(yardSafeReload)||yardSafeReload&&(!unifiedYardSeat||!closedYardShaftReceiver))throw Error("Yard reload recovery requires the isolated seated, closed receiver trial");
// Consume only the accepted local receipt, not any unverified map coordinates.
const lookoutFile=process.env.WS_M03_RIVER_LOOKOUT_RECEIPT??"";
let lookout="";
if(lookoutFile){
 const bytes=readFileSync(lookoutFile);
 if(!unified||!shaft||sealedForgeRecovery!=="1"||process.env.WS_M02_UNIFIED_YARD_OPTIN||
    createHash("sha256").update(bytes).digest("hex")!=="e5b269882411adf863b5e5dbb9bc2b52a56b7f78ba3d3c98eb7133443a5e5934")
   throw Error("M03 lookout needs the exact accepted dry-floor site and the isolated sealed Forge host");
 const {xyz,angle,parts}=JSON.parse(bytes.toString("utf8"));
 lookout=JSON.stringify({xyz,angle,parts:parts.map(({size,realWorldCenter}:{size:number[];realWorldCenter:number[]})=>({size,realWorldCenter}))});
}
const trace=process.env.WS_M03_RIVER_LOOKOUT_TRACE??"";
if(trace&&(trace!=="1"||!lookout))throw Error("M03 walk diagnostics require the verified private lookout");
if(sealedForgeRecovery){
 for(const [name,stamp] of [["west-trunk","e6b205d140a00e1be0ffeb0a1b33586d1aeacea6386731e51eb11afc6cf2bbd4"],
   ["northwest-arc","0cfb5014c8e44af7772a49d1f2a21b6c12b49c39a65bf042893fccc8f9294dda"]]){
   const raw=readFileSync(path.resolve("studio/examples/m02/bluedepth-"+name+".candidate.json"));
   if(createHash("sha256").update(raw).digest("hex")!==stamp)throw Error("Sealed Forge recipe lost its verified geometry pin");
 }
}
export default defineConfig({
  ...main,publicDir:realpathSync(verifiedPublic),
  define:{...main.define,__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",'import.meta.env.VITE_WS_M02_WORLD':'"1"',
    'import.meta.env.VITE_WS_M02_RETURN_SAMPLE':JSON.stringify(returning),
    'import.meta.env.VITE_WS_M02_NORTH_BORE':JSON.stringify(northBore),
    'import.meta.env.VITE_WS_M02_NORTH_WALL_RELIEF':JSON.stringify(wallRelief),
    'import.meta.env.VITE_WS_M02_NORTH_BAY_RELIEF':JSON.stringify(bayRelief),
    'import.meta.env.VITE_WS_M02_NORTH_BATCH_DATA':JSON.stringify(batchData),
    'import.meta.env.VITE_WS_M02_NORTH_BATCH_SHA':JSON.stringify(batchData?batchSHA:''),
    'import.meta.env.VITE_WS_M02_NORTH_SPLICE_DATA':JSON.stringify(spliceData),
    'import.meta.env.VITE_WS_M02_NORTH_SPLICE_SHA':JSON.stringify(spliceData?spliceSHA:''),
    'import.meta.env.VITE_WS_M02_NORTH_OLD_RIDGE':JSON.stringify(oldRidgeData),
    'import.meta.env.VITE_WS_M02_NORTH_WELD_DATA':JSON.stringify(weldData),
    'import.meta.env.VITE_WS_M02_NORTH_PINE_DATA':JSON.stringify(pineData),
    'import.meta.env.VITE_WS_M02_NORTH_PINE_SHA':JSON.stringify(pineData?pineSHA:''),
    'import.meta.env.VITE_WS_M02_NORTH_WELD_SHA' :JSON.stringify(weldData?weldSHA:''),
    'import.meta.env.VITE_WS_M02_RETURN_RAW':JSON.stringify(rawReturning),
    'import.meta.env.VITE_WS_M02_RETURN_WEST':JSON.stringify(westReturning),
    'import.meta.env.VITE_WS_M02_RETURN_VALLEY':JSON.stringify(valleyReturning),
    'import.meta.env.VITE_WS_M02_RETURN_DOCK':JSON.stringify(returnDock),
    'import.meta.env.VITE_WS_U01_G_S43':JSON.stringify(labS43),
    'import.meta.env.VITE_WS_U01_S43_FRONT':JSON.stringify(s43front),
    'import.meta.env.VITE_WS_U01_S43_NEXT':JSON.stringify(s43next),
    'import.meta.env.VITE_WS_U01_WEST_PINE_TRANSPLANT':JSON.stringify(pineTransplant),
    'import.meta.env.VITE_WS_U01_WEST_RUNOFF':JSON.stringify(westRunoff),
    'import.meta.env.VITE_WS_U01_WEST_CHAIN':JSON.stringify(westChain),
    'import.meta.env.VITE_WS_U01_WEST_REV2_INSPECT':JSON.stringify(westInspect),
    'import.meta.env.VITE_WS_M02_MIRROR_TRUNK_SHORE':JSON.stringify(mirrorShore),
    'import.meta.env.VITE_WS_M02_DUAL_END_POCKETS':JSON.stringify(dualEnd),
    'import.meta.env.VITE_WS_M02_RIDGE_LINK':JSON.stringify(ridgeLink),
    'import.meta.env.VITE_WS_M03_RIVER_LOOKOUT_TRACE':JSON.stringify(trace),
    'import.meta.env.VITE_WS_M03_RIVER_LOOKOUT':JSON.stringify(lookout),
    'import.meta.env.VITE_WS_ANDROID_RAIL_PREVIEW':JSON.stringify(androidRailPreview),
    'import.meta.env.VITE_WS_RECOVERY_SEALED_FORGE':JSON.stringify(sealedForgeRecovery),
    'import.meta.env.VITE_WS_M02_UNIFIED_YARD':JSON.stringify(unifiedYard),
    'import.meta.env.VITE_WS_M02_UNIFIED_YARD_DOCK':JSON.stringify(unifiedYardDock),
    'import.meta.env.VITE_WS_M02_UNIFIED_YARD_BENCH':JSON.stringify(unifiedYardBench),
    'import.meta.env.VITE_WS_M02_YARD_SAFE_RELOAD':JSON.stringify(yardSafeReload),
    'import.meta.env.VITE_WS_M02_UNIFIED_YARD_SEAT':JSON.stringify(unifiedYardSeat),
    'import.meta.env.VITE_WS_M02_YARD_SHAFT_CLOSED_RECEIVER':JSON.stringify(closedYardShaftReceiver),
    'import.meta.env.VITE_WS_M02_UNIFIED':JSON.stringify(unified),
    'import.meta.env.VITE_WS_M02_UNIFIED_RIDER_SPEED':JSON.stringify(unified==="1"&&process.env.WS_M02_UNIFIED_RIDER_SPEED==="1"?"1":""),
    'import.meta.env.VITE_WS_M02_SHAFT_PIN':JSON.stringify(shaft),
    'import.meta.env.VITE_WS_M02_RIDGE_WEST':JSON.stringify(ridgeWest),
    'import.meta.env.VITE_WS_M02_SILVER_WEST_POCKET':JSON.stringify(silverWest),
    'import.meta.env.VITE_WS_M02_MIRROR_TRUNK_POCKET':JSON.stringify(mirrorTrunk),
    'import.meta.env.VITE_WS_U01_JADE_BANK_NEXT':JSON.stringify(jadeBank),
    'import.meta.env.VITE_WS_U01_JADE_BANK_WITHHOLD':JSON.stringify(jadeWithhold),
    'import.meta.env.VITE_WS_U01_S43_NEXT_WITHHOLD':JSON.stringify(s43withhold),
    'import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT':JSON.stringify(returnPilot),
    'import.meta.env.VITE_WS_U01_RETURN_AUTOMATIC':JSON.stringify(returnAuto?"1":""),
    'import.meta.env.VITE_WS_U01_RETURN_COLD' :JSON.stringify(returnCold),
    'import.meta.env.VITE_WS_U01_G_MANUAL_LIFT' :JSON.stringify(manualGLift),
    'import.meta.env.VITE_WS_U01_G':JSON.stringify(process.env.WS_U01_G??""),
    'import.meta.env.VITE_WS_M02_JADE_RETURN':JSON.stringify(process.env.WS_U01_G??""),
    'import.meta.env.VITE_WS_U01_JOINT':JSON.stringify(joint),
    'import.meta.env.VITE_WS_U01_V2_COPY':JSON.stringify(v2copy),
    'import.meta.env.VITE_WS_U01_REGIONAL':JSON.stringify(regional),
    'import.meta.env.VITE_WS_U01_SIGHT':JSON.stringify(process.env.WS_U01_SIGHT??""),
    'import.meta.env.VITE_WS_U01_NORTH':JSON.stringify(process.env.WS_U01_NORTH??""),
    'import.meta.env.VITE_WS_M02_UPLAND':JSON.stringify(regional),
    'import.meta.env.VITE_WS_M02_TEMPLATE':JSON.stringify(layout),'import.meta.env.VITE_WS_M02_DUAL':JSON.stringify(dual?'1':''),
    'import.meta.env.VITE_WS_M02_THROUGH':JSON.stringify(through),
    'import.meta.env.VITE_WS_M02_TEMPLATE_OBSTRUCTION':JSON.stringify(obstruction)},
  plugins:[{
    name:"witness-pinned-m02-field",
    enforce:"pre",
    transform(code,id){
      if(!androidRailMini)return null;
      if(id.endsWith(path.sep+"cartography"+path.sep+"m02-world-ride.ts")){
        const datum="point.y=start.y-floor.timeOfImpact+(shaft?standingSpawnClearanceM:.015);";
        if(code.split(datum).length!==2)throw Error("Mini Preview safe dismount datum changed");
        return 'import {previewContains as miniPreviewContains} from "./m02-android-preview-scope";\n'+
          code.replace(datum,datum+" if(!miniPreviewContains(point))return null;");
      }
      if(!id.endsWith(path.sep+"cartography"+path.sep+"m02-jade-mirror-entry.ts"))return null;
      const gate="const candidate=()=>{const q=services.filter(s=>s.canBoard());";
      const ui="(chosen??service).updateUI(true,!chosen);";
      if(code.split(gate).length!==2||code.split(ui).length!==2)throw Error("Mini Preview owner selection changed");
      const eligible=androidRailPreview==="shaft"?"s.map().atlas.id===\"m02.ridge-tide\"":"false";
      return code.replace(gate,"const candidate=()=>{const q=services.filter(s=>("+eligible+")&&s.canBoard());")
        .replace(ui,"if(chosen)chosen.updateUI(true,false);");
    },
    resolveId(name,importer){
      if(androidRailMini&&name==="./m02-forge-co-install-recovery.local"&&
         importer?.endsWith(path.sep+"cartography"+path.sep+"m02-dual-entry.ts"))
        return path.resolve("src/cartography/m02-android-preview-sealed-caps.local.ts");
      if(!importer?.endsWith(path.sep+"cartography"+path.sep+"active.ts"))return null;
      if(name==="./surface-flora-compiled.json")return sealedNativeFlora;
      return name==="./districts.json"?f:null;
    }
  },...(main.plugins??[])]
});
