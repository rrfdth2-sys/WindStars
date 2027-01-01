// Only during one synchronous visual tile, on the verified DryBank 876 inputs.
// Never read back Float32 mesh heights for slope or cavity shading.
function tileHeight(bank: Float64Array, x0: number, z0: number) {
  bank.fill(NaN);
  const owner = scopedTerrain;
  return (x: number, z: number) => {
    if (owner !== scopedTerrain || !Number.isInteger(x) || !Number.isInteger(z) ||
        Object.is(x, -0) || Object.is(z, -0)) return height(x, z);
    const a = x - x0 + 2, b = z - z0 + 2;
    if (a < 0 || a >= 57 || b < 0 || b >= 57) return height(x, z);
    const key = b * 57 + a, cached = bank[key];
    if (cached === cached) return cached;
    const y = height(x, z);
    if (Number.isFinite(y)) bank[key] = y;
    return y;
  };
}
