// Shared by the native Studio preview and the negative tests.
// Only the verified factory data supplies models, transforms and host projects.
// The side document never becomes a schema-2 Project or a runtime District.
export function reviewKernel(source,api){
 const check=(ok,why)=>{if(!ok)throw Error(why);};
 const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
 const same=(a,b)=>{
   if(a===b)return true;
   if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>same(v,b[i]));
   if(!plain(a)||!plain(b))return false;
   const keys=Object.keys(a);
   return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
 };
 const version='windstars.studio.review.1',scope='review-only';
 const copy=v=>structuredClone(v);
 const binding=source.binding;
 check(source.cases.length===2&&new Set(source.cases.map(s=>s.key)).size===2,'样板清单不完整');
 const find=key=>{
   const rec=source.cases.find(v=>v.key===key);
   check(rec,'仅支持两份已校验林径样板');return rec;
 };
 const keyOf=rec=>'windstars.review.1.'+binding.fingerprint+'.'+rec.key+'-'+rec.seed;
 function catalogGate(){
   check(!api.assetById(binding.id),'正式目录已变化，须重新核验');
   let rejected=false;
   try{api.requireApproved(binding.id);}catch(e){rejected=String(e).includes('素材未审核');}
   check(rejected,'当前环境不适用于此候选');
 }
 function prepare(key){
   catalogGate();
   const study=find(key);
   const built=api.compile(copy(study.project));
   check(built.ok&&built.results.length===1&&built.project.areas.length===1,'林径工程未通过校验');
   const result=built.results[0];
   check(result.district.id===study.project.areas[0].id&&built.project.areas[0].seed===study.seed,
     '工坊样板种子不匹配');
   check(!result.district.features.some(f=>f.model===binding.id),'禁止在正式场景注册候选');
   return built;
 }
 // Recreate each pose with Studio's own native prefab and grounding operations.
 // No reference to the mutable draft is returned or handed to native compile.
 function build(key,n,built=prepare(key)){
   catalogGate();
   const rec=find(key);
   check(Number.isInteger(n)&&n>=0&&n<=rec.poses.length,'数量超出已验证挂点');
   check(built.ok&&same(built.project,rec.project),'不支持正式场景或未经核对的编辑');
   const draft=copy(rec.project),area=draft.areas[0];
   const seed={id:'review-source',title:rec.poses[0].title,model:binding.id,scale:1,yaw:0,solid:false,at:[0,0,0,'L0']};
   const group=api.makePrefab(draft,[seed],'风梢 · 仅送审');
   const poses=rec.poses.slice(0,n).map((p,i)=>{
     check(!p.solid&&p.model===binding.id&&p.at[3]==='L0','仅支持地表非碰撞样板');
     const [o]=api.placePrefab(area,group,copy(p.at),
       {scale:p.scale,angle:p.yaw,ground:true,dy:-rec.seat[i]},built.results[0].terrain.y);
     check(same(o,p)&&!o.solid,'挂点或地形发生变化，放置已取消');
     return o;
   });
   check(same(area.objects,poses),'放置数量异常');
   return {schema:version,scope,projectKey:key,seed:rec.seed,base:source.base,
     runtimeApproved:false,districtSHA256:rec.hash,host:copy(rec.project),binding:copy(binding),poses};
 }
 function read(value){
   check(plain(value)&&value.schema===version&&value.scope===scope&&value.runtimeApproved===false,
     '只接受待审工程，禁止打开正式场景');
   check(plain(value.binding)&&value.binding.id===binding.id,'候选 ID 未登记');
   check(value.binding.fingerprint===binding.fingerprint,'候选版本指纹不匹配');
   check(same(binding,value.binding),'模型或贴图摘要不匹配');
   const record=find(value.projectKey);
   check(same(value.host,record.project)&&record.hash===value.districtSHA256,'原始林径校验失败');
   check(Array.isArray(value.poses),'未提供有效挂点');
   const expected=build(record.key,value.poses.length);
   check(same(value,expected),'工程版本或摆放数据不匹配');
   return expected;
 }
 function parse(raw){
   check(typeof raw==='string'&&raw.length<=65536,'待审工程大小异常');
   return read(JSON.parse(raw));
 }
 function assertHost(doc,current,built){
   check(same(doc.host,current)&&same(doc.host,built.project),'仅待审预览，不写入正式场景');
   return build(doc.projectKey,doc.poses.length,built);
 }
 return {build,read,parse,assertHost,prepare,keyOf,find};
}
