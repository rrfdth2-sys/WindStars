import {cells} from "../../src/cartography/cells";
import { sculptExisting } from "../../src/cartography/regional-rock";
import { westSection } from "../../src/cartography/west-sweep";
import {westProfile,westWidth} from "../../src/cartography/west-cuts";
import {mineX} from "../../src/world/strata";
import type { Built } from "./compile";
import { within, indexOf } from "../../src/cartography/region";
import { isBridge } from "../../src/cartography/paths";
const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
export function previewSvg(b: Built, n = 0) {
  const result = b.results[n],
    { district: d, terrain: t } = result;
  const [left, top, right, bottom] = d.field.bounds;
  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="850" viewBox="' +
      [left - 6, top - 15, right - left + 12, bottom - top + 25].join(" ") +
      '">',
    '<rect x="' +
      (left - 6) +
      '" y="' +
      (top - 15) +
      '" width="' +
      (right - left + 12) +
      '" height="' +
      (bottom - top + 25) +
      '" fill="#132b39"/>',
    '<g font-family="system-ui,sans-serif"><text fill="#fce4b1" x="' +
      left +
      '" y="' +
      (top - 5) +
      '" font-size="4.1">' +
      esc(d.title) +
      " · " +
      esc(d.id) +
      "</text>",
  ];
  const step = Math.max(1, Math.ceil((right - left) / 100));
  for (let z = top; z < bottom; z += step)
    for (let x = left; x < right; x += step) {
      const y = t.y(x, z),
        shade = Math.round(
          Math.max(
            20,
            Math.min(76, 44 + y * 0.53 + (t.y(x + 1, z + 1) - y) * 4),
          ),
        );
      out.push(
        '<rect x="' +
          x +
          '" y="' +
          z +
          '" width="' +
          step +
          '" height="' +
          step +
          '" fill="' +
          (y < 0
            ? "#3489aa"
            : "hsl(" + (y > 22 ? 159 : 117) + " 24% " + shade + "%)") +
          '"/>',
      );
    }
  if(d.caveStudy){
    const palette={mine:"#906a50",crystal:"#2f8294",abandoned:"#9d5840",ruins:"#4e7092"};
    for(const bed of d.caveStudy.beds){
      const path=Array.from(cells.values()).filter(c=>c.id===bed.target).map(c=>"M"+c.x+" "+c.z+"h1v1h-1Z").join(" ");
      out.push('<path fill="'+palette[bed.preset]+'" d="'+path+'"><title>'+esc(bed.target)+'</title></path>');
    }
    for(const c of d.caveStudy.west??[]) {
      const p=westProfile(c)!;
      const a=westWidth(p,c.from), b=westWidth(p,c.to);
      const polygon=[[mineX-a,-c.from],[mineX-b,-c.to],[mineX+b,-c.to],[mineX+a,-c.from]].map(p=>p.join(",")).join(" ");
      out.push('<polygon fill="'+(c.profile==="karst"?"#3b8a96":"#98613f")+'" stroke="#dad2ac" stroke-width=".14" points="'+polygon+'"><title>'+esc(c.id+" · 原地面保护")+'</title></polygon>');
    }
    for(const c of d.caveStudy.westBands??[]){
      const count=Math.ceil((c.to-c.from)/1.25),L:number[][]=[],R:number[][]=[];
      for(let i=0;i<=count;i++){
        const depth=c.from+(c.to-c.from)*(i/count),w=westSection(depth)!.width;
        L.push([mineX-w,-depth]); R.push([mineX+w,-depth]);
      }
      const points=[...L,...R.reverse()].map(p=>p.join(",")).join(" ");
      out.push('<polygon fill="'+(c.profile==="erosion"?"#4c8099":c.profile==="vault"?"#98613f":"#548475")+'" stroke="#bdceb3" stroke-width=".13" points="'+points+'"><title>'+esc(c.id)+'</title></polygon>');
    }
    if(d.caveStudy.regional){
      const patch=sculptExisting(d.caveStudy.regional,d.caveStudy.seed);
      for(const c of d.caveStudy.regional.cuts){
        const path=Array.from(cells.values()).filter(s=>s.id===c.target&&patch.at(s)).map(s=>"M"+s.x+" "+s.z+"h1v1h-1Z").join(" ");
        out.push('<path fill="'+(c.profile==="adit"?"#a07d68":c.profile==="vault"?"#598698":c.profile==="karst"?"#568269":"#427d92")+'" d="'+path+'"><title>'+esc(c.target)+'</title></path>');
      }
      for(const [x,z,r] of d.caveStudy.regional.keep)out.push('<circle fill="none" stroke="#fdd688" stroke-width=".1" cx="'+x+'" cy="'+z+'" r="'+r+'"/>');
    }
    for(const [x,z,r] of d.caveStudy.keep)out.push('<circle fill="none" stroke="#fdd688" stroke-width=".1" cx="'+x+'" cy="'+z+'" r="'+r+'"/>');
  }
  for (const f of [...d.ways, ...d.features]) {
    const pts = f.points.map(([x, , z]) => [x, z].join(",")).join(" ");
    if (f.points.length > 1)
      out.push(
        '<polyline points="' +
          pts +
          '" stroke="' +
          ("support" in f ? (isBridge(f) ? "#b97240" : "#f4ce92") : "#9cefff") +
          '" stroke-width="' +
          ("support" in f ? f.width : 1.2) +
          '" ' +
          ("support" in f ? "" : 'stroke-dasharray="2 1"') +
          ' fill="none"/>',
      );
    const [x, , z] = f.points[0];
    if (f.kind === "model" || f.kind === "mark" || f.kind === "lift")
      out.push(
        '<circle cx="' +
          x +
          '" cy="' +
          z +
          '" r="' +
          (f.kind === "model" ? 0.68 : 1.58) +
          '" fill="' +
          (f.kind === "model" ? "#235548" : "#ffe279") +
          '"><title>' +
          esc(f.title + " / " + f.id) +
          "</title></circle>",
      );
  }
  for (const o of d.structures) {
    const [x, , z] = o.at,
      w = o.kind === "lamp" ? 0.8 : o.kind === "inn" ? 12.5 : 6;
    out.push(
      '<rect fill="#944c35" x="' +
        (x - w / 2) +
        '" y="' +
        (z - w / 2) +
        '" width="' +
        w +
        '" height="' +
        w +
        '"/>',
    );
  }
  for (const f of b.findings)
    if (f.at && f.level === "error" && within(d.field.bounds, f.at[0], f.at[2]))
      out.push(
        '<circle cx="' +
          f.at[0] +
          '" cy="' +
          f.at[2] +
          '" r="2.5" fill="none" stroke="#f96360"/>',
      );
  out.push(
    '<text fill="#e1ecdb" x="' +
      left +
      '" y="' +
      (bottom + 6) +
      '" font-size="2.7">N ↑　1 m / unit　 ·　'+(d.caveStudy?.regional||d.caveStudy?.westBands?"L-1/L-2 验证岩壳 / 保护圈":d.caveStudy?"L-1 岩相 / 净空圈":"L0 地表　 ·　虚线 地下与交通")+'　 ·　规划预览</text></g></svg>',
  );
  return out.join("");
}
export function compareBuild(a: Built, b: Built) {
  const entries = (doc: Built) =>
    new Map(
      doc.districts.flatMap((d) =>
        [...d.ways, ...d.features, ...d.structures].map(
          (v) => [v.id, JSON.stringify(v)] as const,
        ),
      ),
    );
  const old = entries(a),
    next = entries(b);
  return {
    added: [...next.keys()].filter((id) => !old.has(id)),
    removed: [...old.keys()].filter((id) => !next.has(id)),
    changed: [...next.keys()].filter(
      (id) => old.has(id) && old.get(id) !== next.get(id),
    ),
    terrain: b.districts.map((d) => {
      const a0 = a.districts.find((v) => v.id === d.id)?.field;
      return {
        id: d.id,
        boundsChanged:
          JSON.stringify(a0?.bounds) !== JSON.stringify(d.field.bounds),
        samples: d.field.heights.filter(
          (v, i) => v !== a0?.heights[i] || d.field.tints[i] !== a0?.tints[i],
        ).length,
      };
    }),
  };
}
