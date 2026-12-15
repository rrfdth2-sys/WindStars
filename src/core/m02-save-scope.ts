// An isolated engineering service uses the existing v2 parser and storage
// semantics, but not the first-line preview's already-addressed slots. The
// installer never imports, mutates or emits an official save on its own.
export const m02ThroughStoragePrefix="windstars.m02-through.";
export function localRailCandidateStorage(store:Storage,prefix=m02ThroughStoragePrefix):Storage{
  const keys=()=>Array.from({length:store.length},(_,i)=>store.key(i))
    .filter((k):k is string=>k!==null&&k.startsWith(prefix));
  return {
    get length(){return keys().length;},
    key:i=>keys()[i]?.slice(prefix.length)??null,
    getItem:k=>store.getItem(prefix+k),
    setItem:(k,v)=>store.setItem(prefix+k,v),
    removeItem:k=>store.removeItem(prefix+k),
    clear:()=>{for(const k of keys())store.removeItem(k);},
  };
}
