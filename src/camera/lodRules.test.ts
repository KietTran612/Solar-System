import { describe, expect, it } from 'vitest';
import { calculateLODStates } from './lodRules';
import type { CelestialBodyRef } from '@/types';

const bodies: CelestialBodyRef[] = [
  { id: 'sun', name: 'Sun', type: 'star', position: [0, 0, 0], radius: 10 },
  { id: 'earth', name: 'Earth', type: 'planet', position: [10, 0, 0], radius: 1 },
  { id: 'moon', name: 'Moon', type: 'moon', position: [11, 0, 0], radius: 0.2 },
];

describe('lod rules', () => {
  it('hides moons at far solar zoom and restores them nearby', () => {
    const far = calculateLODStates({
      bodies,
      zoomDistance: 30_000,
      viewMode: 'SolarSystem',
      focusedBodyId: null,
      selectedBodyId: null,
      performanceDegraded: false,
    });
    const near = calculateLODStates({
      bodies,
      zoomDistance: 100,
      viewMode: 'SolarSystem',
      focusedBodyId: null,
      selectedBodyId: null,
      performanceDegraded: false,
    });

    expect(far.find((state) => state.bodyId === 'moon')?.visible).toBe(false);
    expect(near.find((state) => state.bodyId === 'moon')?.visible).toBe(true);
  });

  it('keeps focused and selected bodies visible in galaxy overview', () => {
    const states = calculateLODStates({
      bodies,
      zoomDistance: 80_000,
      viewMode: 'Galaxy',
      focusedBodyId: 'moon',
      selectedBodyId: 'earth',
      performanceDegraded: true,
    });

    expect(states.find((state) => state.bodyId === 'earth')?.visible).toBe(true);
    expect(states.find((state) => state.bodyId === 'moon')?.visible).toBe(true);
    expect(states.find((state) => state.bodyId === 'sun')?.visible).toBe(false);
  });

  it('never hides the star in solar system view', () => {
    const states = calculateLODStates({
      bodies,
      zoomDistance: 80_000,
      viewMode: 'SolarSystem',
      focusedBodyId: null,
      selectedBodyId: null,
      performanceDegraded: true,
    });

    expect(states.find((state) => state.bodyId === 'sun')?.visible).toBe(true);
  });
});
