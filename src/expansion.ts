import * as T from "three";
import { group, mesh, cyl, glow } from "./art";
import { library, questKey, type Isle } from "./content";
import type { Physics } from "./physics";

export async function mount(
  scene: T.Scene,
  phys: Physics,
  hall: T.Group,
  warp: (a: Isle) => void,
  toast: (s: string) => void,
) {
  const ui = document.getElementById("expansions")!,
    status = document.getElementById("packStatus")!;
  const ticks: ((v: T.Vector3) => void)[] = [];
  const lib = await library().catch(() => null);
  if (!lib) {
    status.textContent = "扩展数据异常，仅加载永久地图";
    return () => {};
  }
  const input = document.getElementById("packFile") as HTMLInputElement;
  const error = (e: unknown) => {
    status.textContent = "操作失败 · " + String(e).slice(0, 80);
  };
  input.onchange = async () => {
    const f = input.files?.[0];
    if (!f) return;
    try {
      await lib.install(f);
      location.reload();
    } catch (e) {
      error(e);
      input.value = "";
    }
  };
  function button(text: string, fn: () => void) {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = fn;
    ui.append(b);
    return b;
  }
  for (const pack of lib.packs) {
    const title = document.createElement("p");
    title.textContent = pack.name + " · v" + pack.revision;
    ui.append(title);
    button(pack.revision === 1 ? "卸载" : "回滚上一版", () => {
      try {
        lib.rollback(pack.id);
        location.reload();
      } catch (e) {
        error(e);
      }
    });
    for (const [i, a] of pack.isles.entries()) {
      const { x, y, z, r } = a,
        root = group(scene, x, y, z);
      root.name = pack.id + "/" + a.id;
      cyl(root, 0x607289, 0, -1, 0, r, r * 0.82, 1.9, 64);
      cyl(root, 0x90bb7c, 0, -0.1, 0, r, r, 0.2, 64);
      phys.disc(x, y - 1, z, r, 1);
      const gold = new T.MeshBasicMaterial({ color: 0xffda84 });
      for (const radius of [r - 0.65, r - 0.92, 2.2])
        mesh(
          root,
          new T.TorusGeometry(radius, 0.045, 5, 80),
          gold,
          0,
          0.055,
          0,
        ).rotation.x = Math.PI / 2;
      for (let j = 0; j < 18; j++) {
        let t = (j * Math.PI) / 9,
          h = 3 + Math.sin(15 * t) ** 2 * 4;
        cyl(
          root,
          j % 2 ? 0x435066 : 0x52637b,
          Math.sin(t) * r * 0.61,
          -1 - h / 2,
          Math.cos(t) * r * 0.61,
          r * 0.31,
          0.09,
          h,
          6,
        );
      }
      if (a.hall) {
        const m = hall.clone();
        m.position.z = -r * 0.5;
        m.scale.setScalar(0.63);
        root.add(m);
        phys.box(x, y + 3, z - r * 0.5, 4.6, 6, 4.6);
      }
      const key = questKey(pack.id, a.id);
      const gem = group(root, 0, 1.35, 0);
      mesh(
        gem,
        new T.OctahedronGeometry(0.52),
        new T.MeshBasicMaterial({ color: 0x8fffff }),
      ).scale.y = 1.7;
      glow(gem, 0, 0, 0, 3, 0x62ffff);
      gem.visible = localStorage.getItem(key) !== "lit";
      const label = () =>
        "前往 " + (i + 1) + (gem.visible ? " · 靠近星核" : " · 已点亮");
      const b = button(label(), () => warp(a));
      ticks.push((p) => {
        if (!gem.visible) return;
        gem.rotation.y += 0.022;
        if (Math.hypot(p.x - x, p.z - z, p.y - y) < 1.8) {
          try {
            localStorage.setItem(key, "lit");
          } catch {
            toast("无法保存星核进度");
            return;
          }
          gem.visible = false;
          b.textContent = label();
          toast(pack.name + " · 星核已点亮");
        }
      });
    }
  }
  return (v: T.Vector3) => ticks.forEach((tick) => tick(v));
}
