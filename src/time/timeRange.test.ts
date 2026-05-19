import { describe, expect, it } from 'vitest';
import { TIME_RANGE_MS } from './timeConstants';
import {
  formatSimulationTimeUtc,
} from './timeFormatting';
import {
  getNextTimeRange,
  getPreviousTimeRange,
  getTimeRange,
  isTimestampInRange,
} from './timeRange';

describe('time travel utilities', () => {
  it('formats simulation time in UTC DD/MM/YYYY HH:MM:SS format', () => {
    const timestampMs = Date.UTC(2026, 4, 19, 8, 7, 6);

    expect(formatSimulationTimeUtc(timestampMs)).toBe('19/05/2026 08:07:06');
  });

  it('creates stable 30-day UTC time ranges', () => {
    const timestampMs = Date.UTC(2026, 4, 19, 12);
    const range = getTimeRange(timestampMs);

    expect(range.endUtcMs - range.startUtcMs).toBe(TIME_RANGE_MS);
    expect(getTimeRange(timestampMs + 1_000).key).toBe(range.key);
    expect(isTimestampInRange(timestampMs, range)).toBe(true);
  });

  it('resolves adjacent time ranges', () => {
    const range = getTimeRange(Date.UTC(2026, 4, 19));

    expect(getNextTimeRange(range).startUtcMs).toBe(range.endUtcMs);
    expect(getPreviousTimeRange(range).endUtcMs).toBe(range.startUtcMs);
  });
});
