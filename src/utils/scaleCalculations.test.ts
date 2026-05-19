import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  calculateRelativeRenderRatio,
  calculateRenderScale,
  MIN_RENDER_RADIUS,
} from './scaleCalculations';

describe('scale calculations', () => {
  it('returns a minimum render radius for tiny bodies', () => {
    expect(calculateRenderScale(1)).toBe(MIN_RENDER_RADIUS);
  });

  it('keeps relative size ratio for visible non-clamped bodies within tolerance', () => {
    fc.assert(
      fc.property(
        fc.float({ min: 20_000, max: 60_000, noNaN: true }),
        fc.float({ min: 20_000, max: 60_000, noNaN: true }),
        (first, second) => {
          const dataRatio = first / second;
          const renderRatio = calculateRelativeRenderRatio(first, second);

          expect(Math.abs(renderRatio - dataRatio)).toBeLessThanOrEqual(dataRatio * 0.01);
        },
      ),
      { numRuns: 100 },
    );
  });
});
