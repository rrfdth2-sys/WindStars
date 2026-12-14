// Test-only, bounded input replay; never persist coordinates as executable
// teleport targets, motor commands, claimed locks, or Rapier handles.
// No migration to/from SaveBook. Ignore this slot unless in the explicit lab.
import { design } from "./m01c-rider.mjs";
export const slot = "windstars.dev.m01c.dock.v1";
const version = "windstars.m01c.park.v1",
  maxTicks = 3600,
  maxEvents = 128;
const actions = new Set([
  "board",
  "exit",
  "drive",
  "auto",
  "service",
  "power",
  "neutral",
  "reverse",
  "emergency",
]);
const check = (ok, id) => {
  if (!ok) throw Error(id);
};
const payload = (s) => ({
  station: s.station,
  role: s.role,
  phase: s.row?.phase,
  positionM: s.s,
  seatId: design.seatId,
  standId: design.platformId,
  gear: s.detents.gear[1] ? -1 : 1,
});
const eligible = (s) =>
  s.parked &&
  s.row &&
  !s.emergency &&
  !s.automatic &&
  !s.row.gFault &&
  !s.row.unintended &&
  !s.power &&
  s.service &&
  s.detents.power[0] &&
  s.detents.brake[1] &&
  s.rest === 12 &&
  s.support === 4 &&
  s.sensor &&
  !s.kcc &&
  ["seated", "driving"].includes(s.role) &&
  ((!s.reverse && s.row.phase === "outbound" && s.detents.gear[0]) ||
    (s.reverse && s.row.phase === "returned" && s.detents.gear[1]) ||
    (s.reverse &&
      s.row.phase === "returning" &&
      s.detents.gear[1] &&
      s.station === "p-approach-marker"));
export function verify(record, pin) {
  check(record?.schema === version && record?.build === pin, "PIN");
  check(
    Number.isSafeInteger(record.ticks) &&
      record.ticks >= 12 &&
      record.ticks <= maxTicks,
    "DURATION",
  );
  check(
    Array.isArray(record.changes) &&
      record.changes.length > 0 &&
      record.changes.length <= maxEvents,
    "CHANGES",
  );
  let previous = -1;
  for (const change of record.changes) {
    check(Array.isArray(change) && change.length === 3, "EVENT");
    const [t, axis, ids] = change;
    check(
      Number.isSafeInteger(t) &&
        t > previous &&
        t < record.ticks &&
        [-1, 0, 1].includes(axis) &&
        Array.isArray(ids) &&
        ids.length <= 8 &&
        ids.every((id) => actions.has(id)),
      "INPUT",
    );
    previous = t;
  }
  const p = record.dock;
  check(
    ["p-dispatch-marker", "p-approach-marker"].includes(p?.station) &&
      p.seatId === design.seatId &&
      p.standId === design.platformId &&
      ["seated", "driving"].includes(p.role) &&
      [1, -1].includes(p.gear) &&
      ["outbound", "returning", "returned"].includes(p.phase) &&
      Number.isFinite(p.positionM) &&
      Math.abs(
        p.positionM - (p.station === "p-dispatch-marker" ? 2.55 : 7.5),
      ) <= 0.05,
    "DOCK",
  );
}

function replay(record, run) {
  let next = 0,
    axis = 0;
  for (let t = 0; t < record.ticks; t++) {
    const event = record.changes[next];
    if (event?.[0] === t) {
      axis = event[1];
      for (const id of event[2]) run.enqueue(id);
      next++;
    }
    run.tick(axis);
    const s = run.status();
    check(
      !s.emergency &&
        !s.row.gFault &&
        !s.row.unintended &&
        s.support === 4 &&
        s.impulses.every((f) => f > 0),
      "EVIDENCE",
    );
  }
  const current = run.status();
  check(eligible(current), "NOT_PARKED");
  const actual = payload(current);
  for (const k of Object.keys(actual)) {
    check(
      k === "positionM"
        ? Math.abs(actual[k] - record.dock[k]) <= 0.001
        : actual[k] === record.dock[k],
      "MISMATCH",
    );
  }
  return axis;
}

export function dockJournal(make, pin) {
  let sim = make(),
    ticks = 0,
    axis = 0,
    changes = [],
    pending = [],
    state = "FRESH",
    replayedTicks = 0;
  let invalid = false;
  try {
    const raw = localStorage.getItem(slot);
    if (raw !== null) {
      check(raw.length < 16384, "OVERSIZE");
      const record = JSON.parse(raw);
      verify(record, pin);
      const start = performance.now();
      axis = replay(record, sim.rider);
      ticks = record.ticks;
      changes = record.changes;
      replayedTicks = ticks;
      state = "RESTORED";
      sim.replayMs = performance.now() - start;
    }
  } catch (error) {
    state =
      "REJECTED_" +
      (error instanceof SyntaxError
        ? "JSON"
        : String(error?.message).slice(0, 36));
    // A failed replay is never turned into a live session. Drop its temporary
    // world and meshes, then open an untouched fixture, not a partial state.
    if (sim.rider.status().row !== null) {
      sim.rig.a.group.removeFromParent();
      sim.rig.a.group.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      sim.rig.a.w.free();
      sim = make();
    }
  }
  const { rider, rig } = sim;
  return {
    rig,
    rider: {
      ...rider,
      enqueue(id) {
        if (id === "emergency") pending = [];
        if (pending.length < 8) pending.push(id);
        rider.enqueue(id);
      },
      tick(input) {
        if (!invalid && (input !== axis || pending.length)) {
          if (changes.length >= maxEvents) invalid = true;
          else changes.push([ticks, input, pending]);
        }
        axis = input;
        pending = [];
        ticks++;
        rider.tick(input);
      },
      bookmark() {
        const s = rider.status();
        if (!eligible(s) || pending.length) return (state = "REFUSED");
        if (invalid || ticks > maxTicks) return (state = "LIMIT");
        try {
          const record = {
            schema: version,
            build: pin,
            dock: payload(s),
            ticks,
            changes,
          };
          verify(record, pin);
          const text = JSON.stringify(record);
          check(text.length < 16384, "OVERSIZE");
          localStorage.setItem(slot, text);
          return (state = "SAVED");
        } catch {
          return (state = "WRITE_FAILED");
        }
      },
      clear() {
        try {
          localStorage.removeItem(slot);
          return (state = "CLEARED");
        } catch {
          return (state = "WRITE_FAILED");
        }
      },
      status: () => ({
        ...rider.status(),
        checkpoint: state,
        replayedTicks,
        replayMs: sim.replayMs,
      }),
    },
  };
}
