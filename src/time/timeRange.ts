import { TIME_RANGE_MS } from './timeConstants';
import type { TimeRange, TimestampMs } from '@/types';

export function createTimeRange(startUtcMs: TimestampMs): TimeRange {
  const normalizedStart = Math.floor(startUtcMs / TIME_RANGE_MS) * TIME_RANGE_MS;

  return {
    startUtcMs: normalizedStart,
    endUtcMs: normalizedStart + TIME_RANGE_MS,
    key: createTimeRangeKey(normalizedStart),
  };
}

export function getTimeRange(timestampMs: TimestampMs): TimeRange {
  return createTimeRange(timestampMs);
}

export function createTimeRangeKey(startUtcMs: TimestampMs): string {
  return new Date(startUtcMs).toISOString().slice(0, 10);
}

export function getNextTimeRange(timeRange: TimeRange): TimeRange {
  return createTimeRange(timeRange.startUtcMs + TIME_RANGE_MS);
}

export function getPreviousTimeRange(timeRange: TimeRange): TimeRange {
  return createTimeRange(timeRange.startUtcMs - TIME_RANGE_MS);
}

export function isTimestampInRange(timestampMs: TimestampMs, timeRange: TimeRange): boolean {
  return timestampMs >= timeRange.startUtcMs && timestampMs < timeRange.endUtcMs;
}
