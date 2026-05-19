import { describe, expect, it } from 'vitest';
import { findNearestEphemerisEntry, interpolateEphemerisSample } from './interpolation';
import { getNextTimeRange, getTimeRange } from '@/time/timeRange';
import type { EphemerisEntry, EphemerisSample } from '@/types';

const samples: EphemerisSample[] = [
  { timeUtcMs: 0, position: [0, 0, 0], velocity: [0, 1, 2], source: 'jpl' },
  { timeUtcMs: 10, position: [10, 20, 30], velocity: [10, 11, 12], source: 'jpl' },
];

describe('interpolation', () => {
  it('returns exact ephemeris samples for round-trip timestamps', () => {
    expect(interpolateEphemerisSample(samples, 10)).toBe(samples[1]);
  });

  it('linearly interpolates position and velocity between samples', () => {
    const interpolated = interpolateEphemerisSample(samples, 5);

    expect(interpolated?.position).toEqual([5, 10, 15]);
    expect(interpolated?.velocity).toEqual([5, 6, 7]);
  });

  it('finds the nearest cached range', () => {
    const firstRange = getTimeRange(Date.UTC(2026, 4, 19));
    const secondRange = getNextTimeRange(firstRange);
    const entries: EphemerisEntry[] = [
      {
        celestialBodyId: 'earth',
        timeRange: firstRange,
        samples,
        source: 'jpl',
        byteSize: 1,
        lastAccessedAt: 1,
        isPinned: false,
      },
      {
        celestialBodyId: 'mars',
        timeRange: secondRange,
        samples,
        source: 'jpl',
        byteSize: 1,
        lastAccessedAt: 2,
        isPinned: false,
      },
    ];

    expect(findNearestEphemerisEntry(entries, secondRange.startUtcMs + 1)?.celestialBodyId).toBe(
      'mars',
    );
  });
});
