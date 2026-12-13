// Non-spawnable records, kept separate from the 15 model names the runtime accepts.
// Materials describe slots in their parent file, not interchangeable shader programs.
import sources from "./e09-data.json" with { type: "json" };
import inspection from "./e09-inspection.json" with { type: "json" };

export const mediaKinds = {
  texture: "纹理",
  material: "材质",
  animation: "动画",
  audio: "音效",
  model: "核心模型",
  archive: "归档",
};
export const mediaStatus = {
  candidate: "候选",
  missing: "文件未找到",
  reference: "引用资料",
};
type Kind = keyof typeof mediaKinds;
type State = keyof typeof mediaStatus;
export type ResourceRecord = {
  id: string;
  title: string;
  kind: Kind;
  status: State;
  license: string;
  source: string;
  bytes?: number;
  sha256?: string;
  pixels?: number[];
  animations?: string[];
  materials?: string[];
  parentIds?: string[];
  durationDeclared?: number;
  tags?: string[];
};
export const issues = inspection.issues.slice();
function build() {
  const records = new Map<string, ResourceRecord>();
  function link(
    parent: string,
    id: string,
    kind: Kind,
    title: string,
    license: string,
    source: string,
    file?: { bytes: number; sha256: string; pixels?: number[] },
  ) {
    const row = records.get(id) ?? {
      id,
      kind,
      title,
      status: "reference" as const,
      license,
      source,
      parentIds: [] as string[],
      ...file,
    };
    if (!row.parentIds!.includes(parent)) row.parentIds!.push(parent);
    records.set(id, row);
  }
  for (const [pack, data] of Object.entries(sources)) {
    for (const m of data.models) {
      const parent = "qtn:" + pack + ":" + m.name;
      for (const material of m.materials)
        link(
          parent,
          "material:" + pack + ":" + material,
          "material",
          material,
          data.license,
          data.pin.url,
        );
      for (const path of m.dependencies) {
        const file = (
          data.files as Record<
            string,
            { bytes: number; sha256: string; pixels?: number[] }
          >
        )[path];
        if (file?.pixels)
          link(
            parent,
            "texture:" + pack + ":" + path,
            "texture",
            path,
            data.license,
            data.pin.url,
            file,
          );
      }
    }
  }
  for (const value of inspection.items) {
    const row = value as ResourceRecord;
    records.set(row.id, row);
    for (const name of row.animations ?? [])
      link(
        row.id,
        "clip:" + row.id + ":" + name,
        "animation",
        name,
        row.license,
        row.source,
      );
    for (const name of row.materials ?? [])
      link(
        row.id,
        "material:" + row.id + ":" + name,
        "material",
        name,
        row.license,
        row.source,
      );
  }
  return [...records.values()];
}
const media = build();
export function queryInventory(
  q: { text?: string; kind?: Kind; status?: State } = {},
): ResourceRecord[] {
  const words = (q.text ?? "")
    .trim()
    .toLowerCase()
    .split(/[\s,，]+/);
  return media.filter((a) => {
    const phrase = [
      a.id,
      a.title,
      a.kind,
      a.status,
      mediaKinds[a.kind],
      mediaStatus[a.status],
      a.license,
      a.source,
      ...(a.parentIds ?? []),
    ]
      .join(" ")
      .toLowerCase();
    return (
      (!q.kind || a.kind === q.kind) &&
      (!q.status || a.status === q.status) &&
      words.every((w) => phrase.includes(w))
    );
  });
}
