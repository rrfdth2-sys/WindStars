// Private Web-only candidate. This never signs or decides a release surface.
import {createHash} from "node:crypto";
import {readFileSync,realpathSync} from "node:fs";
import path from "node:path";
import {defineConfig} from "vite";
import main from "./vite.config";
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
if(dual&&process.env.WS_M02_THROUGH!=="1")throw Error("Dual candidate requires sealed through source");
const liftRide=process.env.WS_M02_LIFT_RIDE==="1";
const lift=process.env.WS_M02_LIFT_FIELD==="1";
if(lift&&(!dual||createHash("sha256").update(readFileSync("studio/examples/m02/meadow-jade-lift.geometry.json")).digest("hex")!==
 "855bdc1f1ab92851ec12696c6cce466111e628f85b4bc2c8eb363c727dc0881d"))throw Error("M02 needs exact isolated loaded lift geometry");
const layout=process.env.WS_M02_TEMPLATE??"", obstruction=process.env.WS_M02_TEMPLATE_OBSTRUCTION??"";
const through=process.env.WS_M02_THROUGH??"";
if(!["","1"].includes(through)||through&&(layout||obstruction))throw Error("Invalid M02 through preview selector");
if(!["","hillside","shore-span"].includes(layout) || !["","1"].includes(obstruction) || obstruction&&!layout)
  throw Error("Invalid M02 isolated template build selector");
export default defineConfig({
  ...main,publicDir:realpathSync(verifiedPublic),
  define:{...main.define,__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",'import.meta.env.VITE_WS_M02_WORLD':'"1"',
    'import.meta.env.VITE_WS_M02_TEMPLATE':JSON.stringify(layout),'import.meta.env.VITE_WS_M02_DUAL':JSON.stringify(dual?'1':''),'import.meta.env.VITE_WS_M02_LIFT_FIELD':JSON.stringify(lift?'1':''),'import.meta.env.VITE_WS_M02_LIFT_RIDE':JSON.stringify(lift&&liftRide?'1':''),
    'import.meta.env.VITE_WS_M02_LIFT_APPROACH_AUDIT':JSON.stringify(lift&&liftRide&&process.env.WS_M02_LIFT_APPROACH_AUDIT==='1'?'1':''),
    'import.meta.env.VITE_WS_M02_THROUGH':JSON.stringify(through),
    'import.meta.env.VITE_WS_M02_TEMPLATE_OBSTRUCTION':JSON.stringify(obstruction)},
  plugins:[{
    name:"witness-pinned-m02-field",
    enforce:"pre",
    resolveId(name,importer){
      if(name!=="./districts.json"||!importer?.endsWith(path.sep+"cartography"+path.sep+"active.ts"))return null;
      return f;
    }
  },...(main.plugins??[])]
});
