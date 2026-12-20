import * as T from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { ApprovedArt, FileRef } from "./e10b-approval";
const locator = /^[a-f0-9]{64}\.(?:bin|png|jpg|gltf)$/;
const mime: Record<string, string> = { bin: "application/octet-stream", png: "image/png", jpg: "image/jpeg" };
const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2,"0")).join("");

/** Bytes only from the exact approved local object closure. Shared promises avoid
 * downloading the atlas again for each asset. Never use a pack-supplied URL. */
export class ApprovedAssetPool {
  private root = new URL("./e10b-assets/objects/", location.href);
  private bytes = new Map<string, { uses: number; bytes: number; value: Promise<ArrayBuffer> }>();
  private prototypes = new Map<string, { uses: number; promise: Promise<T.Group> }>();
  private atlas = new Map<string,{texture:T.Texture;refs:number}>();
  private borrowed = new WeakMap<T.Group,Set<string>>();
  private shareAtlas(gltf: GLTF) {
    const {scene,parser}=gltf, def=parser.json;
    const keys=new Set<string>(), oldTextures=new Map<T.Texture,T.Texture>();
    scene.traverse(n=>{
      if(!(n instanceof T.Mesh)) return;
      for(const mat of Array.isArray(n.material)?n.material:[n.material])
        for(const [slot,texture] of Object.entries(mat)) {
          if(!(texture instanceof T.Texture)) continue;
          const old=oldTextures.get(texture);
          if(old) {Reflect.set(mat,slot,old);continue;}
          const i=parser.associations.get(texture)?.textures;
          if(i===undefined) continue;
          const uri=def.images?.[def.textures?.[i]?.source]?.uri;
          if(!(typeof uri==="string"&&locator.test(uri)&&!uri.endsWith(".gltf")&&!uri.endsWith(".bin"))) continue;
          // Share only byte-identical maps with compatible sampling, UVs and
          // color role. Data textures never alias differently styled albedo.
          const key=JSON.stringify([uri,texture.mapping,texture.channel,texture.colorSpace,
             texture.flipY,texture.wrapS,texture.wrapT,texture.magFilter,texture.minFilter,
             texture.anisotropy,texture.generateMipmaps,texture.rotation,
             texture.offset.toArray(),texture.repeat.toArray(),texture.center.toArray()]);
          const entry=this.atlas.get(key) ?? {texture,refs:0};
          this.atlas.set(key,entry);
          if(!keys.has(key)) entry.refs++;
          keys.add(key);
          if(entry.texture!==texture) {
            oldTextures.set(texture,entry.texture);
            Reflect.set(mat,slot,entry.texture);
          }
        }
    });
    const retained=new Set([...this.atlas.values()].map(t=>t.texture.source.data));
    oldTextures.forEach((_,original)=>{
      const image=original.source.data;
      if(!retained.has(image)&&typeof ImageBitmap!=="undefined"&&image instanceof ImageBitmap)image.close();
      original.dispose();
    });
    this.borrowed.set(scene,keys);
  }
  private releaseAtlas(group:T.Group) {
    const keys=this.borrowed.get(group);
    const shared=new Set<T.Texture>();
    for(const key of keys ?? []) {
      const item=this.atlas.get(key);
      if(!item) continue;
      shared.add(item.texture);
      if(--item.refs===0) {
        this.atlas.delete(key);
        const image=item.texture.source.data;
        if(typeof ImageBitmap!=="undefined" && image instanceof ImageBitmap) image.close();
        item.texture.dispose();
      }
    }
    this.borrowed.delete(group);
    disposeApproved(group,shared);
  }
  counts() { return { residentModelPrototypes:this.prototypes.size, residentObjectBytes:[...this.bytes.values()].reduce((n,r)=>n+r.bytes,0),
    gpuTextureObjects:this.atlas.size }; }
  private async fetchFile(ref: FileRef) {
    if (!locator.test(ref.path) || !Number.isSafeInteger(ref.bytes) ||
        ref.bytes <= 0 || ref.bytes > 1_200_000) throw Error("Invalid local art asset address or size");
    const res = await fetch(new URL(ref.path, this.root), { redirect: "error", credentials: "same-origin" });
    if (!res.ok || !res.body) throw Error("Missing approved art object " + ref.path);
    const b = new Uint8Array(ref.bytes);
    const reader = res.body.getReader();
    let k = 0;
    try {
      while (true) {
        const next = await reader.read();
        if (next.done) break;
        if (k + next.value.byteLength > b.byteLength)
          throw Error("Approved art object exceeds declared byte length");
        b.set(next.value,k);
        k += next.value.byteLength;
      }
    } catch (e) {
      await reader.cancel().catch(() => {});
      throw e;
    } finally { reader.releaseLock(); }
    if (k !== b.length || hex(await crypto.subtle.digest("SHA-256", b)) !== ref.path.split(".")[0])
      throw Error("Approved art object has incomplete or altered bytes");
    return b.buffer;
  }
  private takeFile(ref: FileRef) {
    const old = this.bytes.get(ref.path);
    if (old) {
      if (old.bytes !== ref.bytes) throw Error("Inconsistent compiled source size");
      old.uses++;
      return old.value;
    }
    const value = this.fetchFile(ref);
    this.bytes.set(ref.path, { uses: 1, bytes: ref.bytes, value });
    return value;
  }
  private releaseFile(path: string) {
    const found = this.bytes.get(path);
    if (found && --found.uses === 0) this.bytes.delete(path);
  }
  private async open(art: ApprovedArt) {
    const grants = new Set<string>(), objects = new Map<string,string>();
    try {
      if (art.dependencies.length > 12 || !art.model.path.endsWith(".gltf"))
        throw Error("Unreviewed artistic closure");
      const data = await Promise.allSettled(art.dependencies.map((d) => {
        if (grants.has(d.path)) throw Error("Repeated asset dependency");
        grants.add(d.path);
        return this.takeFile(d);
      }));
      if (data.some((d) => d.status === "rejected"))
        throw Error("Missing or invalid dependency for " + art.id);
      let json: string | undefined;
      for (let i=0;i<data.length;i++) {
        const item = data[i], d = art.dependencies[i];
        if (item.status !== "fulfilled") continue;
        if (d.path === art.model.path)
          json = new TextDecoder("utf-8",{fatal:true}).decode(item.value);
        else {
          const ext = d.path.split(".")[1];
          if (!mime[ext]) throw Error("Unreviewed art file type");
          objects.set(d.path, URL.createObjectURL(new Blob([item.value],{type:mime[ext]})));
        }
      }
      if (!json) throw Error("Compiled asset model missing from dependency closure");
      const doc = JSON.parse(json);
      const used = [...(doc.buffers ?? []),...(doc.images ?? [])].map((x) => x.uri);
      if (doc.asset?.version !== "2.0" || doc.animations?.length ||
          doc.cameras?.length || doc.skins?.length || doc.extensionsRequired?.length ||
          used.some((ref) => !objects.has(ref)) || new Set(used).size !== objects.size)
        throw Error("Unsupported or undeclared model reference");
      const manager = new T.LoadingManager();
      manager.setURLModifier((path) => {
        const safe = objects.get(path);
        if (!safe) throw Error("Rejected CSS/network or undeclared art dependency");
        return safe;
      });
      const parsed=await new GLTFLoader(manager).parseAsync(json, "");
      const model = parsed.scene;
      model.name = art.id;
      model.updateMatrixWorld(true);
      let draws = 0;
      model.traverse((node) => {
        if (!(node instanceof T.Mesh)) return;
        node.castShadow = art.role === "solid-offpath";
        node.receiveShadow = true;
        draws++;
      });
      const measured = new T.Box3().setFromObject(model,true);
      const actual = [...measured.min.toArray(), ...measured.max.toArray()];
      const expected = [...art.dimensions.min, ...art.dimensions.max];
      if (draws !== art.primitiveDraws || actual.some((v,i) => Math.abs(v-expected[i]) > .001)) {
        disposeApproved(model);
        throw Error("Model does not match compiled contact envelope");
      }
      this.shareAtlas(parsed);
      return model;
    } catch (e) {
      for (const p of grants) this.releaseFile(p);
      throw e;
    } finally {
      objects.forEach((uri) => URL.revokeObjectURL(uri));
    }
  }
  lease(art: ApprovedArt) {
    let rec = this.prototypes.get(art.id);
    if (!rec) {
      rec = { uses: 0, promise: this.open(art) };
      this.prototypes.set(art.id, rec);
    }
    const snapshot = rec;
    rec.uses++;
    let released = false;
    return {
      mesh: rec.promise,
      release: () => {
        if (released) return;
        released = true;
        if (--snapshot.uses > 0) return;
        this.prototypes.delete(art.id);
        void snapshot.promise.then((g) => {
          this.releaseAtlas(g);
          for (const d of art.dependencies) this.releaseFile(d.path);
        }, () => {});
      },
    };
  }
}
function disposeApproved(group: T.Object3D, shared=new Set<T.Texture>()) {
  const disposed = new Set<object>();
  const dispose = (x: T.Texture | T.BufferGeometry | T.Material) => {
    if (!disposed.has(x)) { disposed.add(x); x.dispose(); }
  };
  group.traverse((n) => {
    if (!(n instanceof T.Mesh)) return;
    if (n.geometry) dispose(n.geometry);
    for (const m of Array.isArray(n.material) ? n.material : [n.material]) {
      for (const v of Object.values(m)) if (v instanceof T.Texture && !shared.has(v)) {
        if (!disposed.has(v) && typeof ImageBitmap !== "undefined" && v.source.data instanceof ImageBitmap)
          v.source.data.close();
        dispose(v);
      }
      dispose(m);
    }
  });
}
