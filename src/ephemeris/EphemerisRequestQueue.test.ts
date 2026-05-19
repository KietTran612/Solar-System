import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EphemerisRequestQueue } from './EphemerisRequestQueue';
import { getNextTimeRange, getTimeRange } from '@/time/timeRange';

describe('EphemerisRequestQueue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('deduplicates matching body and range requests', () => {
    const dispatcher = vi.fn();
    const queue = new EphemerisRequestQueue(dispatcher);
    const timeRange = getTimeRange(Date.UTC(2026, 4, 19));

    const first = queue.enqueue({ celestialBodyId: 'earth', timeRange, priority: 'prefetch' });
    const second = queue.enqueue({ celestialBodyId: 'earth', timeRange, priority: 'current' });

    expect(first).toBe(second);
    expect(second.priority).toBe('current');
    expect(queue.size).toBe(1);
    queue.destroy();
  });

  it('dispatches current requests before prefetch requests', async () => {
    const dispatcher = vi.fn();
    const queue = new EphemerisRequestQueue(dispatcher);
    const timeRange = getTimeRange(Date.UTC(2026, 4, 19));

    queue.enqueue({ celestialBodyId: 'mars', timeRange, priority: 'prefetch' });
    queue.enqueue({ celestialBodyId: 'earth', timeRange, priority: 'current' });

    await vi.advanceTimersByTimeAsync(0);

    expect(dispatcher).toHaveBeenCalledTimes(1);
    expect(dispatcher.mock.calls[0][0].celestialBodyId).toBe('earth');
    queue.destroy();
  });

  it('dispatches no more than one request per rate-limit window', async () => {
    const dispatcher = vi.fn();
    const queue = new EphemerisRequestQueue(dispatcher, 1_000);
    const firstRange = getTimeRange(Date.UTC(2026, 4, 19));
    const secondRange = getNextTimeRange(firstRange);

    queue.enqueue({ celestialBodyId: 'earth', timeRange: firstRange, priority: 'current' });
    queue.enqueue({ celestialBodyId: 'mars', timeRange: secondRange, priority: 'current' });

    await vi.advanceTimersByTimeAsync(0);
    expect(dispatcher).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(999);
    expect(dispatcher).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(dispatcher).toHaveBeenCalledTimes(2);
    expect(queue.getDispatchTimestamps()[1] - queue.getDispatchTimestamps()[0]).toBe(1_000);
    queue.destroy();
  });

  it('cancels queued prefetch requests before dispatch', () => {
    const dispatcher = vi.fn();
    const queue = new EphemerisRequestQueue(dispatcher);
    const timeRange = getTimeRange(Date.UTC(2026, 4, 19));

    queue.enqueue({ celestialBodyId: 'earth', timeRange, priority: 'prefetch' });

    expect(queue.cancelPrefetch()).toBe(1);
    expect(queue.size).toBe(0);
    queue.destroy();
  });
});
