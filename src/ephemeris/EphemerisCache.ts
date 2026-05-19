import { EPHEMERIS_CACHE_MAX_BYTES } from '@/time/timeConstants';
import type { CelestialBodyId, EphemerisEntry, EphemerisSample, EphemerisSource, TimeRange } from '@/types';

interface SetEphemerisEntryInput {
  celestialBodyId: CelestialBodyId;
  timeRange: TimeRange;
  samples: EphemerisSample[];
  source: EphemerisSource;
  isPinned?: boolean;
}

export class EphemerisCache {
  private readonly entries = new Map<string, EphemerisEntry>();
  private totalBytes = 0;
  private pinnedRangeKey: string | null = null;

  constructor(private readonly maxBytes = EPHEMERIS_CACHE_MAX_BYTES) {}

  getTotalBytes(): number {
    return this.totalBytes;
  }

  get size(): number {
    return this.entries.size;
  }

  setPinnedRange(timeRange: TimeRange | null): void {
    this.pinnedRangeKey = timeRange?.key ?? null;

    for (const entry of this.entries.values()) {
      entry.isPinned = entry.timeRange.key === this.pinnedRangeKey;
    }
  }

  has(celestialBodyId: CelestialBodyId, timeRange: TimeRange): boolean {
    return this.entries.has(this.createCacheKey(celestialBodyId, timeRange));
  }

  get(celestialBodyId: CelestialBodyId, timeRange: TimeRange): EphemerisEntry | null {
    const entry = this.entries.get(this.createCacheKey(celestialBodyId, timeRange));

    if (!entry) {
      return null;
    }

    entry.lastAccessedAt = Date.now();
    return entry;
  }

  set(input: SetEphemerisEntryInput): EphemerisEntry {
    const key = this.createCacheKey(input.celestialBodyId, input.timeRange);
    const existingEntry = this.entries.get(key);

    if (existingEntry) {
      this.totalBytes -= existingEntry.byteSize;
    }

    const entry: EphemerisEntry = {
      celestialBodyId: input.celestialBodyId,
      timeRange: input.timeRange,
      samples: input.samples,
      source: input.source,
      byteSize: this.estimateByteSize(input.samples),
      lastAccessedAt: Date.now(),
      isPinned: input.isPinned ?? input.timeRange.key === this.pinnedRangeKey,
    };

    this.evictUntilWithinLimit(entry.byteSize);
    this.entries.set(key, entry);
    this.totalBytes += entry.byteSize;

    return entry;
  }

  private evictUntilWithinLimit(incomingBytes: number): void {
    let evictedCount = 0;
    let freedBytes = 0;

    while (this.totalBytes + incomingBytes > this.maxBytes) {
      const evictionCandidate = [...this.entries.entries()]
        .filter(([, entry]) => !entry.isPinned)
        .sort(([, left], [, right]) => left.lastAccessedAt - right.lastAccessedAt)[0];

      if (!evictionCandidate) {
        break;
      }

      const [key, entry] = evictionCandidate;
      this.entries.delete(key);
      this.totalBytes -= entry.byteSize;
      evictedCount += 1;
      freedBytes += entry.byteSize;
    }

    if (evictedCount > 0) {
      console.info(`EphemerisCache evicted ${evictedCount} entries and freed ${freedBytes} bytes`);
    }
  }

  private estimateByteSize(samples: EphemerisSample[]): number {
    return samples.length * 80;
  }

  private createCacheKey(celestialBodyId: CelestialBodyId, timeRange: TimeRange): string {
    return `${celestialBodyId}:${timeRange.key}`;
  }
}
