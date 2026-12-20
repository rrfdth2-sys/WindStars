// Local, opt-in-only frame sampler. No networking, storage, clipboard,
// coordinates, device identifiers, timers touching simulation, or frame JSON.
const WARMUP_MS=2000,CAPTURE_MS=8000,MAX_FRAMES=720;
const clock=()=>performance.now();
const percentile=(values:Float64Array,n:number,q:number)=>{
 const sorted=values.slice(0,n);sorted.sort();
 return sorted[Math.max(0,Math.ceil(n*q)-1)];
};
export function tidePerformanceHUD(canvas:HTMLCanvasElement){
 const host=document.createElement("aside"), over=document.createElement("pre"), button=document.createElement("button");
 host.id="tide-perf-diagnostic";
 host.setAttribute("aria-label","潮汐性能诊断，本机显示");
 host.style.cssText="position:fixed;top:52px;left:50%;transform:translateX(-50%);max-width:min(96vw,420px);z-index:80;text-align:center;pointer-events:none";
 over.id="tide-perf-report";
 over.style.cssText="margin:0;padding:7px 10px;border-radius:7px;background:#051424eb;color:#f4f8ff;text-align:left;font:12px/1.4 monospace;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:none";
 over.setAttribute("aria-live","polite");over.hidden=true;
 button.id="tide-perf-start";button.type="button";button.textContent="测 10 秒";
 button.style.cssText="min-height:44px;padding:0 13px;pointer-events:auto;background:#142a42;color:white;border:1px solid #8eb8d8;border-radius:8px;font:600 14px sans-serif";
 host.append(button,over);document.body.append(host);
 const frame=new Float64Array(MAX_FRAMES),
   sim=new Float64Array(MAX_FRAMES), rapier=new Float64Array(MAX_FRAMES), draw=new Float64Array(MAX_FRAMES);
 let state:"idle"|"warmup"|"capture"="idle", n=0, warmUntil=0, startAt=0, endAt=0, last=0, delta=0, stepMs=0, physicsCalls=0, minimumSteps=Infinity, maximumSteps=0, sumSteps=0;
 const ready=()=>canvas.dataset.m02RidePhase==="ride"&&Number(canvas.dataset.m02Speed)===0;
 const show=(t:string)=>{over.hidden=false;over.textContent=t;};
 const reset=()=>{state="idle";button.disabled=false;button.textContent="再测 10 秒";};
 const stop=(t:string)=>{reset();show(t);};
 button.onclick=()=>{
   if(!ready()){show("请先登上潮汐矿车，停稳后再测。");return;}
   const at=clock();state="warmup";warmUntil=at+WARMUP_MS;n=0;last=0;
   minimumSteps=Infinity;maximumSteps=0;sumSteps=0;physicsCalls=0;
   button.disabled=true;button.textContent="正在取样";
   show(`预热 2 秒后记录 8 秒。
保持坐席停车，像平常一样拖动视角。`);
 };
 document.addEventListener("visibilitychange",()=>{
   if(document.hidden&&state!=="idle")stop("已中止：画面进入后台。请回来重测。");
 });
 const ms=(v:number)=>v.toFixed(1);
 function report(elapsed:number){
   if(n<2){stop("样本不足。请保持坐席停车再测。");return;}
   const row=(k:string,a:Float64Array)=>k+" "+ms(percentile(a,n,.5))+" / "+ms(percentile(a,n,.95))+" ms";
   stop([
     "潮汐停座诊断 · "+n+" 帧 / "+(elapsed/1000).toFixed(1)+" 秒",
     "每项为中位 / p95",
     row("屏幕帧间隔 rAF",frame),
     row("模拟总计",sim),
     row("Rapier 步进合计（含于模拟）",rapier),
     row("渲染调用返回（非 GPU）",draw),
     "固定步/帧 "+(sumSteps/n).toFixed(1)+"（"+minimumSteps+"–"+maximumSteps+"） · Rapier调用 "+physicsCalls,
     n<20?"样本较少，尾部仅供参考。":"本机结果，截图即可；不上传、不写档。"
   ].join("\n"));
 }
 return {
   begin(at:number){
     if(state==="idle")return false;
     if(document.hidden||!ready()){stop("已中止：离座、车辆移动或进入后台。");return false;}
     if(state==="warmup"){
       if(at<warmUntil)return false;
       state="capture";startAt=at;endAt=at+CAPTURE_MS;last=at;
       show("正在采样，请保持停车，继续拖动视角。");
       return false;
     }
     if(at>=endAt||n>=MAX_FRAMES){report(Math.min(at,endAt)-startAt);return false;}
     delta=at-last;last=at;stepMs=0;return delta>0;
   },
   rapier(ms:number){stepMs+=ms;physicsCalls++;},
   finish(simulateMs:number,renderMs:number,fixedSteps:number){
     frame[n]=delta;sim[n]=simulateMs;rapier[n]=stepMs;draw[n]=renderMs;n++;
     minimumSteps=Math.min(minimumSteps,fixedSteps);maximumSteps=Math.max(maximumSteps,fixedSteps);sumSteps+=fixedSteps;
   }
 };
}
