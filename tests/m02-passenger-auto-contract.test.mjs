import assert from "node:assert/strict";
import test from "node:test";
import {berthMetres as m,passengerAutomation as auto,passengerBerthCheckpoint as save,validatePassengerBerthCheckpoint as load} from "../src/cartography/m02-passenger-auto-contract.ts";
const at=(berth="west",extra={})=>({tick:10,s:m(berth),v:0,seated:true,dry:true,ui:true,blocker:null,reason:"BERTH",berth,...extra});
test("start permits a stopped, seated berth-to-berth request only",()=>{
 const a=auto();
 for(const x of [{v:1},{dry:false},{seated:false},{ui:false},{reason:"QUERY_FAULT"},{berth:null},{s:8.013},{blocker:"blocked"}]) assert(!a.start("east",at("west",x)));
 assert(!a.start("west",at()));assert(a.start("east",at()));assert(!a.start("east",at()));
 assert.equal(a.command(at()),1);assert.equal(a.command(at("east",{tick:100})),0);assert.equal(a.view().status,"arrived");
 assert(a.start("west",at("east",{tick:111})));assert.equal(a.command(at("east",{tick:111})),-1);
 assert.equal(a.command(at("west",{tick:200})),0);assert.equal(a.view().status,"arrived");
});
test("obstacle, stale query, wet/hidden UI, unsupported motion and takeover never grant repeated power",()=>{
 for(const sample of [{blocker:"solid-rapier-block"},{dry:false},{seated:false},{ui:false},{reason:"QUERY_FAULT"},{s:NaN},{v:-.5},{tick:10},{tick:NaN}]){
  const a=auto();assert(a.start("east",at()));assert.equal(a.command(at()),1);
  assert.equal(a.command(at("west",{tick:11,...sample})),0);assert.equal(a.view().status,"held");
  assert.equal(a.command(at("west",{tick:12})),0);
 }
 const a=auto();assert(a.start("east",at()));a.cancel();assert.equal(a.command(at()),0);assert.equal(a.view().reason,"manual-takeover");
});
test("lack of physical progress is bounded",()=>{
 const a=auto();assert(a.start("east",at()));
 for(let k=10;k<190;k++)assert.equal(a.command(at("west",{tick:k})),1);
 assert.equal(a.command(at("west",{tick:190})),0);
 assert.equal(a.view().reason,"no-progress");
});
test("checkpoints persist verified stopped unmounted berth identity only",()=>{
 const d=save(at("east",{seated:false}),true);assert.equal(load(d),"east");
 assert.equal(load({...d,position:[1,2,3]}),null);assert.equal(load({...d,berth:"unknown"}),null);assert.equal(load({...d,catalog:"old"}),null);
 for(const x of [{v:1},{dry:false},{s:m("east")-.014},{seated:true},{reason:"QUERY_FAULT"},{blocker:"solid"},{berth:null}])assert.equal(save(at("east",{seated:false,...x}),true),null);
 assert.equal(save(at("east",{seated:false}),false),null);
});
