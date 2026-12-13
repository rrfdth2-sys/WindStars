import { compile, type Project, type Area, type Placement } from "./compile";
type List =
  "strokes" | "templates" | "objects" | "structures" | "features" | "ways";
type Action =
  | { op: "add"; list: List; value: Area[List][number] }
  | { op: "regenerate"; id: string }
  | {
      op: "lock" | "unlock" | "delete" | "move";
      ids: string[];
      dx?: number;
      dz?: number;
    };
export function edit(project: Project, area: string, actions: Action[]) {
  if (!Array.isArray(actions) || !actions.length || actions.length > 100)
    throw Error("需要 1–100 个操作");
  const draft = structuredClone(project),
    a = draft.areas.find((x) => x.id === area);
  if (!a) throw Error("未知区域");
  for (const act of actions) {
    if (act.op === "add") {
      if (
        ![
          "strokes",
          "templates",
          "objects",
          "structures",
          "features",
          "ways",
        ].includes(act.list)
      )
        throw Error("未知对象列表");
      (a[act.list] as unknown[]).push(structuredClone(act.value));
    } else if (act.op === "regenerate") {
      const t = a.templates.find((x) => x.id === act.id);
      if (!t) throw Error("请选择生成器");
      t.seed = ((t.seed ?? a.seed) + 1) >>> 0;
    } else {
      if (
        !["lock", "unlock", "move", "delete"].includes(act.op) ||
        !Array.isArray(act.ids) ||
        !act.ids.length
      )
        throw Error("请选择模型");
      const { selected, terrain } =
        compile(draft).results[draft.areas.indexOf(a)];
      for (const id of new Set(act.ids)) {
        const item = selected.find((o) => o.id === id);
        if (!item) throw Error("未知模型 " + id);
        if (item.lock && act.op !== "unlock") throw Error("请先解锁 " + id);
        const { source, triangles, ...base } = item;
        const o: Placement = structuredClone(base);
        a.objects = a.objects.filter((x) => x.id !== id);
        if (act.op === "delete") {
          a.removed.push(id);
          continue;
        }
        if (act.op === "move") {
          if (!Number.isFinite(act.dx) || !Number.isFinite(act.dz))
            throw Error("无效偏移");
          o.at[0] += act.dx!;
          o.at[2] += act.dz!;
          if (o.at[3] === "L0") o.at[1] = terrain.y(o.at[0], o.at[2]);
        } else o.lock = act.op === "lock";
        a.objects.push(o);
      }
    }
  }
  return compile(draft).project;
}
