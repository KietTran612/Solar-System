import { JPL_RATE_LIMIT_MS } from '@/time/timeConstants';
import type { CelestialBodyId, EphemerisRequestPriority, QueuedEphemerisRequest, TimeRange } from '@/types';

interface EnqueueRequestInput {
  celestialBodyId: CelestialBodyId;
  timeRange: TimeRange;
  priority: EphemerisRequestPriority;
}

type EphemerisRequestDispatcher = (request: QueuedEphemerisRequest) => Promise<void> | void;

const PRIORITY_ORDER: Record<EphemerisRequestPriority, number> = {
  current: 0,
  initial: 1,
  recovery: 2,
  prefetch: 3,
};

export class EphemerisRequestQueue {
  private readonly queuedRequests = new Map<string, QueuedEphemerisRequest>();
  private readonly dispatchedAtMs: number[] = [];
  private dispatchTimerId: ReturnType<typeof setTimeout> | null = null;
  private isDispatching = false;
  private lastDispatchAt = -Infinity;

  constructor(
    private readonly dispatcher: EphemerisRequestDispatcher,
    private readonly rateLimitMs = JPL_RATE_LIMIT_MS,
  ) {}

  get size(): number {
    return this.queuedRequests.size;
  }

  getDispatchTimestamps(): number[] {
    return [...this.dispatchedAtMs];
  }

  has(celestialBodyId: CelestialBodyId, timeRange: TimeRange): boolean {
    return this.queuedRequests.has(this.createRequestId(celestialBodyId, timeRange));
  }

  enqueue(input: EnqueueRequestInput): QueuedEphemerisRequest {
    const id = this.createRequestId(input.celestialBodyId, input.timeRange);
    const existingRequest = this.queuedRequests.get(id);

    if (existingRequest) {
      if (PRIORITY_ORDER[input.priority] < PRIORITY_ORDER[existingRequest.priority]) {
        existingRequest.priority = input.priority;
      }
      return existingRequest;
    }

    const request: QueuedEphemerisRequest = {
      id,
      celestialBodyId: input.celestialBodyId,
      timeRange: input.timeRange,
      priority: input.priority,
      abortController: new AbortController(),
    };

    this.queuedRequests.set(id, request);
    this.scheduleDispatch();
    return request;
  }

  cancel(celestialBodyId: CelestialBodyId, timeRange: TimeRange): boolean {
    const id = this.createRequestId(celestialBodyId, timeRange);
    const request = this.queuedRequests.get(id);

    if (!request) {
      return false;
    }

    request.abortController.abort();
    return this.queuedRequests.delete(id);
  }

  cancelPrefetch(): number {
    let cancelledCount = 0;

    for (const request of this.queuedRequests.values()) {
      if (request.priority === 'prefetch') {
        request.abortController.abort();
        this.queuedRequests.delete(request.id);
        cancelledCount += 1;
      }
    }

    return cancelledCount;
  }

  destroy(): void {
    if (this.dispatchTimerId !== null) {
      clearTimeout(this.dispatchTimerId);
      this.dispatchTimerId = null;
    }

    for (const request of this.queuedRequests.values()) {
      request.abortController.abort();
    }
    this.queuedRequests.clear();
  }

  private scheduleDispatch(): void {
    if (this.dispatchTimerId !== null || this.isDispatching || this.queuedRequests.size === 0) {
      return;
    }

    const waitMs = Math.max(0, this.rateLimitMs - (Date.now() - this.lastDispatchAt));
    this.dispatchTimerId = setTimeout(() => {
      this.dispatchTimerId = null;
      void this.dispatchNext();
    }, waitMs);
  }

  private async dispatchNext(): Promise<void> {
    const request = this.getNextRequest();

    if (!request) {
      return;
    }

    this.queuedRequests.delete(request.id);
    this.isDispatching = true;
    this.lastDispatchAt = Date.now();
    this.dispatchedAtMs.push(this.lastDispatchAt);

    try {
      await this.dispatcher(request);
    } finally {
      this.isDispatching = false;
      this.scheduleDispatch();
    }
  }

  private getNextRequest(): QueuedEphemerisRequest | null {
    return (
      [...this.queuedRequests.values()].sort(
        (left, right) => PRIORITY_ORDER[left.priority] - PRIORITY_ORDER[right.priority],
      )[0] ?? null
    );
  }

  private createRequestId(celestialBodyId: CelestialBodyId, timeRange: TimeRange): string {
    return `${celestialBodyId}:${timeRange.key}`;
  }
}
