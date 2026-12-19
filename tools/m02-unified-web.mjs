// Build-only. No release, pack publishing, browser start or old world writes.
import {createHash} from "node:crypto";
import {existsSync,readFileSync as read} from "node:fs";
import {resolve,join} from "node:path";
import {spawnSync} from "node:child_process";
import assert from "node:assert/strict";
import {shaftCivilSHA,shaftFloraSHA} from "./m02-shaft-pin.mjs";
const args=process.argv.slice(2).map(x=>resolve(x));assert(args.length===5,"usage: node tools/m02-unified-web.mjs FIELD_ROOT CLOSED_RETURN_JSON SHAFT_SITE_JSON FLORA_JSON NEW_OUTPUT");
const [field,ring,shaft,flora,out]=args;
const hash=p=>createHash("sha256").update(read(p)).digest("hex");
for(const [p,sha] of [[join(field,"districts.json"),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4"],
 [ring,"33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868"],[shaft,shaftCivilSHA],[flora,shaftFloraSHA]])
 assert.equal(hash(p),sha,"Unverified unified donor "+p);
assert(!existsSync(out)&&!existsSync(out+".receipt.json"),"Keep existing receipts/builds intact");
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_)?WS_(?:U01|M02)_/.test(k)));
Object.assign(env,{
 WS_M02_UNIFIED:"1",WS_M02_DUAL:"1",WS_M02_THROUGH:"1",WS_U01_JOINT:"1",
 WS_U01_G:"1",WS_U01_REGIONAL:"1",WS_U01_NORTH:"1",WS_U01_SIGHT:"1",WS_U01_V2_COPY:"1",
 WS_U01_G_MANUAL_LIFT:"1",WS_U01_G_S43:"1",WS_U01_RETURN_MOUTH_PILOT:"lap",
 WS_U01_RETURN_COLD_DATA:ring,WS_M02_SHAFT_SITE:shaft,WS_M02_SHAFT_FLORA:flora
});
if(process.env.WS_M02_UNIFIED_YARD_OPTIN==="1")env.WS_M02_UNIFIED_YARD_OPTIN="1";
if(process.env.WS_M02_UNIFIED_YARD_DOCK_OPTIN==="1")env.WS_M02_UNIFIED_YARD_DOCK_OPTIN="1";
if(process.env.WS_M02_UNIFIED_YARD_BENCH_OPTIN==="1")env.WS_M02_UNIFIED_YARD_BENCH_OPTIN="1";
if(process.env.WS_M02_UNIFIED_YARD_SEAT_OPTIN==="1")env.WS_M02_UNIFIED_YARD_SEAT_OPTIN="1";
const receiver=process.env.WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN??"";
assert(["","1"].includes(receiver),"Invalid closed shaft receiver option");
if(receiver)env.WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN=receiver;
if(process.env.WS_M02_YARD_SAFE_RELOAD_OPTIN==="1")env.WS_M02_YARD_SAFE_RELOAD_OPTIN="1";
const run=spawnSync(process.execPath,["tools/m02-world-preview.mjs",field,out],{env,stdio:"inherit"});
assert.equal(run.status,0,"M02 unified private Web build failed");
