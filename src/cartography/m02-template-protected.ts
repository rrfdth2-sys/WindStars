// Stable setup/witness bytes across desktop Node and WebView V8 math
// implementations. One micrometre; not a physical gate relaxation.
export function serializeProtectedFootprint(x:unknown):string{
 const clean=(p:unknown):unknown=>{
  if(typeof p==="number"){
    if(!Number.isFinite(p))throw Error("Missing surveyed protected value");
    return Math.round(p*1_000_000)/1_000_000;
  }
  if(Array.isArray(p))return p.map(clean);
  if(p&&typeof p==="object")return Object.fromEntries(Object.entries(p).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>[k,clean(v)]));
  return p;
 };
 return JSON.stringify(clean(x));
}
