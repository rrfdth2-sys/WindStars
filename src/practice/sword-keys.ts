import * as T from "three";
import type { Adventure } from "../game";
import "./sword-keys.css";

// Camera-facing hollow sight in world space. Depth testing is intentional:
// the marker should not reveal a target on the far side of a wall.
function lockSight() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext("2d")!;
  pen.translate(64, 64);
  pen.lineJoin = "round";
  for (let i = 0; i < 4; i++) {
    pen.beginPath();
    pen.moveTo(-20, -32);
    pen.lineTo(0, -53);
    pen.lineTo(20, -32);
    pen.lineWidth = 11;
    pen.strokeStyle = "#0b385b";
    pen.stroke();
    pen.lineWidth = 6;
    pen.strokeStyle = "#ffe59a";
    pen.stroke();
    pen.rotate(Math.PI / 2);
  }
  pen.rotate(Math.PI / 4);
  pen.fillStyle = "#fff4bc";
  pen.fillRect(-9, -9, 18, 18);
  pen.lineWidth = 3;
  pen.strokeStyle = "#174563";
  pen.strokeRect(-9, -9, 18, 18);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mark = new T.Sprite(
    new T.SpriteMaterial({ map, depthWrite: false, toneMapped: false }),
  );
  mark.scale.setScalar(0.66);
  mark.visible = false;
  mark.name = "court-lock";
  return mark;
}

// Share the same button states and sight in both test modes. Never attach
// training geometry, practice HP or bounds to a real-world enemy.
export function swordKeys(game: Adventure) {
  const rise = document.getElementById("E")!,
    chase = document.getElementById("Q")!;
  const original = [rise, chase].map((button) => ({
    button,
    title: button.title,
    svg: button.querySelector("svg")!.innerHTML,
  }));
  document.body.classList.add("c03-sword");
  for (const [button, title, icon] of [
    [rise, "上挑", "M4 20Q16 20 19 4M12 9L19 3L22 12M5 16Q10 16 13 11"],
    [chase, "追斩", "M4 3L18 14L21 20L15 17ZM5 12L10 17M3 16L7 20M15 4L20 8"],
  ] as const) {
    button.title = title;
    button.setAttribute("aria-label", title);
    button.querySelector("svg")!.innerHTML = '<path d="' + icon + '"/>';
    const label = document.createElement("span");
    label.textContent = title;
    button.append(label);
  }
  const stages = document.createElement("div");
  stages.id = "chain-steps";
  stages.setAttribute("aria-hidden", "true");
  stages.innerHTML = "<i></i><i></i><i></i>";
  chase.append(stages);
  const lock = lockSight();
  game.foes[0].root.parent!.add(lock);
  const next = chase.querySelector("span")!;
  const icon = chase.querySelector("path")!;
  const airIcon = icon.getAttribute("d")!;
  const driveIcon = "M2 6L8 12L2 18M8 6L14 12L8 18M14 6L21 12L14 18";
  const stabIcon = "M2 12H22L15 8V16L22 12M4 7L9 12L4 17";
  const names = ["追斩", "反挑", "回旋", "下劈"];
  const dropIcon = "M6 5L12 11L18 5M6 12L12 18L18 12M4 21H20";

  function reset() {
    lock.visible = false;
    chase.classList.remove("available", "queued", "follow-up");
    rise.classList.remove("queued");
  }
  return {
    reset,
    destroy() {
      reset();
      lock.removeFromParent();
      lock.material.map?.dispose();
      lock.material.dispose();
      stages.remove();
      chase.style.removeProperty("--link");
      for (const { button, title, svg } of original) {
        button.title = title;
        button.setAttribute("aria-label", title);
        button.querySelector("svg")!.innerHTML = svg;
        button.querySelector("span")?.remove();
      }
      document.body.classList.remove("c03-sword");
    },
    sight(lastLockHit = -Infinity) {
      const target = game.assist.target;
      lock.visible = !!target?.visible;
      if (lock.visible && target) {
        lock.position.copy(target.position);
        const pulse = Math.max(0, 1 - (game.time - lastLockHit) / 0.19);
        lock.position.y += 1.24 + 0.035 * Math.sin(game.time * 4);
        lock.scale.setScalar(0.66 + 0.18 * pulse * pulse);
      }
      if (game.canThrust)
        chase.style.setProperty("--link", game.thrustRemaining + "turn");
    },
    tick(braced: boolean) {
      const aerial = game.airButton && !braced;
      const ready = aerial ? game.canChase : game.canThrust;
      const title = aerial
        ? game.lowFinish
          ? "下劈"
          : names[game.airIndex]
        : ready
          ? "直刺"
          : "突进";
      const buffered = game.queue.some(
        (r) => r.code === (aerial ? "Q" : "drive"),
      );
      if (chase.classList.contains("queued") !== buffered)
        chase.classList.toggle("queued", buffered);
      const lifting = game.queue.some((r) => r.code === "E");
      if (rise.classList.contains("queued") !== lifting)
        rise.classList.toggle("queued", lifting);
      const changed = chase.title !== title;
      if (changed) {
        next.textContent = chase.title = title;
        chase.setAttribute("aria-label", title);
        chase.classList.toggle("follow-up", title === "直刺");
        icon.setAttribute(
          "d",
          title === "下劈"
            ? dropIcon
            : aerial
              ? airIcon
              : ready
                ? stabIcon
                : driveIcon,
        );
        stages.style.display = aerial ? "flex" : "none";
      }
      if (stages.dataset.used !== String(game.airIndex)) {
        stages.dataset.used = String(game.airIndex);

        Array.from(stages.children).forEach((pip, i) =>
          pip.classList.toggle("used", i < game.airIndex),
        );
      }
      if (chase.classList.contains("available") !== ready)
        chase.classList.toggle("available", ready);
      return changed;
    },
  };
}
