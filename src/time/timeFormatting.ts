import type { TimestampMs } from '@/types';

function padDatePart(value: number): string {
  return value.toString().padStart(2, '0');
}

export function formatSimulationTimeUtc(timestampMs: TimestampMs): string {
  const date = new Date(timestampMs);

  return [
    `${padDatePart(date.getUTCDate())}/${padDatePart(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`,
    `${padDatePart(date.getUTCHours())}:${padDatePart(date.getUTCMinutes())}:${padDatePart(date.getUTCSeconds())}`,
  ].join(' ');
}
