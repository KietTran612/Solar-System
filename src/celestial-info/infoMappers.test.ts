import { describe, expect, it } from 'vitest';
import type { CelestialBodyData, GalaxyInfoData } from '@/types';
import { NO_DATA_LABEL } from './constants';
import { mapBodyInfoFields, mapGalaxyInfoFields, toCelestialBodyInfoData } from './infoMappers';

const body: CelestialBodyData = {
  id: 'earth',
  name: 'Earth',
  type: 'planet',
  mass: 5.97237e24,
  diameter: 12742,
  surfaceTemperature: 288,
  orbitalRadius: 1,
  orbitalPeriod: 365.26,
  orbitalInclination: 0,
  rotationPeriod: 0.997,
  textureUrl: '/textures/earth.jpg',
  color: '#2f7dd1',
  description: 'The home planet.',
};

describe('infoMappers', () => {
  it('maps a solar-system body into exactly 9 display rows', () => {
    const rows = mapBodyInfoFields(toCelestialBodyInfoData(body));

    expect(rows).toHaveLength(9);
    expect(rows.every((row) => row.value.length > 0)).toBe(true);
    expect(rows.map((row) => row.key)).toEqual([
      'name',
      'type',
      'mass',
      'diameter',
      'distance',
      'orbital-period',
      'rotation-period',
      'temperature',
      'description',
    ]);
  });

  it('keeps rows present when body fields are missing', () => {
    const rows = mapBodyInfoFields({
      id: 'unknown',
      type: 'planet',
      name: '',
      massKg: null,
    });

    expect(rows).toHaveLength(9);
    expect(rows.filter((row) => row.value === NO_DATA_LABEL).length).toBeGreaterThan(1);
  });

  it('maps galaxy fields with fallback values', () => {
    const galaxy: GalaxyInfoData = {
      id: 'milky-way',
      type: 'galaxy',
      name: 'Milky Way',
      diameterLightYears: null,
      estimatedStars: '',
      ageBillionYears: Number.NaN,
    };

    const rows = mapGalaxyInfoFields(galaxy);

    expect(rows).toHaveLength(6);
    expect(rows.find((row) => row.key === 'diameter')?.value).toBe(NO_DATA_LABEL);
    expect(rows.find((row) => row.key === 'stars')?.value).toBe(NO_DATA_LABEL);
    expect(rows.find((row) => row.key === 'age')?.value).toBe(NO_DATA_LABEL);
  });
});
