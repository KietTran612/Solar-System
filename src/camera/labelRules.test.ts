import { describe, expect, it } from 'vitest';
import {
  getLabelPriority,
  shouldShowLabel,
  suppressOverlappingLabels,
  type LabelCandidate,
} from './labelRules';
import type { CelestialBodyRef } from '@/types';

const body = (overrides: Partial<CelestialBodyRef> = {}): CelestialBodyRef => ({
  id: 'earth',
  name: 'Earth',
  type: 'planet',
  position: [0, 0, 0],
  radius: 1,
  ...overrides,
});

describe('label rules', () => {
  it('hides labels when disabled, unnamed, or outside zoom thresholds', () => {
    expect(shouldShowLabel({ body: body(), zoomDistance: 100, labelsEnabled: true })).toBe(true);
    expect(shouldShowLabel({ body: body(), zoomDistance: 100, labelsEnabled: false })).toBe(false);
    expect(
      shouldShowLabel({ body: body({ name: undefined }), zoomDistance: 100, labelsEnabled: true }),
    ).toBe(false);
    expect(
      shouldShowLabel({ body: body({ type: 'moon' }), zoomDistance: 3_000, labelsEnabled: true }),
    ).toBe(false);
  });

  it('boosts selected and focused body priority', () => {
    expect(getLabelPriority(body(), 'earth', null)).toBeGreaterThan(1_000);
    expect(getLabelPriority(body(), null, 'earth')).toBeGreaterThan(1_000);
    expect(getLabelPriority(body(), null, null)).toBe(80);
  });

  it('suppresses overlapping labels with lower priority', () => {
    const candidates: LabelCandidate[] = [
      {
        body: body({ id: 'low' }),
        priority: 1,
        rect: { left: 0, top: 0, right: 20, bottom: 20 },
      },
      {
        body: body({ id: 'high' }),
        priority: 10,
        rect: { left: 5, top: 5, right: 25, bottom: 25 },
      },
    ];

    expect(suppressOverlappingLabels(candidates).map((candidate) => candidate.body.id)).toEqual([
      'high',
    ]);
  });
});
