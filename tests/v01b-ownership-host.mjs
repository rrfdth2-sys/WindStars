import * as T from "three";
export async function auditDwellingRelease() {
  const { homesOf, mountRusticLots, unmountRusticLots } =
    await import("/studio/forge/rustic-lots.ts");
  const { mountDwelling } = await import("/studio/forge/rustic-probe.ts");
  const { height } = await import("/src/land.ts");
  const { check } = await import("/src/core/protocol.ts");
  // The dependency instance must match scene constructors.
  check(T && debug.scene instanceof T.Scene, "wrong Three instance");
  const { p, scene, phys, world, renderer } = debug;
  const count = () => phys.world.colliders.len();
  const resources = (root) => {
    const parts = new Set(),
      images = new Set(),
      textures = new Set();
    root.traverse((o) => {
      if (!o.isMesh) return;
      parts.add(o.geometry);
      for (const material of [o.material].flat()) {
        parts.add(material);
        for (const field of Object.values(material)) {
          if (!field?.isTexture) continue;
          parts.add(field);
          textures.add(field);
          if (field.source.data instanceof ImageBitmap)
            images.add(field.source.data);
        }
      }
    });
    return { parts, images, textures };
  };
  const observe = (parts) => {
    const map = new Map();
    for (const part of parts) {
      map.set(part, 0);
      part.addEventListener("dispose", () => map.set(part, map.get(part) + 1));
    }
    return () => ({
      n: map.size,
      missed: [...map.values()].filter((x) => !x).length,
      extra: [...map.values()].reduce((n, k) => n + Math.max(0, k - 1), 0),
    });
  };
  const open = (images) =>
    [...images].filter((im) => im.width && im.height).length;
  const guarded = () =>
    localStorage.getItem("windstars.save.2") === "ownership-control";
  const view = () => {
    for (let i = 0; i < 6; i++) debug.simulate(1 / 60);
    window.tick(performance.now());
    check(phys.grounded && guarded(), "host or storage changed");
    return { ...renderer.info.memory, frame: renderer.info.render.frame };
  };
  const warm = view();
  const home = homesOf(world).find((m) => m.plot.id === "cw-home"),
    id = home.probe.id;
  const parts = await Promise.all(
    ["lod0", "col"].map(async (kind) => {
      const r = await fetch(
        "/.studio-build/v01b-private/" + id + "_" + kind + ".glb",
      );
      check(r.ok, "asset not present");
      return new Uint8Array(await r.arrayBuffer());
    }),
  );
  // An unsupported foundation AFTER decoding must also relinquish the images.
  const original = window.createImageBitmap,
    rejected = [];
  const isolated = new T.Scene(),
    prior = count();
  const origin = home.probe.root.position.clone();
  origin.y += 5;
  let message = "";
  try {
    window.createImageBitmap = async function (...args) {
      const image = await original.apply(window, args);
      rejected.push(image);
      return image;
    };
    await mountDwelling(
      isolated,
      phys,
      id,
      origin,
      (home.plot.yaw * Math.PI) / 180,
      ...parts,
      height,
    );
  } catch (e) {
    message = String(e.message);
  } finally {
    window.createImageBitmap = original;
  }
  check(
    message.includes("foundation unsupported") &&
      rejected.length > 0 &&
      count() === prior &&
      !isolated.children.length,
    "wrong rejection: " + message,
  );
  const invalid = {
    message,
    decoded: rejected.length,
    openAfter: open(rejected),
    colliderDifference: count() - prior,
  };
  for (const image of rejected) if (image.width) image.close();
  let previous;
  const rounds = [];
  for (let round = 0; round < 3; round++) {
    const release =
      round === 0
        ? () => unmountRusticLots(world)
        : await mountRusticLots(scene, phys, world);
    const render = view(),
      homes = homesOf(world),
      n = count();
    check(
      homes?.length === 2 && homes.every((h) => h.probe.root.parent === scene),
      "missing home",
    );
    const owned = homes.map((h) => resources(h.probe.root));
    const bitmaps = owned.flatMap((set) => [...set.images]);
    const ownedParts = new Set(owned.flatMap((s) => [...s.parts]));
    const assigned = observe(ownedParts);
    check(
      new Set(bitmaps).size === bitmaps.length && open(bitmaps) === 11,
      "private image ownership mismatch",
    );
    const active = owned.map((share) => ({
      images: share.images.size,
      textures: share.textures.size,
      uploaded: [...share.textures].filter(
        (t) => renderer.properties.get(t).__webglTexture,
      ).length,
    }));
    // Caller-owned child: B never received permission to dispose it.
    const canvas = document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 2;
    const bitmap = await createImageBitmap(canvas);
    const other = new T.Mesh(
      new T.BoxGeometry(0.02, 0.03, 0.04),
      new T.MeshBasicMaterial({ map: new T.Texture(bitmap) }),
    );
    const foreign = resources(other),
      guest = observe(foreign.parts);
    homes[0].probe.root.add(other);
    release();
    release();
    const removed = n - count();
    check(removed === 76 && !homesOf(world), "residual lot or collider");
    const dangling = open(bitmaps),
      dropped = assigned(),
      untouched = guest();
    const status = {
      round,
      render,
      active,
      removed,
      openAfter: dangling,
      disposal: dropped,
      foreignPartDisposals: untouched.n - untouched.missed + untouched.extra,
      foreignStillOpen: bitmap.width === 2 && bitmap.height === 2,
    };
    const retained = resources(scene);
    check(
      !bitmaps.some((b) => retained.images.has(b)),
      "image shared with survivor",
    );
    check(
      ![...ownedParts].some((o) => retained.parts.has(o)),
      "geometry shared with survivor",
    );
    other.removeFromParent();
    for (const thing of foreign.parts) thing.dispose();
    bitmap.close();
    for (const image of bitmaps) if (image.width) image.close();
    status.released = view();
    rounds.push(status);
    if (round === 1) previous = release;
  }
  // Retired cleanup callbacks must not tear down a different generation.
  const fresh = await mountRusticLots(scene, phys, world),
    owners = homesOf(world),
    total = count();
  let staleError = null;
  try {
    previous();
  } catch (e) {
    staleError = String(e.message).slice(0, 120);
  }
  const staleProtected =
    !staleError && homesOf(world) === owners && count() === total;
  if (staleProtected) fresh();
  return {
    warm,
    invalid,
    rounds,
    staleProtected,
    staleError,
    slot: guarded(),
    cache: T.Cache.enabled,
  };
}
