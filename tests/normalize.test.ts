import { describe, expect, it } from 'vitest';
import { NORMALIZATION_ANCHORS, normalizePoints } from '../web/src/normalize.js';

describe('staff point normalization', () => {
  it('reproduces the agreed reference points', () => {
    for (const [raw, expected] of NORMALIZATION_ANCHORS) {
      expect(normalizePoints(raw)).toBe(expected);
    }
  });

  it('maps zero and non-positive values to zero', () => {
    expect(normalizePoints(0)).toBe(0);
    expect(normalizePoints(-5)).toBe(0);
    expect(normalizePoints(Number.NaN)).toBe(0);
  });

  it('is strictly monotone, so it can never reorder staff', () => {
    let previous = normalizePoints(0);
    for (let value = 1; value <= 600; value += 0.5) {
      const current = normalizePoints(value);
      expect(current).toBeGreaterThanOrEqual(previous);
      previous = current;
    }
  });

  it('keeps the previous regression case ordered', () => {
    // The quartic mapped 313 raw to 174 but 167 raw to 182.
    expect(normalizePoints(313)).toBeGreaterThan(normalizePoints(167));
  });

  it('continues linearly above the highest reference point', () => {
    expect(normalizePoints(383.5)).toBe(396);
    expect(normalizePoints(400)).toBe(412);
  });
});
