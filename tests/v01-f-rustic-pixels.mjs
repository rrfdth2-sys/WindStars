// Isolated decoder/renderer A/B. Uses the genuine pinned visuals, not a game
// or device performance test. The production WebGL lanes run separately.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { chromium } from "playwright";

const source = JSON.parse(fs.readFileSync("studio/forge/rustic-probe.json"));
const files = source.rows.map((row) => {
  const data = fs.readFileSync(
    ".studio-build/v01b-private/" + row.id + "_lod0.glb",
  );
  assert.equal(createHash("sha256").update(data).digest("hex"), row.lod0Sha);
  return data.toString("base64");
});
const bundle = await build({
  stdin: {
    contents: `import * as T from "three";
    import {Resources} from "./src/assets";
    import {hash} from "./src/core/protocol";
    import {leaseRusticPixels} from "./studio/forge/rustic-pixels";
    window.fixture={T,Resources,hash,leaseRusticPixels};`,
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  target: "es2022",
  format: "iife",
  platform: "browser",
  define: { "import.meta.env.DEV": "false" },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.route("**/*", (r) =>
    r.request().url() === "https://fixture.test/"
      ? r.fulfill({
          body: "<!doctype html><title>isolated loader test</title>",
          contentType: "text/html",
        })
      : r.abort(),
  );
  await page.goto("https://fixture.test/");
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const proof = await page.evaluate(async (encoded) => {
    const { T, Resources, hash, leaseRusticPixels } = window.fixture;
    const require = (test, msg) => {
      if (!test) throw Error(msg);
    };
    const inputs = encoded.map((v) =>
      Uint8Array.from(atob(v), (c) => c.charCodeAt(0)),
    );
    const renderer = new T.WebGLRenderer({ antialias: false });
    const w = 640,
      h = 360;
    renderer.setSize(w, h);
    const gl = renderer.getContext();
    const views = async (scene) => {
      const camera = new T.PerspectiveCamera(42, w / h, 0.1, 100);
      const results = [];
      for (const [x, y, z] of [
        [3, 7, 17],
        [-6, 4, -16],
      ]) {
        camera.position.set(x, y, z);
        camera.lookAt(0, 1, 0);
        renderer.render(scene, camera);
        const data = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
        let visible = 0;
        for (let k = 0; k < data.length; k += 4)
          if (data[k] || data[k + 1] || data[k + 2]) visible++;
        require(!gl.isContextLost() &&
          gl.getError() === gl.NO_ERROR &&
          visible > 5000, "invalid view");
        results.push({
          sha256: await hash(data),
          visible,
          draws: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
        });
      }
      return results;
    };
    async function load(scene, index, share) {
      const res = new Resources(),
        lease = share ? leaseRusticPixels(scene, res.gltf) : null;
      const model = await res.gltf.parseAsync(inputs[index].slice().buffer, "");
      const tree = model.scene,
        tex = new Set(),
        pieces = new Set();
      tree.position.x = index === 0 ? -3.85 : 3.85;
      tree.traverse((o) => {
        if (!o.isMesh) return;
        pieces.add(o.geometry);
        for (const mat of [o.material].flat()) {
          pieces.add(mat);
          for (const t of Object.values(mat))
            if (t instanceof T.Texture) tex.add(t);
        }
      });
      require(tex.size === (index === 0 ? 6 : 5), "incomplete texture set");
      for (const t of tex)
        require(!share || lease.owns(t.image), "image owner");
      scene.add(tree);
      return {
        tex: [...tex],
        release() {
          tree.removeFromParent();
          for (const item of pieces) item.dispose();
          for (const t of tex) {
            t.dispose();
            if (!share) t.image.close();
          }
          lease?.release();
        },
        stale: () => lease?.release(),
      };
    }
    async function compare(share) {
      const scene = new T.Scene();
      scene.add(new T.HemisphereLight(0xffffdd, 0xbad0ee, 2.8));
      const [loft, home] = await Promise.all([
        load(scene, 0, share),
        load(scene, 1, share),
      ]);
      const wrappers = [...loft.tex, ...home.tex];
      const src = new Set(wrappers.map((t) => t.source));
      const bitmaps = new Set(wrappers.map((t) => t.image));
      const result = {
        textures: new Set(wrappers).size,
        sources: src.size,
        images: bitmaps.size,
        both: await views(scene),
        residentTextures: renderer.info.memory.textures,
      };
      const prefix = loft.tex.find((t) => t.name === "wood_dark");
      const other = home.tex.find((t) => t.name === "wood_dark");
      require(prefix &&
        other &&
        prefix !== other &&
        (prefix.source === other.source) === share, "texture alias");
      const sx = other.repeat.x;
      prefix.repeat.x += 1;
      require(other.repeat.x === sx, "transform alias");
      loft.release();
      await Promise.resolve();
      require(home.tex.every((t) => t.image.width === 128), "premature close");
      result.survivor = await views(scene);
      result.survivorTextures = renderer.info.memory.textures;
      home.release();
      await Promise.resolve();
      result.afterRelease = renderer.info.memory.textures;
      require([...bitmaps].every((b) => b.width === 0), "missing close");
      if (share) {
        const fresh = await load(scene, 1, true);
        loft.stale();
        home.stale();
        await Promise.resolve();
        require(fresh.tex.every(
          (t) => !bitmaps.has(t.image) && t.image.width > 0,
        ), "stale release");
        const foreign = await load(new T.Scene(), 1, true);
        require(fresh.tex.every(
          (t) => !foreign.tex.some((f) => f.image === t.image),
        ), "foreign scene");
        foreign.release();
        await Promise.resolve();
        require(fresh.tex.every((t) => t.image.width > 0), "foreign release");
        fresh.release();
        await Promise.resolve();
        require(fresh.tex.every(
          (t) => t.image.width === 0,
        ), "second generation leak");
      }
      return result;
    }
    const control = await compare(false),
      trial = await compare(true);
    let foreignCache = false;
    T.Cache.enabled = true;
    try {
      leaseRusticPixels(new T.Scene(), new Resources().gltf);
    } catch (e) {
      foreignCache = String(e).includes("foreign ownership");
    } finally {
      T.Cache.enabled = false;
    }
    // Abort while the first native decode is outstanding. No new decode is
    // injected: observe and synchronously retire the lease before it resolves.
    const res = new Resources(),
      lease = leaseRusticPixels(new T.Scene(), res.gltf);
    const native = globalThis.createImageBitmap,
      pending = [];
    let refused = false;
    globalThis.createImageBitmap = function (...args) {
      const p = native.apply(this, args);
      pending.push(p);
      lease.release();
      return p;
    };
    try {
      await res.gltf.parseAsync(inputs[0].slice().buffer, "");
    } catch (e) {
      refused = String(e).includes("retired cottage image owner");
    } finally {
      globalThis.createImageBitmap = native;
    }
    const retired = await Promise.all(pending);
    // Await the original loader's promise chain, including disposal.
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r)),
    );
    require(refused &&
      retired.length &&
      retired.every((b) => b.width === 0), "late decode left open");
    // GLTFLoader can fulfil a corrupt texture with null. A missing bitmap
    // must fail the whole mount instead of producing an untextured home.
    let rejected = false,
      attempts = 0;
    const invalid = new Resources(),
      invalidLease = leaseRusticPixels(new T.Scene(), invalid.gltf);
    const siblings = [],
      failure = Promise.withResolvers();
    const abort = setTimeout(
      () => failure.reject(Error("not all five loads started")),
      10000,
    );
    globalThis.createImageBitmap = function (...args) {
      if (!attempts++) return failure.promise;
      const p = native.apply(this, args);
      siblings.push(p);
      if (attempts === 5) failure.reject(Error("isolated forced decode error"));
      return p;
    };
    try {
      await invalid.gltf.parseAsync(inputs[1].slice().buffer, "");
    } catch (e) {
      rejected = String(e).includes("cottage image decode failed");
    } finally {
      globalThis.createImageBitmap = native;
      clearTimeout(abort);
      invalidLease.release();
    }
    const survived = await Promise.all(siblings);
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r)),
    );
    require(rejected &&
      survived.length === 4 &&
      survived.every((b) => b.width === 0), "null or late decode not rejected");

    // The ordinary Three image-element branch remains intact if the native
    // bitmap decoder is unavailable. In this case the lease owns no bitmaps.
    const legacy = new Resources(),
      fallback = leaseRusticPixels(new T.Scene(), legacy.gltf);
    globalThis.createImageBitmap = undefined;
    const images = new Set();
    try {
      const model = await legacy.gltf.parseAsync(inputs[1].slice().buffer, "");
      model.scene.traverse((o) => {
        if (!o.isMesh) return;
        for (const m of [o.material].flat()) {
          for (const t of Object.values(m)) {
            if (t instanceof T.Texture) {
              images.add(t.image);
              t.dispose();
            }
          }
          m.dispose();
        }
        o.geometry.dispose();
      });
    } finally {
      globalThis.createImageBitmap = native;
      fallback.release();
    }
    require(images.size === 5 &&
      [...images].every(
        (img) =>
          img instanceof HTMLImageElement &&
          img.naturalWidth === 128 &&
          !fallback.owns(img),
      ), "image-element fallback");
    renderer.dispose();
    return {
      three: T.REVISION,
      control,
      trial,
      foreignCache,
      refused,
      lateDecodesClosed: retired.length,
      decodeFailureRejected: rejected,
      failedSiblingsClosed: survived.length,
      fallbackImages: images.size,
    };
  }, files);
  assert.deepEqual(errors, []);
  assert.deepEqual(proof.control.both, proof.trial.both);
  assert.deepEqual(proof.control.survivor, proof.trial.survivor);
  for (const key of ["control", "trial"]) {
    const row = proof[key],
      expected = key === "control" ? 11 : 7;
    assert.equal(row.textures, 11);
    for (const prop of ["sources", "images", "residentTextures"])
      assert.equal(row[prop], expected, prop);
    assert.equal(row.survivorTextures, 5);
    assert.equal(row.afterRelease, 0);
  }
  assert(proof.foreignCache && proof.refused && proof.lateDecodesClosed > 0);
  console.log(
    JSON.stringify(
      {
        schema: "windstars.v01-f.rustic-share/1",
        visuals: source.rows.map((r) => r.lod0Sha),
        browser: browser.version(),
        scope:
          "Two native GLTF decoders, offscreen WebGL2 / SwiftShader fixture; exact per-view RGBA comparison, no whole-game memory or timing claims",
        ...proof,
        status: "PASS isolated only",
        admission: "HOLD",
        android: "NOT RUN",
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
