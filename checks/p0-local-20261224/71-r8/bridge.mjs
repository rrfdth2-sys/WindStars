// Test adapter only. Execute the exact Vite worker bundle in a dedicated
// Node isolate. Drain the response port non-blockingly between six-step
// batches. No promise/sleep/time override is added to the simulation.
import assert from 'node:assert/strict';
import {Worker,MessageChannel,receiveMessageOnPort,isMainThread,workerData} from 'node:worker_threads';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const all=new Set();
if(!isMainThread){
  const {port,script}=workerData;
  globalThis.self={postMessage:(v,transfer)=>port.postMessage(v,transfer)};
  await import(script);
  port.on('message',data=>self.onmessage({data}));
}
export function install(web,asset){
  if(!asset)return;
  const script=pathToFileURL(join(web,asset)).href;
  globalThis.Worker=class{
    constructor(url,options){
      assert(url.pathname.includes('grid71.worker')&&options.name==='forge-grid-71');
      const {port1,port2}=new MessageChannel();
      this.port=port1;
      this.thread=new Worker(new URL(import.meta.url),{workerData:{script,port:port2},transferList:[port2]});
      all.add(this);
    }
    postMessage(data,transfer){
      this.port.postMessage(data,transfer);
      assert(transfer.every(x=>x.byteLength===0));
    }
    terminate(){this.port.close();this.thread.terminate();all.delete(this)}
  };
}
export function poll(){
  for(const w of all){
    const result=receiveMessageOnPort(w.port);
    if(result)w.onmessage?.({data:result.message});
  }
}
export function close(){for(const w of all)w.terminate()}
