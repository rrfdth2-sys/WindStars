// Input shaping only. Adventure still owns velocity and collision resolution.
export function gain(x: number, y: number, dead: number) {
  const radius = Math.hypot(x, y);
  if (radius <= dead) return 0;
  const u = Math.min(1, (radius - dead) / (1 - dead));
  return (u * (0.74 + 0.26 * u)) / radius;
}
export function followHeading(prior: number, aim: number, dt: number) {
  const a = aim - prior,
    step = dt * 9;
  return (
    prior +
    Math.max(-step, Math.min(step, Math.atan2(Math.sin(a), Math.cos(a))))
  );
}

export class StandardPad {
  x = 0;
  z = 0;
  look = 0;
  tilt = 0;
  run = false;
  up = false;
  private last = 0;
  private index = -1;
  private blocked = true;
  private rail = 0;
  constructor(
    private command: (s: string) => void,
    private train: (sign: number, pressed: boolean) => void,
  ) {}
  clear() {
    if (this.rail) this.train(this.rail, false);
    this.rail = this.last = this.x = this.z = this.look = this.tilt = 0;
    this.run = this.up = false;
    this.blocked = true;
  }
  sample(riding: boolean, lens: boolean, court = false) {
    let pads: (Gamepad | null)[] | undefined;
    // Some embedded WebViews deny gamepad permission to the document.
    try {
      pads = navigator.getGamepads?.();
    } catch {
      pads = undefined;
    }
    let pad: Gamepad | null = null;
    if (pads)
      for (const p of pads)
        if (p?.connected && p.mapping === "standard") {
          pad = p;
          break;
        }
    if (this.index !== (pad?.index ?? -1)) {
      if (this.last & 4) this.command("attackCancel");
      this.clear();
      this.index = pad?.index ?? -1;
    }
    if (!pad) return;
    const [x = 0, y = 0, a = 0, b = 0] = pad.axes;
    const k = gain(x, y, 0.17),
      turn = gain(a, b, 0.16);
    let keys = 0;
    for (let i = 0; i < Math.min(16, pad.buttons.length); i++)
      if (pad.buttons[i].pressed) keys |= 1 << i;
    if (this.blocked) {
      if (!keys && !k && !turn) this.blocked = false;
      return;
    }
    const rise = keys & ~this.last;
    this.look = a * turn;
    this.tilt = b * turn;
    this.x = riding ? 0 : x * k;
    this.z = riding ? 0 : -y * k;
    this.up = !riding && !!(keys & 1);
    this.run = !riding && !!(keys & 32);
    const sign = riding && !lens && Math.abs(y * k) > 0.45 ? -Math.sign(y) : 0;
    if (sign !== this.rail) {
      if (this.rail) this.train(this.rail, false);
      if (sign) this.train(sign, true);
      this.rail = sign;
    }
    if (!lens) {
      if (rise & 8) this.command("F");
      if (!riding) {
        // Only the practice build uses the extra shoulder bindings.
        if (court) {
          if (rise & (1 << 4)) this.command("E"); // LB
          if (rise & (1 << 7)) this.command("Q"); // RT
          if (rise & (1 << 6)) this.command("R"); // LT
        }
        if (rise & 1) this.command("jump");
        if (rise & 2) this.command("dodge");
        if (rise & 4) this.command("down");
        if (this.last & 4 && !(keys & 4)) this.command("up");
      }
    }
    this.last = keys;
  }
}
