// Spatial color samples plus a foreground-weighted histogram for approximate catalog matches.
export function descriptor(rgb: ArrayLike<number>) {
  const bins = Array(64).fill(0),
    grid: number[] = [];
  let weight = 0;
  for (let j = 0; j < rgb.length; j += 3) {
    const r = rgb[j],
      g = rgb[j + 1],
      b = rgb[j + 2],
      w = Math.min(1, (765 - r - g - b) / 200);
    bins[(r >> 6) * 16 + (g >> 6) * 4 + (b >> 6)] += w;
    weight += w;
    grid.push(r, g, b);
  }
  return {
    grid,
    hist: bins.map((n) => Math.round((1000 * n) / Math.max(1, weight))),
  };
}
export function nearest(
  query: ReturnType<typeof descriptor>,
  catalog: Record<string, ReturnType<typeof descriptor>>,
) {
  return Object.keys(catalog)
    .map((id) => {
      const candidate = catalog[id];
      const color =
        query.hist.reduce((s, n, i) => s + Math.abs(n - candidate.hist[i]), 0) /
        2000;
      const shape =
        query.grid.reduce((s, n, i) => s + Math.abs(n - candidate.grid[i]), 0) /
        (255 * query.grid.length);
      // JPEG noise can move nearly identical pixels across histogram boundaries.
      const score = shape + Math.min(1, shape * 5) * color;
      return { image: +id, score };
    })
    .sort((a, b) => a.score - b.score);
}
