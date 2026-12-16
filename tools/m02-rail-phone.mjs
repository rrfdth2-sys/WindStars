// Reporting only. The caller verifies every rail and receipt before projection.
export function renderPhoneRailAtlas({
  project,
  projectRailAtlas,
  legalEdge,
  districts,
  water,
  charts,
  records,
  totals,
  silver,
  jadeWest,
  lift,
  g,
}) {
  const W = 744,
    H = 1847;
  const P = {
    creek: { name: "溪风村线", ink: "#00664d", index: "01" },
    jade: { name: "玉谷南线", ink: "#154c9c", index: "02" },
    north: { name: "北环—镜月线", ink: "#68449d", index: "03" },
    ridge: { name: "银月北岭线", ink: "#9e3a34", index: "04" },
    tide: { name: "潮汐南廊线", ink: "#056d80", index: "05" },
    silver: { name: "银月南麓增量", ink: "#167479", index: "+" },
    lift: { name: "手动载车升井", ink: "#a25713", index: "↕" },
    west: { name: "玉谷西跨桥", ink: "#48596f", index: "+" },
  };
  const kind = (id) =>
    id.includes("east-meadow") || id === "m02.creekwind-south"
      ? "creek"
      : id === "m02.jade-south"
        ? "jade"
        : id === "m02.north-ring"
          ? "north"
          : id === "m02.silver-ridge"
            ? "ridge"
            : id === "m02.tide-ledge"
              ? "tide"
              : id === "m02.silver-foothills"
                ? "silver"
                : id.includes("meadow-jade.atlas")
                  ? "lift"
                  : "west";
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&apos;",
        })[c],
    );
  const t = (x, y, s, size = 24, strong = false, fill = "#172e40", opt = "") =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${strong ? 700 : 400}" fill="${fill}" ${opt}>${esc(s)}</text>`;
  const box = (x, y, w, h, fill, r = 13) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const poly = (coords) =>
    coords.map((p) => p.map((n) => n.toFixed(2)).join(",")).join(" ");
  const baseWorld = [
    [-legalEdge, -legalEdge],
    [legalEdge, -legalEdge],
    [legalEdge, legalEdge],
    [-legalEdge, legalEdge],
  ];
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Noto Sans CJK SC, Microsoft YaHei, sans-serif"><title>WindStars U01 铁路示意图</title>`,
    box(0, 0, W, H, "#f7f7ef", 0),
    box(0, 0, W, 176, "#132c37", 0),
    t(27, 53, "WindStars · 铁路现况", 41, true, "#fbfcf9"),
    t(
      28,
      101,
      `U01 ${g ? "G" : "F"} · ${g?.lines ?? totals.DRIVEN.lines} 线  ${g?.stops ?? totals.DRIVEN.stops} 站  ${(g?.lengthM ?? totals.DRIVEN.lengthM).toFixed(2)} 米`,
      29,
      true,
      "#d7f2df",
    ),
    t(
      28,
      145,
      g
        ? "五线同一生产 Web · 物理闭环 0 条"
        : "物理闭合环线 0 条 · Web 验证图，非安装包",
      24,
      false,
      "#f4dfb2",
    ),
  ];
  if (g) {
    P.silver = { ...P.north };
    P.west = { ...P.jade };
  }
  const all = [
    ...charts.filter((c) => c.status !== "SAMPLE"),
    silver.chart,
    ...(jadeWest.chart ? [jadeWest.chart] : []),
  ].map((q) =>
    g && q.status !== "BUILT_ONLY"
      ? {
          ...q,
          status: "DRIVEN",
          pending: q.pending?.filter((p) => g.closedPorts.includes(p.portId)),
        }
      : q,
  );
  const mapPanel = ({ y, h, frame, id, layer, label, detail = false }) => {
    const x0 = 24,
      w = 696,
      key = "clip-" + id,
      C = [w / 2, h / 2];
    const pj = (x, z) => project(frame, x, z);
    const xy = (x, z) => {
      const p = pj(x, z);
      return [p[0] + C[0], p[1] + C[1]];
    };
    parts.push(
      `<g transform="translate(${x0},${y})"><defs><clipPath id="${key}"><rect width="${w}" height="${h}" rx="14"/></clipPath></defs>`,
      box(0, 0, w, h, layer === "L0" ? "#dce9e8" : "#e2edf0"),
      `<g clip-path="url(#${key})">`,
    );
    if (layer === "L0") {
      for (const ring of [
        baseWorld,
        ...districts
          .filter((d) => d.exterior?.ring)
          .map((d) => d.exterior.ring),
      ])
        parts.push(
          `<polygon points="${poly(ring.map((p) => xy(...p)))}" fill="#edf1dc" stroke="#8daa93" stroke-width="1.5"/>`,
        );
      if (!detail)
        for (const river of water)
          parts.push(
            `<polyline points="${poly(river.points.map(([x, , z]) => xy(x, z)))}" fill="none" stroke="#8ab4c4" stroke-width="2.7"/>`,
          );
    }
    for (const q of all) {
      const p = P[kind(q.atlas.id)],
        special = q.status !== "DRIVEN";
      const view = projectRailAtlas(q.atlas, {
        scope: "world",
        layer,
        w,
        h,
        project: pj,
      });
      const runs = [];
      for (const n of view.network) {
        const nxy = n.points.map(([x, y]) => [x + C[0], y + C[1]]);
        const last = runs.at(-1),
          end = last?.points.at(-1);
        if (
          last?.id === n.runId &&
          Math.hypot(end[0] - nxy[0][0], end[1] - nxy[0][1]) < 0.1
        )
          last.points.push(...nxy.slice(1));
        else runs.push({ id: n.runId, points: nxy });
      }
      for (const n of runs)
        parts.push(
          `<polyline points="${poly(n.points)}" fill="none" stroke="#fffaf0" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`,
        );
      for (const n of runs)
        parts.push(
          `<polyline points="${poly(n.points)}" fill="none" stroke="${p.ink}" stroke-width="${detail ? 8 : 7}" ${special ? 'stroke-dasharray="9 7"' : ""} stroke-linecap="round" stroke-linejoin="round"/>`,
        );
      for (const s of view.stops)
        parts.push(
          `<circle cx="${s.at[0] + C[0]}" cy="${s.at[1] + C[1]}" r="${detail ? 6 : 5}" fill="white" stroke="${p.ink}" stroke-width="3"/>`,
        );
      if (layer === "L0" && detail)
        for (const port of q.pending ?? []) {
          if (port.layer !== layer) continue;
          const [x, y] = xy(port.xyz[0], port.xyz[2]);
          const a = 5;
          if (x > 3 && x < w - 3 && y > 3 && y < h - 3)
            parts.push(
              `<path d="M${x - a} ${y - a}l${a * 2} ${a * 2}m${-a * 2} 0l${a * 2} ${-a * 2}" stroke="${p.ink}" stroke-width="2.2"/>`,
            );
        }
    }
    const badges =
      id === "whole"
        ? [
            [-126, -157, "ridge"],
            [12, -104, "north"],
            [-37, -47, "silver"],
            [284, 105, "creek"],
            [192, 178, "jade"],
          ]
        : id === "east"
          ? [
              [244, 109, "creek"],
              [171, 181, "jade"],
              [221, 164, "lift"],
            ]
          : [[-94.5, -195, "tide"]];
    for (const [x, z, k] of badges) {
      const [u, v] = xy(x, z),
        p = P[k];
      if (u < 22 || u > w - 22 || v < 38 || v > h - 38) continue;
      parts.push(
        box(u - 21, v - 16, 42, 33, p.ink, 9),
        t(u, v + 7, p.index, 21, true, "white", 'text-anchor="middle"'),
      );
    }
    parts.push(
      "</g>",
      t(14, 34, label, 25, true),
      t(w - 15, 34, "↑ 北", 20, true, "#172e40", 'text-anchor="end"'),
    );
    const scale = id === "whole" ? 100 : id === "east" ? 25 : 5;
    parts.push(
      `<path d="M15 ${h - 14}h${(frame.zoom * scale).toFixed(2)}" stroke="#172e40" stroke-width="2"/>`,
      t(15, h - 21, scale + " m", 17, false),
      "</g>",
    );
  };
  mapPanel({
    y: 195,
    h: 495,
    frame: { ox: 58, oz: 0, zoom: 0.91 },
    id: "whole",
    layer: "L0",
    label: "L0 地面 · 世界坐标",
  });
  mapPanel({
    y: 709,
    h: 243,
    frame: { ox: 249, oz: 161, zoom: 2.05 },
    id: "east",
    layer: "L0",
    label: "东南接驳放大",
    detail: true,
  });
  mapPanel({
    y: 970,
    h: 125,
    frame: { ox: -95, oz: -195, zoom: 12 },
    id: "tide",
    layer: "L-2",
    label: "L−2 地下 · 不与地表接通",
  });
  let y = 1118;
  const lines = [
    ["creek", "东草甸 → 溪风村西南 → 南田", 91.38],
    [
      "jade",
      g ? "栖月西岸 → 玉谷南西 → 玉谷南东" : "玉谷南西 → 玉谷南东",
      g ? 31.5 + jadeWest.lengthM : 31.5,
    ],
    [
      "north",
      g
        ? "银月南麓 → 北环望湖 → 镜月北岸 → 浮岛湾"
        : "北环望湖 → 镜月北岸 → 浮岛湾",
      g ? silver.throughM : 84.69,
    ],
    ["ridge", "松岭南 → 岩台北", 30.0],
    ["tide", "沉星廊 → 潮汐廊", 14.0],
  ];
  for (const [k, stops, m] of lines) {
    const p = P[k];
    parts.push(
      box(24, y - 6, 696, 59, "#ffffff"),
      box(36, y + 2, 40, 39, p.ink, 8),
      t(56, y + 29, p.index, 20, true, "white", 'text-anchor="middle"'),
      t(88, y + 29, stops, g && k === "north" ? 21 : 25, true),
      t(700, y + 29, m.toFixed(2) + " m", 22, true, p.ink, 'text-anchor="end"'),
    );
    y += 64;
  }
  if (g) {
    parts.push(
      box(24, y + 1, 696, 366, "#e9efe9"),
      t(41, y + 40, "默认 G 与独立试验", 26, true),
      t(41, y + 76, "实线＝G 同包线路；×＝闭端。五线不互通。", 22),
      t(
        41,
        y + 116,
        `L0 ${g.layers.L0.lengthM.toFixed(2)} m／12 站；L−2 14.00 m／2 站。`,
        22,
      ),
      t(
        41,
        y + 155,
        "↕ 可选手动：同车跨井，实测抵达栖月西岸。",
        22,
        true,
        P.lift.ink,
      ),
      t(
        41,
        y + 192,
        `  引轨 ${lift.approachM.toFixed(2)} m、升程 ${lift.strokeM.toFixed(2)} m，另计。`,
        22,
      ),
      t(41, y + 228, "  默认 G 未开启升降；跨井自动导航关闭。", 22),
      t(
        41,
        y + 269,
        `s43 西岔独立试验：实驶 ${g.trial.riddenM.toFixed(2)} m 到封闭挡止。`,
        22,
        true,
      ),
      t(41, y + 305, "  禁止下车；0 新站，不计里程、不绘运输边。", 22),
      t(41, y + 339, "以上为 Web 验证状态，不是安装包。", 22),
      "</svg>",
    );
    return parts.join("\n") + "\n";
  }
  parts.push(
    box(24, y + 1, 696, 366, "#e9efe9"),
    t(41, y + 38, "未纳入默认里程", 26, true),
    t(
      41,
      y + 77,
      `＋ 银月南麓站独立实驾 +${silver.addedM.toFixed(2)} m／1 站`,
      24,
      true,
      P.silver.ink,
    ),
    t(41, y + 113, "  延至浮岛湾 125.78 m／4 站；未接银月北岭。", 22),
    t(
      41,
      y + 151,
      "↕ 玉谷经升井到南田、溪风村西南：可选手动已验",
      22,
      true,
      P.lift.ink,
    ),
    t(
      41,
      y + 187,
      `  引轨 ${lift.approachM.toFixed(2)} m；升程 ${lift.strokeM.toFixed(2)} m，不计入 F。`,
      22,
    ),
    t(41, y + 222, "  U01 默认未装；跨井自动导航关闭。", 22),
    t(
      41,
      y + 263,
      `＋ 玉谷西跨桥 ${jadeWest.lengthM.toFixed(3)} m：${jadeWest.status === "DRIVEN_ISOLATED" ? "栖月西岸站实驾通过" : "整线待验"}。`,
      22,
      true,
      P.west.ink,
    ),
    t(41, y + 300, "虚线＝非默认；×＝闭端。五线不互通。", 22),
    t(
      41,
      y + 337,
      `跨候选去重 ${(totals.DRIVEN.lengthM + silver.addedM + jadeWest.lengthM).toFixed(2)} m／14 站，不是同一包。`,
      21,
      true,
    ),
    "</svg>",
  );
  return parts.join("\n") + "\n";
}
