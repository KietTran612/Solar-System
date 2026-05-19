import type { EphemerisEntry, EphemerisSample, TimestampMs } from '@/types';

export function interpolateEphemerisSample(
  samples: EphemerisSample[],
  timestampMs: TimestampMs,
): EphemerisSample | null {
  if (samples.length === 0) {
    return null;
  }

  const sortedSamples = [...samples].sort((left, right) => left.timeUtcMs - right.timeUtcMs);
  const exactSample = sortedSamples.find((sample) => sample.timeUtcMs === timestampMs);

  if (exactSample) {
    return exactSample;
  }

  if (timestampMs <= sortedSamples[0].timeUtcMs) {
    return sortedSamples[0];
  }

  const lastSample = sortedSamples[sortedSamples.length - 1];
  if (timestampMs >= lastSample.timeUtcMs) {
    return lastSample;
  }

  const upperIndex = sortedSamples.findIndex((sample) => sample.timeUtcMs > timestampMs);
  const lower = sortedSamples[upperIndex - 1];
  const upper = sortedSamples[upperIndex];
  const alpha = (timestampMs - lower.timeUtcMs) / (upper.timeUtcMs - lower.timeUtcMs);

  return {
    timeUtcMs: timestampMs,
    position: lerpTuple(lower.position, upper.position, alpha),
    velocity: lerpTuple(lower.velocity, upper.velocity, alpha),
    source: lower.source === upper.source ? lower.source : 'kepler',
  };
}

export function findNearestEphemerisEntry(
  entries: EphemerisEntry[],
  timestampMs: TimestampMs,
): EphemerisEntry | null {
  if (entries.length === 0) {
    return null;
  }

  return entries.reduce((nearest, entry) => {
    const nearestDistance = getRangeDistance(timestampMs, nearest);
    const entryDistance = getRangeDistance(timestampMs, entry);
    return entryDistance < nearestDistance ? entry : nearest;
  });
}

function lerpTuple(
  start: [number, number, number],
  end: [number, number, number],
  alpha: number,
): [number, number, number] {
  return [
    start[0] + (end[0] - start[0]) * alpha,
    start[1] + (end[1] - start[1]) * alpha,
    start[2] + (end[2] - start[2]) * alpha,
  ];
}

function getRangeDistance(timestampMs: TimestampMs, entry: EphemerisEntry): number {
  if (timestampMs >= entry.timeRange.startUtcMs && timestampMs < entry.timeRange.endUtcMs) {
    return 0;
  }

  return Math.min(
    Math.abs(timestampMs - entry.timeRange.startUtcMs),
    Math.abs(timestampMs - entry.timeRange.endUtcMs),
  );
}
