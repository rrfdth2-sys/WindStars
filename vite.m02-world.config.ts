// Private Web-only candidate. This never signs or decides a release surface.
import {createHash} from "node:crypto";
import {readFileSync,realpathSync} from "node:fs";
import path from "node:path";
import {defineConfig} from "vite";
import main from "./vite.config";
import {railRecipe} from "./tools/u01-rail-mount.mjs";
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
const manualLift=process.env.WS_U01_MANUAL_LIFT??"";
if(!["","1"].includes(manualLift)||manualLift&&(!joint||!dual||process.env.WS_M02_THROUGH!=="1"||
  createHash("sha256").update(readFileSync("studio/examples/m02/meadow-jade-lift.geometry.json")).digest("hex")!=="855bdc1f1ab92851ec12696c6cce466111e628f85b4bc2c8eb363c727dc0881d"))
  throw Error("Manual elevator requires pinned private joint terrain, paired real approaches and closed ownership defaults");
const liftUpper=process.env.WS_U01_MANUAL_LIFT_UPPER??"";
if(!["","1"].includes(liftUpper)||liftUpper&&!manualLift)throw Error("Restore original upper service only inside explicit manual session");
const layout=process.env.WS_M02_TEMPLATE??"", obstruction=process.env.WS_M02_TEMPLATE_OBSTRUCTION??"";
const through=process.env.WS_M02_THROUGH??"";
if(!["","1"].includes(through)||through&&(layout||obstruction))throw Error("Invalid M02 through preview selector");
if(!["","hillside","shore-span"].includes(layout) || !["","1"].includes(obstruction) || obstruction&&!layout)
  throw Error("Invalid M02 isolated template build selector");
const privateFlora=process.env.WS_U01_FLORA_INSTANCES;
const floraPin=process.env.WS_U01_FLORA_SHA256;
const sealedNativeFlora=privateFlora?realpathSync(privateFlora):null;
if(sealedNativeFlora){
  const flora=readFileSync(sealedNativeFlora);
  if(!dual||pin!=="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4"||
    createHash("sha256").update(flora).digest("hex")!==floraPin)
    throw Error("reviewed dry flora only on exact private dual world");
}
export default defineConfig({
  ...main,publicDir:realpathSync(verifiedPublic),
  define:{...main.define,__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",'import.meta.env.VITE_WS_M02_WORLD':'"1"',
    'import.meta.env.VITE_WS_U01_MANUAL_LIFT':JSON.stringify(manualLift),
    'import.meta.env.VITE_WS_U01_MANUAL_LIFT_UPPER':JSON.stringify(liftUpper),
    'import.meta.env.VITE_WS_U01_JOINT':JSON.stringify(joint),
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
    resolveId(name,importer){
      if(!importer?.endsWith(path.sep+"cartography"+path.sep+"active.ts"))return null;
      if(name==="./surface-flora-compiled.json")return sealedNativeFlora;
      return name==="./districts.json"?f:null;
    }
  },...(main.plugins??[])]
});
