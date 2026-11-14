/**
 * Staff point normalization.
 *
 * Normalization must never reorder staff: more awarded points can never mean a
 * lower normalized score. The previous implementation used a least-squares
 * quartic, which turned non-monotonic between roughly 198 and 288 points, so a
 * staff member with 313 points normalized to 174 while one with 167 points
 * normalized to 182.
 *
 * This uses monotone piecewise-linear interpolation through the agreed
 * reference points instead. Every segment has a positive slope, so the mapping
 * is strictly increasing, it reproduces the reference points exactly, and it
 * continues linearly above the highest reference point.
 */
export const NORMALIZATION_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [3, 3],
  [21, 23],
  [42, 50],
  [124.5, 150],
  [153, 174],
  [383.5, 396],
];

export function normalizePoints(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;

  const anchors = NORMALIZATION_ANCHORS;
  const last = anchors[anchors.length - 1]!;
  if (value >= last[0]) {
    const previous = anchors[anchors.length - 2]!;
    const slope = (last[1] - previous[1]) / (last[0] - previous[0]);
    return Math.ceil(last[1] + (value - last[0]) * slope);
  }

  for (let index = 1; index < anchors.length; index += 1) {
    const [upperX, upperY] = anchors[index]!;
    if (value > upperX) continue;
    const [lowerX, lowerY] = anchors[index - 1]!;
    const span = upperX - lowerX;
    if (span <= 0) return Math.ceil(upperY);
    return Math.ceil(lowerY + ((value - lowerX) / span) * (upperY - lowerY));
  }

  return Math.ceil(last[1]);
}
