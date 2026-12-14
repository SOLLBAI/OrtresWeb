import { describe, expect, it } from 'vitest';
import { clamp, ease, sstep } from '../src/utils/math.js';

describe('math utils', () => {
  it('clamp keeps a value inside the range', () => {
    expect(clamp(-1, 0, 1)).toBe(0);
    expect(clamp(0.4, 0, 1)).toBe(0.4);
    expect(clamp(3, 0, 1)).toBe(1);
  });

  it('ease and sstep start at 0, end at 1 and pass the middle at 0.5', () => {
    for (const f of [ease, (t) => sstep(0, 1, t)]) {
      expect(f(0)).toBe(0);
      expect(f(1)).toBe(1);
      expect(f(0.5)).toBeCloseTo(0.5);
    }
  });
});
