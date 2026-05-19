import { describe, expect, it, vi } from 'vitest';
import { EphemerisCache } from './EphemerisCache';
import { getTimeRange } from '@/time/timeRange';
import type { EphemerisSample } from '@/types';

function createSamples(count: number): EphemerisSample[] {
  return Array.from({ length: count }, (_, index) => ({
    timeUtcMs: index,
    position: [index, index + 1, index + 2],
    velocity: [index + 3, index + 4, index + 5],
    source: 'jpl',
  }));
}

describe('EphemerisCache', () => {
  it('returns data after storing it', () => {
    const cache = new EphemerisCache();
    const timeRange = getTimeRange(Date.UTC(2026, 4, 19));
    const samples = createSamples(2);

    cache.set({ celestialBodyId: 'earth', timeRange, samples, source: 'jpl' });

    expect(cache.get('earth', timeRange)?.samples).toEqual(samples);
  });

  it('evicts least recently used unpinned entries to stay within max size', () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const cache = new EphemerisCache(200);
    const pinnedRange = getTimeRange(Date.UTC(2026, 4, 19));
    const olderRange = getTimeRange(Date.UTC(2026, 5, 19));
    const incomingRange = getTimeRange(Date.UTC(2026, 6, 19));

    cache.setPinnedRange(pinnedRange);
    cache.set({ celestialBodyId: 'earth', timeRange: pinnedRange, samples: createSamples(1), source: 'jpl' });
    cache.set({ celestialBodyId: 'mars', timeRange: olderRange, samples: createSamples(1), source: 'jpl' });
    cache.set({ celestialBodyId: 'venus', timeRange: incomingRange, samples: createSamples(1), source: 'jpl' });

    expect(cache.getTotalBytes()).toBeLessThanOrEqual(200);
    expect(cache.has('earth', pinnedRange)).toBe(true);
    expect(cache.has('mars', olderRange)).toBe(false);
    expect(cache.has('venus', incomingRange)).toBe(true);
  });
});
