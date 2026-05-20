import { describe, expect, it } from 'vitest';
import type { CelestialBodyData } from '@/types';
import { getBodyPositionAtTime } from './orbitalPosition';

const earth: CelestialBodyData = {
  id: 'earth',
  name: 'Earth',
  type: 'planet',
  mass: 5.97237e24,
  diameter: 12742,
  surfaceTemperature: 288,
  orbitalRadius: 1,
  orbitalPeriod: 365.25,
  orbitalInclination: 0,
  rotationPeriod: 0.997,
  textureUrl: '/textures/earth.jpg',
  color: '#2f7dd1',
  description: 'Earth',
};

describe('orbitalPosition', () => {
  it('updates body position as simulation time changes', () => {
    const start = Date.UTC(2026, 4, 20);
    const later = start + 30 * 24 * 60 * 60 * 1_000;

    const startPosition = getBodyPositionAtTime(earth, 3, start);
    const laterPosition = getBodyPositionAtTime(earth, 3, later);

    expect(laterPosition).not.toEqual(startPosition);
  });

  it('keeps stars fixed at the origin', () => {
    const sun = { ...earth, id: 'sun', type: 'star' as const, orbitalRadius: 0, orbitalPeriod: 0 };

    expect(getBodyPositionAtTime(sun, 0, Date.UTC(2026, 4, 20))).toEqual([0, 0, 0]);
  });
});
