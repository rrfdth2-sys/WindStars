// F08, isolated near build only. A dwelling owns its material/texture wrappers;
// a scene shares verified PNG sources only between *live* mounts. No Three.Cache,
// global URL cache, detached world, collision, or save reference is retained.
import * as T from "three";
import type { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { check, hash } from "../../src/core/protocol";

type Entry = { base: Promise<T.Texture>; readers: number };
const scopes = new WeakMap<T.Scene, Map<string, Entry>>();

export function leaseRusticPixels(scene: T.Scene, loader: GLTFLoader) {
  check(!T.Cache.enabled, "shared bitmap cache has foreign ownership");
  const pool = scopes.get(scene) ?? new Map<string, Entry>();
  scopes.set(scene, pool);
  const held = new Map<string, Entry>();
  const owned = new WeakSet<ImageBitmap>();
  let closed = false;
  loader.register((parser) => ({
    name: "WindStarsEmbeddedPNG",
    loadTexture(index) {
      // Keep GLTFLoader's own decode path, sampler handling and image fallback
      // on platforms that don't support its ImageBitmap loader.
      if (!(parser.textureLoader instanceof T.ImageBitmapLoader)) return null;
      const def = parser.json.textures[index];
      const src = parser.json.images[def.source];
      check(!src.uri && src.mimeType === "image/png" &&
        Number.isInteger(src.bufferView) && !src.extensions && !def.extensions,
        "unreviewed cottage image");
      return (async () => {
        const data = await parser.getDependency("bufferView", src.bufferView);
        const digest = await hash(new Uint8Array(data));
        const sampler = parser.json.samplers?.[def.sampler];
        const key = JSON.stringify([digest, sampler, def.name, src.name, src.extras]);
        check(!closed, "retired cottage image owner");
        let entry = pool.get(key);
        if (!entry) {
          // parser.loadTexture is the underlying Three implementation, not
          // getDependency("texture"), which would recursively call this plugin.
          const base = parser.loadTexture(index).then((t) => {
            // GLTFLoader may fulfil with null on a corrupt image. Never silently
            // ship a white material, even if a sibling parse succeeded.
            check(t && t.image instanceof ImageBitmap && t.image.width > 0 &&
              t.image.height > 0, "cottage image decode failed");
            return t;
          });
          entry = { base, readers: 0 };
          pool.set(key, entry);
        }
        if (!held.has(key)) {
          held.set(key, entry);
          entry.readers++;
        }
        const base = await entry.base;
        check(!closed, "retired cottage image owner");
        // Clone shares Three.Source but has independent channel, transforms,
        // colour space and lifecycle. The base never goes into the scene.
        const texture = base.clone();
        owned.add(texture.image);
        parser.associations.set(texture, { textures: index });
        return texture;
      })();
    },
  }));
  return {
    owns: (value: ImageBitmap) => owned.has(value),
    release() {
      if (closed) return;
      closed = true;
      for (const [key, entry] of held) {
        if (--entry.readers) continue;
        pool.delete(key);
        // Also retire decodes completing after a rejected sibling parse.
        void entry.base.then((texture) => {
          texture.dispose();
          texture.image.close();
        }, () => {});
      }
      held.clear();
      if (!pool.size && scopes.get(scene) === pool) scopes.delete(scene);
    },
  };
}
