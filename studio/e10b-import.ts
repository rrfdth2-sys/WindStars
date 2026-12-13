// Studio only; neither the production game nor the APK imports this file.
interface Receipt {
  provided: number;
  healthyCommitted: number;
  unchangedReused: number;
  quarantined: number;
  active: number;
  runtimeNewApproved: number;
  stateSha256: string | null;
  wallMs: number;
  archiveSha256: string;
  commits: {id:string; kind:string; cause?:string; sourceDependencyChanges?:unknown[]; normalizedBytesChanged?:boolean}[];
  policy?:{profile:string; configSha256:string};
  verifiedUnchangedObjects?:number;
  quarantine: {key:string;reason:string}[];
  error?: string;
}

export function mountE10BImport(parent: HTMLElement) {
  const node=document.createElement("details");
  const title=document.createElement("summary");title.textContent="导入候选素材包 · E10-B";
  const description=document.createElement("p");
  description.textContent="仅本机工坊处理 ZIP；给候选做技术检查，不摆进地图、不改变游戏准入。先启动 E10-B 本机桥。";
  const input=document.createElement("input");
  input.type="file";input.accept=".zip,application/zip";input.setAttribute("aria-label","选择 E10-B 素材 ZIP");
  const button=document.createElement("button");
  button.textContent="校验并导入";button.disabled=true;button.type="button";
  const status=document.createElement("p");
  status.dataset.e10bStatus="";status.setAttribute("aria-live","polite");
  const results=document.createElement("ul");
  const save=document.createElement("button");save.type="button";
  save.textContent="保存导入回执 JSON";save.hidden=true;
  const profile=document.createElement("select");profile.setAttribute("aria-label","素材技术预算");
  profile.add(new Option("标准送审","review"));
  profile.add(new Option("低负担送审","low"));
  profile.add(new Option("自定技术预算","custom"));
  const budget=document.createElement("fieldset");budget.hidden=true;
  const budgetTitle=document.createElement("legend");budgetTitle.textContent="筛查上限；它不等于美术或地图准入";budget.append(budgetTitle);
  const fields:Record<string,HTMLInputElement>={};
  for(const [key,prompt,min,max,value] of [
     ["maxTriangles","单款三角面上限",12,150000,12000],
     ["maxTextureEdge","单张贴图最大边长",64,4096,2048],
     ["maxModelBytes","单款含依赖最大字节",2048,24000000,6000000]
  ] as const){
   const label=document.createElement("label");label.textContent=prompt+" ";
   const field=document.createElement("input");field.type="number";field.required=true;field.step="1";
   field.min=String(min);field.max=String(max);field.value=String(value);field.setAttribute("aria-label",prompt);
   fields[key]=field;label.append(field);budget.append(label);
  }
  profile.onchange=()=>{budget.hidden=profile.value!=="custom";};
  const source=document.createElement("details");
  const sourceTitle=document.createElement("summary");sourceTitle.textContent="原始 CC0 ZIP 无清单？填写来源";
  const inputFields:Record<string,HTMLInputElement>={};
  source.append(sourceTitle);
  for(const [id,prompt] of Object.entries({
    namespace:"来源前缀",pack:"系列代号",author:"作者",url:"发布者 HTTPS 链接",
    licensePath:"ZIP 内许可路径（可选）"
  })){
    const f=document.createElement("input");f.type="text";f.maxLength=250;f.placeholder=prompt;
    f.setAttribute("aria-label",prompt);inputFields[id]=f;source.append(f);
  }
  let current:Receipt|undefined;
  function label(s:string){const q=document.createElement("li");q.textContent=s;results.append(q);}
  function url(){
    const configured=new URLSearchParams(location.search).get("e10bPort");
    const port=configured && /^\d{4,5}$/.test(configured) ? Number(configured) : 4181;
    if(port<1024||port>65535)throw Error("无效本机桥端口");
    return "http://127.0.0.1:"+port;
  }
  input.onchange=()=>{button.disabled=!input.files?.length;};
  save.onclick=()=>{
    if(!current)return;
    const u=URL.createObjectURL(new Blob([JSON.stringify(current,null,2)+"\n"],{type:"application/json"}));
    const a=document.createElement("a");a.href=u;a.download="e10b-import-receipt.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(u),9000);
  };
  function encodedHeader(value:unknown){
    const base=Array.from(new TextEncoder().encode(JSON.stringify(value)),b=>String.fromCharCode(b)).join("");
    return btoa(base).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  }
  button.onclick=async()=>{
    const selected=input.files?.[0];
    if(!selected)return;
    const technicalProfile=profile.value;
    const localSource=Object.fromEntries(Object.entries(inputFields).map(([k,v])=>[k,v.value.trim()]).filter(([,v])=>v));
    const sourceHeader:Record<string,string>={};
    if(Object.keys(localSource).length)sourceHeader["X-WindStars-Source"]=encodedHeader(localSource);
    if(technicalProfile==="custom"){
      if(!Object.values(fields).every(f=>f.checkValidity())){
        const bad=Object.values(fields).find(f=>!f.checkValidity());
        bad?.reportValidity();return;
      }
      sourceHeader["X-WindStars-Policy"]=encodedHeader({schema:"windstars.e10b.ingest-policy.1",
        ...Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.valueAsNumber]))});
    }
    current=undefined;save.hidden=true;
    button.disabled=true; input.disabled=true; results.replaceChildren();
    node.dataset.e10bState="working";
    status.textContent="正在核对许可、依赖和素材指纹…";
    try{
      const host=url();
      const hello=await fetch(host+"/status",{mode:"cors",cache:"no-store",signal:AbortSignal.timeout(4500)});
      if(!hello.ok)throw Error("本机桥没有授权当前工坊地址");
      const caps=await hello.json();
      if(caps.schema!=="windstars.e10b.bridge.1"||typeof caps.token!=="string")throw Error("不是 E10-B 本机桥");
      if(selected.size>caps.maxBytes)throw Error("ZIP 超过本机 128 MiB 上限");
      const response=await fetch(host+"/import",{method:"POST",mode:"cors",cache:"no-store",
        headers:{"Content-Type":"application/zip","X-WindStars-Token":caps.token,"X-WindStars-Profile":technicalProfile,...sourceHeader},
        body:selected,signal:AbortSignal.timeout(160000)});
      const result=await response.json() as Receipt;
      if(!response.ok||result.error)throw Error(result.error??"导入未完成");
      current=result;save.hidden=false;
      node.dataset.e10bState="done";
      node.dataset.e10bSha=result.stateSha256??"";
      status.textContent="通过并写入 "+result.healthyCommitted+" · 已有复用 "+result.unchangedReused+
        " · 隔离 "+result.quarantined+" · 新增正式准入 0";
      if(result.policy)label("策略指纹："+result.policy.configSha256.slice(0,12)+
        "；已核对既有依赖 "+(result.verifiedUnchangedObjects??0)+" 个");
      for(const item of result.commits.slice(0,12)){
        const detail=item.cause==="processing-policy-change"
          ? "（策略复核"+(item.normalizedBytesChanged?"，新产物":"，产物字节不变")+"）"
          : item.kind==="revision"?"（源修订，受影响依赖 "+(item.sourceDependencyChanges?.length??0)+"）":"";
        label("候选："+item.id+detail);
      }
      for(const refused of result.quarantine.slice(0,12))label("隔离："+refused.key+"，"+refused.reason);
    }catch(e){
      node.dataset.e10bState="error";
      status.textContent=e instanceof TypeError
        ?"无法连接本机导入桥。启动后再重试，当前地图未改动。"
        :String((e as Error).message);
    }finally{
      button.disabled=false;input.disabled=false;
    }
  };
  node.className="e10b-import";
  node.append(title,description,input,profile,budget,source,button,status,results,save);
  parent.append(node);
}
