// Private Web-only candidate. This never signs or decides a release surface.
import {createHash} from "node:crypto";
import {readFileSync,realpathSync} from "node:fs";
import path from "node:path";
import {defineConfig} from "vite";
import main from "./vite.config";
import {railRecipe} from "./tools/u01-rail-mount.mjs";
import {u01FieldSceneryMode} from "./tools/u01-field-scenery-mode.mjs";
import prop from "./studio/forge/g15-court-prop.json";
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
const layout=process.env.WS_M02_TEMPLATE??"", obstruction=process.env.WS_M02_TEMPLATE_OBSTRUCTION??"";
const through=process.env.WS_M02_THROUGH??"";
if(!["","1"].includes(through)||through&&(layout||obstruction))throw Error("Invalid M02 through preview selector");
if(!["","hillside","shore-span"].includes(layout) || !["","1"].includes(obstruction) || obstruction&&!layout)
  throw Error("Invalid M02 isolated template build selector");
const privateFlora=process.env.WS_U01_FLORA_INSTANCES;
const floraPin=process.env.WS_U01_FLORA_SHA256;
const sealedNativeFlora=privateFlora?realpathSync(privateFlora):null;
const v2copy=process.env.WS_U01_V2_COPY??"";
const {composed,pixels,g15}=u01FieldSceneryMode(process.env);
const lake=process.env.WS_U01_G_LAKE_OPTICS??"";
if(!["","1"].includes(lake)||lake&&!composed)
  throw Error("Lake optics require the explicit composed private G field");
const fieldMargin=floraPin==="05ed1640f07ff2b53d984402b32820d9be3aca64f696ddf76f58f08931abfd53";
if(fieldMargin&&(process.env.WS_U01_G!=="1"||v2copy!=="1"))throw Error("Field margin requires the pinned private G copy");
if(!["","1"].includes(v2copy)||v2copy&&(!joint||!regional||!sealedNativeFlora||
  process.env.WS_U01_SIGHT!=="1"||process.env.WS_U01_NORTH!=="1"||
  (!fieldMargin&&floraPin!=="6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c")))
  throw Error("U01 v2 copy trial requires exact F or G field configuration");
if(pixels&&(!fieldMargin||
  process.env.WS_U01_G!=="1"||v2copy!=="1"||!sealedNativeFlora))
  throw Error("Dwelling pixels require the exact private G field trial");
if(g15&&(!fieldMargin||
  process.env.WS_U01_G!=="1"||v2copy!=="1"||!sealedNativeFlora))
  throw Error("One court prop requires the exact private G field");
if(g15){
  const b=readFileSync(path.join(verifiedPublic,"v01f","facades",prop.file));
  if(b.length!==prop.bytes||createHash("sha256").update(b).digest("hex")!==prop.sha256)
    throw Error("The pinned G15 candidate asset is missing or changed");
}
if(sealedNativeFlora){
  const flora=readFileSync(sealedNativeFlora);
  if(!dual||pin!=="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4"||
    createHash("sha256").update(flora).digest("hex")!==floraPin)
    throw Error("reviewed dry flora only on exact private dual world");
}
const ravineSave=process.env.WS_U01_RAVINE_SAVE??"";
if(!["","1"].includes(ravineSave)||ravineSave&&(!fieldMargin||!dual||!joint||!composed||!pixels||!g15||lake!=="1"||v2copy!=="1"))
  throw Error("Dry-bank save admission requires the exact isolated G composition");
export default defineConfig({
  ...main,publicDir:realpathSync(verifiedPublic),
  define:{...main.define,__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",'import.meta.env.VITE_WS_M02_WORLD':'"1"',
    'import.meta.env.VITE_WS_U01_RAVINE_SAVE':JSON.stringify(ravineSave),
    __WS_U01_DWELLING_PIXELS__:pixels?"true":"false",
    __WS_U01_G15_COURT__:g15?"true":"false",
    __WS_U01_G_LAKE_OPTICS__:lake==="1"?"true":"false",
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
    resolveId(name,importer){
      if(!importer?.endsWith(path.sep+"cartography"+path.sep+"active.ts"))return null;
      if(name==="./surface-flora-compiled.json")return sealedNativeFlora;
      return name==="./districts.json"?f:null;
    }
  },...(main.plugins??[])]
});
