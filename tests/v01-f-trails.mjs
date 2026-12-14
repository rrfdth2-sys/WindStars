// At the actual stop on the loop: independent fit for the fixed B24+D
// survey. A station must hit trail colour on both real canvases and be dry.
// No manual painting, alternate chart, or moving the camera to obtain a hit.
export async function trailPixels(page, ways) {
  return page.evaluate((ways) => {
    const { p, waters } = debug;
    const read = (id) => {
      const c = document.getElementById(id);
      const px = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      return (u, v) => {
        if (!(u >= 0 && u < c.width && v >= 0 && v < c.height))
          throw Error("sample off canvas");
        const i = 4 * (Math.floor(u) + Math.floor(v) * c.width);
        return Array.from(px.slice(i, i + 4));
      };
    };
    const atlas = read("atlas"),
      radar = read("radar");
    // #f8e1ad over known land colours. Include single-pixel antialiasing
    // at bends and the atlas's existing translucent 50 m grid only.
    const hit = ([r, g, b, a]) =>
      a === 255 &&
      r >= 212 &&
      g >= 194 &&
      b >= 129 &&
      b <= 196 &&
      r > g &&
      g - b > 35;
    const k = (2 * 466) / 628;
    return ways.map((way) => ({
      id: way.id,
      probes: [0.2, 0.3, 0.45, 0.55, 0.7, 0.8].map((t) => {
        const [x, , z] = way.points[Math.round((way.points.length - 1) * t)];
        const a = atlas(510 + (x - 66) * k, 510 + z * k),
          r = radar(140 + (x - p.x) * 1.75, 140 + (z - p.z) * 1.75);
        return {
          xz: [x, z],
          dry: !waters.surface(x, z, 0),
          map: hit(a),
          radar: hit(r),
          a,
          r,
        };
      }),
    }));
  }, ways);
}
