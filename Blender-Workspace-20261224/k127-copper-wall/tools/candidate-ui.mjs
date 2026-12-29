// In-memory add-on for the pinned native editor mount. Only accessible at the
// isolated server's review route. No mutation of the production model library.
export function reviewPanel({T,GLTFLoader,host,source,snapshot,kernel,replace,current,saveFile,fmt,say}){
 const $=id=>document.getElementById(id);
 const must=(value,message)=>{if(!value)throw Error(message);};
 const {binding,cases}=source;
 const header=document.querySelector('header');
 const panel=$('workshop-left'),info=$('forge-inspect');
 const make=(root,tag,id,text)=>{
    const o=document.createElement(tag);
    if(id)o.id=id;
    if(text)o.textContent=text;
    root.append(o);return o;
 };
 document.body.classList.add('ws-review-only');
 header.querySelector('a')?.remove();
 const gate=make(header,'label','ws-opt');
 const check=make(gate,'input','ws-armed');check.type='checkbox';
 gate.append('仅待审预览');
 header.insertBefore(gate,header.querySelector('i'));
 for(const [id,label] of Object.entries({save:'保存草稿',export:'下载待审工程',import:'导入待审工程',test:'禁止试走',before:'隐藏候选'})){
   $(id).textContent=label;
 }
 $('test').disabled=true;
 $('test').title='待审工程禁止试走、发布和写入游戏';
 const body=make(panel,'section','ws-tools');
 const title=(root,s)=>make(root,'div',null,s).className='ws-title';
 title(body,'01   /   独立工程');
 const choose=make(body,'select','ws-study');
 choose.setAttribute('aria-label','林径样板');
 for(const rec of cases)choose.add(new Option((rec.key==='brook'?'林间缓坡':'林缘草地')+'  ·  '+rec.seed,rec.key));
 const row=make(body,'div');row.className='ws-pair';
 const create=make(row,'button','ws-create','新建工程');
 const recover=make(row,'button','ws-recover','载入草稿');
 title(body,'02   /   候选解析');
 const name=make(body,'h3',null,'风梢草');
 const state=make(body,'p','ws-state');
 const lookup=make(body,'button','ws-load',snapshot?'从候选快照载入':'从候选库载入');
 const upload=make(body,'button','ws-upload','导入已登记的 GLB');
 const file=make(body,'input','ws-asset');file.type='file';file.accept='.glb';file.hidden=true;
 title(body,'03   /   挂点放置');
 const fill=make(body,'button','ws-all','放满已核验挂点');
 const edit=make(body,'div');edit.className='ws-pair';
 const plus=make(edit,'button','ws-add','放置一株');
 const minus=make(edit,'button','ws-drop','撤回一株');
 const focusBtn=make(body,'button','ws-focus','聚焦草簇');
 const sub=make(body,'p','ws-caption','林径底图只读。可保存和重开待审工程，不能导入正式地图。');
 const box=make(info,'section','ws-proof');
 info.insertBefore(box,$('inspector'));
 title(box,'候选版本   /   E10-B');
 const identity=make(box,'div','ws-id',binding.id);
 const fp=make(box,'code','ws-fingerprint',binding.fingerprint);
 fp.title='候选版本指纹 SHA-256';
 const numbers=make(box,'strong','ws-count','0 株');
 const note=make(box,'p','ws-note','勾选「仅待审预览」开始');
 const style=make(document.head,'style');
 style.textContent=
 '.ws-review-only #workshop-left>:not(#ws-tools),.ws-review-only :is(#undo,#redo,#inspector,#review,#source-dialog){display:none!important}'+
 '.ws-review-only #ws-opt{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;background:#342e23;padding:7px 10px;color:#ffdb99;border:1px solid #826a43;border-radius:7px;cursor:pointer}'+
 '.ws-review-only #ws-armed{accent-color:#e6bf78}'+
 '.ws-review-only #ws-tools,.ws-review-only #ws-proof{display:grid;gap:9px;align-content:start}'+
 '.ws-review-only #ws-tools :is(p,h3),.ws-review-only #ws-proof p{margin:0;line-height:1.6}'+
 '.ws-review-only #ws-tools button{min-height:35px}'+
 '.ws-review-only .ws-title{font-size:11px;letter-spacing:1.25px;color:#8cccc1;margin-top:11px;padding-top:9px;border-top:1px solid #38515a}'+
 '.ws-review-only .ws-title:first-child{margin-top:0;border-top:0;padding-top:0}'+
 '.ws-review-only .ws-pair{display:grid;grid-template-columns:1fr 1fr;gap:6px}'+
 '.ws-review-only #ws-tools h3{font-size:21px;color:#f7ebd3}'+
 '.ws-review-only #ws-all:not([disabled]){background:#8ddac4;color:#0b252b;border-color:#acedd3;font-weight:700}'+
 '.ws-review-only #ws-proof{margin:8px 0;padding:14px;background:#0f242d;border-radius:8px;border:1px solid #32535c}'+
 '.ws-review-only #ws-fingerprint,.ws-review-only #ws-id{word-break:break-all;font:12px/1.55 monospace;color:#b7d2d6}'+
 '.ws-review-only #ws-count{font-size:18px;color:#ffe0ad}'+
 '.ws-review-only #ws-caption,.ws-review-only #ws-note{color:#a5c3c9;font-size:12px}'+
 '.ws-review-only #ws-state{font-size:12px;color:#f0cf94}';
 const root=new T.Group();
 root.name='E10-B / review only';
 host.scene.add(root);
 const checkCatalog=()=>{
    must(!host.library.getObjectByName(binding.id)&&!host.library.getObjectByName('Grass_Windswept_01'),
       '候选不得进入正式场景库');
 };
 checkCatalog();
 let doc=null,model=null,instances=null,busy=false,shown=true,turn=0;
 const setEnabled=(id,b)=>{$(id).disabled=!b;};
 const active=()=>check.checked&&!busy;
 function sync(){
   const rec=doc&&kernel.find(doc.projectKey),n=doc?.poses.length||0;
   const ready=active()&&!!doc, loaded=ready&&!!model;
   for(const id of ['ws-study','ws-create','ws-recover','import','file'])setEnabled(id,active());
   for(const id of ['ws-load','ws-upload','ws-asset'])setEnabled(id,ready);
   for(const id of ['ws-add','ws-all'])setEnabled(id,loaded&&n<rec.poses.length);
   for(const id of ['ws-drop','ws-focus','before','save','export'])setEnabled(id,loaded&&n>0);
   check.disabled=busy;$('test').disabled=true;
   fill.textContent='放满已核验挂点'+(rec?'  ·  '+rec.poses.length:'');
   state.textContent=busy?'正在核验…':!doc?'等待工程':model?'模型与版本已核验':'请载入已登记模型';
   numbers.textContent=n+' 株  /  '+(n*binding.triangles)+' 个三角面';
   const msg=doc?'林径 '+doc.seed+' · '+n+' / '+rec.poses.length+' 个挂点'
                 :check.checked?'新建林径或导入待审工程':'勾选「仅待审预览」开始';
   note.textContent=msg+'。不可发布。';
   $('hint').textContent=msg;
   Object.assign(box.dataset,{busy:busy?'1':'0',instanceCount:String(n),loaded:model?'1':'0',project:doc?.projectKey||'',
     seed:String(doc?.seed||''),fingerprint:doc?.binding.fingerprint||'',glb:model?binding.glbSHA256:'',
     libraryCount:String(host.library.children.length),shown:shown?'1':'0'});
   $('before').textContent=shown?'隐藏候选':'显示候选';
 }
 async function attempt(work){
   if(busy)return;
   if(!check.checked){say('先启用仅待审预览',true);return;}
   busy=true;sync();
   try{await work();}
   catch(err){say(err instanceof Error?err.message:'读取失败',true);}
   finally{busy=false;box.dataset.event=String(++turn);sync();}
 }
 const release=m=>{
    if(m){m.material.map?.dispose();m.material.dispose();m.geometry.dispose();}
 };
 function detach(){
    if(instances){root.remove(instances);instances.dispose();instances=null;}
    box.dataset.drawn='0';
 }
 function draw(){
    detach();
    const n=doc?.poses.length||0;
    shown=true;
    if(n){
      must(model,'候选网格未就绪');
      const m=instances=new T.InstancedMesh(model.geometry,model.material,n);
      m.name=binding.id;
      m.userData.reviewOnly=true;m.userData.fingerprint=binding.fingerprint;
      const pose=new T.Object3D();
      for(const [i,o] of doc.poses.entries()){
        pose.position.fromArray(o.at);pose.rotation.y=o.yaw*Math.PI/180;
        pose.scale.setScalar(o.scale);pose.updateMatrix();m.setMatrixAt(i,pose.matrix);
        const mat=new T.Matrix4();m.getMatrixAt(i,mat);
        must(mat.elements.every((x,k)=>Math.abs(pose.matrix.elements[k]-x)<.000025),'实例位置漂移');
      }
      m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();
      m.onAfterRender=()=>{box.dataset.drawn=String(m.count);};
      root.add(m);root.visible=true;
    }
    checkCatalog();host.draw();
 }
 function focus(){
    if(!instances)return;
    const center=instances.boundingBox.getCenter(new T.Vector3());
    const span=instances.boundingBox.getSize(new T.Vector3());
    const width=host.canvas.clientWidth,height=host.canvas.clientHeight;
    const zoom=Math.min(49,195/Math.max(2,span.z*.9+span.y,span.x*height/width)*.86);
    host.ctrl.target.copy(center);
    host.camera.position.copy(center).add(new T.Vector3(.6,3.9,3.25));
    host.camera.zoom=zoom;host.camera.updateProjectionMatrix();host.ctrl.update();host.draw();
 }
 async function decode(file){
    let bytes;
    if(file){
      must(file.size>0&&file.size<=2*1024*1024,'仅接收已登记的小型 GLB');
      bytes=await file.arrayBuffer();
    }else{
      const response=await fetch('/__pending/'+binding.glbSHA256+'.glb',{cache:'no-store',redirect:'error',credentials:'omit'});
      must(response.ok,'候选已变化或不可用');
      bytes=await response.arrayBuffer();
    }
    const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
    must(sha===binding.glbSHA256,'模型文件指纹不匹配');
    // Checked, self-contained GLB. Never honor URLs or scripts in a project.
    const gltf=await new GLTFLoader().parseAsync(bytes,'');
    const meshes=[];
    gltf.scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
    const [m]=meshes;
    must(meshes.length===1&&m.name==='Grass_Windswept_01'&&m.geometry.index?.count===binding.triangles*3&&
      m.geometry.attributes.position.count===153&&m.geometry.attributes.uv&&m.geometry.attributes.color&&
      m.material.map?.image?.width===512&&m.material.map.image.height===512&&m.material.side===T.DoubleSide,
      '导入网格、顶点色或原贴图不符');
    return m;
 }
 async function install(next,reason){
    const candidate=kernel.read(next);
    const staged=candidate.poses.length?await decode():null;
    const old=doc;
    try{
      replace(structuredClone(candidate.host));
      kernel.assertHost(candidate,...current());
    }catch(e){
      release(staged);
      if(old)replace(structuredClone(old.host));
      throw e;
    }
    detach();release(model);
    model=staged;doc=candidate;choose.value=candidate.projectKey;
    draw();if(model)focus();
    say(reason+' · '+doc.seed+' · '+doc.poses.length+' 株');
 }
 async function load(file){
    must(doc,'请先新建或导入待审工程');
    const staged=await decode(file);
    detach();release(model);model=staged;draw();
    say(file?'GLB 与候选版本一致':snapshot?'候选快照解析成功':'候选库解析成功');
 }
 function stamp(n){
    must(doc&&model,'请先载入候选');
    kernel.assertHost(doc,...current());
    const next=kernel.build(doc.projectKey,n,current()[1]);
    doc=kernel.read(next);
    draw();focus();say('仅待审 · 已放置 '+n+' 株');
 }
 function serialize(){
    must(doc?.poses.length&&model,'请先放置候选模型');
    checkCatalog();
    const clean=kernel.assertHost(doc,...current());
    const text=fmt(clean);
    kernel.parse(text);
    return text;
 }
 const save=()=>attempt(()=>{
    const text=serialize(),key=kernel.keyOf(kernel.find(doc.projectKey));
    localStorage.setItem(key,text);
    must(localStorage.getItem(key)===text,'草稿保存失败');
    say('已保存待审草稿 · '+doc.seed);
 });
 const download=()=>attempt(()=>{
    saveFile('windstars-'+doc.seed+'.review.json',serialize());
    say('已下载待审工程 · '+doc.seed);
 });
 const open=file=>attempt(async()=>{
    must(file&&file.size<=65536,'仅接收 64 KiB 以内的待审工程');
    const d=kernel.parse(await file.text());
    await install(d,'已导入待审工程');
 });
 create.onclick=()=>attempt(()=>install(kernel.build(choose.value,0),'已新建待审工程'));
 recover.onclick=()=>attempt(async()=>{
   const rec=kernel.find(choose.value),text=localStorage.getItem(kernel.keyOf(rec));
   must(text,'该林径尚无待审草稿');
   const d=kernel.parse(text);
   must(d.projectKey===rec.key,'草稿所属工程不符');
   await install(d,'已恢复待审草稿');
 });
 lookup.onclick=()=>attempt(()=>load(null));
 upload.onclick=()=>file.click();
 file.onchange=()=>{
    const f=file.files?.[0];file.value='';
    if(f)attempt(()=>load(f));
 };
 plus.onclick=()=>attempt(()=>stamp(doc.poses.length+1));
 minus.onclick=()=>attempt(()=>stamp(doc.poses.length-1));
 fill.onclick=()=>attempt(()=>stamp(kernel.find(doc.projectKey).poses.length));
 focusBtn.onclick=focus;
 const toggle=()=>attempt(()=>{
    if(!instances)return;
    shown=!shown;root.visible=shown;
    if(!shown)box.dataset.drawn='0';
    host.draw();
    say(shown?'待审候选已显示':'待审候选已隐藏，保留原始林径');
 });
 check.onchange=()=>{
   if(!check.checked){
     detach();release(model);model=null;doc=null;
     host.draw();
     say('已退出待审预览，未保存的摆放已清除');
   }else say('仅待审预览已启用 · 正式目录保持只读');
   sync();
 };
 for(const id of ['area','layer','alt','undo','redo','apply-source','test'])$(id).disabled=true;
 for(const btn of $('tabs').querySelectorAll('button'))btn.disabled=true;
 $('options').inert=true;$('inspector').inert=true;$('review').inert=true;
 $('source-dialog').inert=true;
 sync();
 return {save,download,open,toggle};
}
