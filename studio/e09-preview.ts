// Single-renderer turntable. The editor never starts a second animation loop.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Asset, AssetFile } from "../src/resources/registry";

export function turntable(
  renderer: T.WebGLRenderer,
  canvas: HTMLCanvasElement,
  side = 256,
) {
  const target = new T.WebGLRenderTarget(side, side, { depthBuffer: true });
  target.texture.colorSpace = T.SRGBColorSpace;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 1000);
  const stage = new T.Scene();
  const key = new T.DirectionalLight(0xffe6bc, 2.6);
  key.position.set(5, 8, 4);
  const rim = new T.DirectionalLight(0xd5eaff, 1.6);
  rim.position.set(-6, 3, -4);
  stage.add(new T.HemisphereLight(0xe8f7ff, 0xfee4c9, 2.2), key, rim);
  const rgba = new Uint8Array(side * side * 4);
  canvas.width = canvas.height = side;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(side, side);
  let chosen: T.Object3D | undefined, copy: T.Object3D | undefined;
  const center = new T.Vector3();
  let radius = 1;
  function draw(model: T.Object3D, angle = 0.61, elevation = 0.38) {
    if (chosen !== model) {
      if (copy) stage.remove(copy);
      chosen = model;
      copy = model.clone();
      stage.add(copy);
      const box = new T.Box3().setFromObject(copy, true);
      box.getCenter(center);
      radius = Math.max(0.05, box.getSize(new T.Vector3()).length() / 2);
    }
    camera.position
      .set(
        Math.sin(angle) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(angle) * Math.cos(elevation),
      )
      .multiplyScalar(3 * radius)
      .add(center);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    const viewBounds = new T.Box3()
      .setFromObject(copy!, true)
      .applyMatrix4(camera.matrixWorldInverse);
    const span =
      Math.max(
        0.05,
        viewBounds.max.x,
        viewBounds.max.y,
        -viewBounds.min.x,
        -viewBounds.min.y,
      ) * 1.07;
    camera.top = camera.right = span;
    camera.bottom = camera.left = -span;
    camera.updateProjectionMatrix();
    const old = renderer.getRenderTarget(),
      face = renderer.getActiveCubeFace(),
      mip = renderer.getActiveMipmapLevel();
    const clear = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha();
    try {
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(stage, camera);
      renderer.readRenderTargetPixels(target, 0, 0, side, side, rgba);
    } finally {
      renderer.setRenderTarget(old, face, mip);
      renderer.setClearColor(clear, alpha);
    }
    const stride = 4 * side;
    for (let y = 0; y < side; y++)
      image.data.set(
        rgba.subarray(y * stride, (y + 1) * stride),
        (side - y - 1) * stride,
      );
    ctx.putImageData(image, 0, 0);
  }
  function dispose() {
    if (copy) stage.remove(copy);
    chosen = copy = undefined;
    target.dispose();
  }
  return { draw, dispose };
}

// Only locally staged CC0 files with a pinned digest may enter the viewer.
// Never resolve author-provided URLs through the network or pass previews to gameplay.
export function stagedPreview() {
  const cache = new Map<string, Promise<Blob>>();
  async function verified(pack: string, f: AssetFile) {
    if (
      !/^(nature|village)$/.test(pack) ||
      !/^[A-Za-z0-9_-]+\.(bin|png|gltf)$/.test(f.path)
    )
      throw Error("不安全的资源路径");
    const url = new URL(
      "./studio/asset-cache/" + pack + "/" + f.path,
      location.href,
    );
    const response = await fetch(url, {
      mode: "same-origin",
      redirect: "error",
    });
    if (!response.ok || !response.body) throw Error("没有本地候选模型");
    const reader = response.body.getReader();
    const bytes = new Uint8Array(f.bytes);
    let cursor = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (cursor + value.byteLength > bytes.byteLength) {
        await reader.cancel();
        throw Error("素材尺寸不符");
      }
      bytes.set(value, cursor);
      cursor += value.byteLength;
    }
    if (cursor !== f.bytes) throw Error("素材尺寸不符");
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (n) => n.toString(16).padStart(2, "0"),
    ).join("");
    if (hash !== f.sha256) throw Error("素材哈希不符");
    return new Blob([bytes], {
      type: f.path.endsWith(".png") ? "image/png" : "application/octet-stream",
    });
  }
  function read(pack: string, f: AssetFile) {
    const saved = cache.get(f.sha256);
    if (saved) return saved;
    const p = verified(pack, f).catch((error) => {
      cache.delete(f.sha256);
      throw error;
    });
    // Bound retained data in long editing sessions: reuse shared images, not each mesh.
    if (f.pixels) {
      if (cache.size >= 16) cache.delete(cache.keys().next().value!);
      cache.set(f.sha256, p);
    }
    return p;
  }
  async function open(a: Asset) {
    const [data, ...blobs] = await Promise.all(
      a.dependencies.map((f) => read(a.sourcePack, f)),
    );
    const urls = new Map(
      blobs.map((b, i) => [a.dependencies[i + 1].path, URL.createObjectURL(b)]),
    );
    try {
      const manager = new T.LoadingManager();
      manager.setURLModifier((uri) => {
        const approved = urls.get(uri);
        if (!approved) throw Error("未声明的依赖");
        return approved;
      });
      return (await new GLTFLoader(manager).parseAsync(await data.text(), ""))
        .scene;
    } finally {
      for (const u of urls.values()) URL.revokeObjectURL(u);
    }
  }
  return { open, clear: () => cache.clear() };
}

export function disposeCandidate(model: T.Object3D) {
  const textures = new Set<T.Texture>();
  const materials = new Set<T.Material>();
  model.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    node.geometry.dispose();
    for (const m of Array.isArray(node.material)
      ? node.material
      : [node.material])
      materials.add(m);
  });
  for (const m of materials) {
    for (const v of Object.values(m))
      if (v instanceof T.Texture) textures.add(v);
    m.dispose();
  }
  for (const t of textures) {
    t.dispose();
    t.image?.close?.();
  }
}
