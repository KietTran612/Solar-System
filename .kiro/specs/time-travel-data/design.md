# Design Document: Time Travel Data

## Overview

Spec này thiết kế hệ thống điều khiển thời gian mô phỏng và dữ liệu ephemeris cho **Solar System & Galaxy Simulator**. Thiết kế gồm:

- `TimeController` UI ở đáy màn hình, có play/pause, tua nhanh, tua ngược, slider tốc độ, reset về hiện tại và collapse/expand
- `SimulationTimeProvider` quản lý thời gian UTC nội bộ và tốc độ mô phỏng
- `EphemerisCache` in-memory theo TimeRange 30 ngày, giới hạn 50MB và LRU eviction
- `EphemerisRequestQueue` đảm bảo JPL Horizons không bị gọi quá 1 request/giây
- `JplHorizonsClient` fetch vector ephemeris từ JPL Horizons API
- `SbdbClient` fetch orbital elements cho asteroid/small body từ SBDB API
- `OrbitalMechanics` cập nhật vị trí CelestialBody mỗi frame bằng interpolation hoặc KeplerFallback
- Recovery flow tự fetch lại dữ liệu chính xác khi API khả dụng trở lại

Spec phụ thuộc vào:

- `project-setup`: React, TypeScript, Vitest, global CSS
- `scene-renderer`: CelestialBody scene refs, render loop, static body metadata

---

## Architecture

### High-Level Architecture

```mermaid
graph TD
    A[TimeController UI] --> B[SimulationTimeProvider]
    B --> C[OrbitalMechanics]
    C --> D[EphemerisCache]
    D --> E{Cache Hit?}
    E -->|Yes| F[Interpolation]
    E -->|No| G[EphemerisRequestQueue]
    G --> H[JplHorizonsClient]
    G --> I[SbdbClient]
    H --> D
    I --> J[Kepler Elements Store]
    J --> K[KeplerFallback]
    K --> C
    F --> C
    C --> L[scene-renderer CelestialBody positions]

    H --> M[ApiHealthMonitor]
    M --> G
```

### Data Flow

```mermaid
sequenceDiagram
    participant User
    participant TimeController
    participant SimulationTime
    participant OrbitalMechanics
    participant Cache
    participant Queue
    participant JPL
    participant Scene

    User->>TimeController: Play at 1000x
    TimeController->>SimulationTime: setSpeed(1000)
    SimulationTime->>OrbitalMechanics: simulationTime changed
    OrbitalMechanics->>Cache: get(bodyId, timeRange)
    alt cache hit
        Cache-->>OrbitalMechanics: ephemeris samples
        OrbitalMechanics->>Scene: update interpolated position
    else cache miss
        Cache-->>OrbitalMechanics: miss
        OrbitalMechanics->>Queue: enqueue current range priority
        Queue->>JPL: fetch vectors under 1 req/sec
        OrbitalMechanics->>Scene: update approximate fallback position
        JPL-->>Queue: vectors
        Queue->>Cache: store samples
        Cache-->>OrbitalMechanics: notify data available
        OrbitalMechanics->>Scene: update precise interpolated position
    end
```

---

## Components and Interfaces

### Component Tree

```tsx
<SimulationTimeProvider>
  <EphemerisProvider bodies={bodies}>
    <OrbitalMechanics bodies={bodies} onBodyPositionChange={...} />
    <TimeController />
    <Scene />
  </EphemerisProvider>
</SimulationTimeProvider>
```

### Core Modules

| Module | File | Responsibility |
|--------|------|----------------|
| `SimulationTimeProvider` | `src/time/SimulationTimeProvider.tsx` | State thời gian, tốc độ, play/pause, reset |
| `TimeController` | `src/components/TimeController.tsx` | UI điều khiển thời gian |
| `EphemerisProvider` | `src/ephemeris/EphemerisProvider.tsx` | Khởi tạo cache, queue, API clients, health state |
| `EphemerisCache` | `src/ephemeris/EphemerisCache.ts` | Store samples, LRU, memory accounting |
| `EphemerisRequestQueue` | `src/ephemeris/EphemerisRequestQueue.ts` | Priority queue, cancellation, rate limit |
| `JplHorizonsClient` | `src/ephemeris/JplHorizonsClient.ts` | Fetch vector ephemeris from Horizons |
| `SbdbClient` | `src/ephemeris/SbdbClient.ts` | Fetch small-body orbital elements |
| `OrbitalMechanics` | `src/orbits/OrbitalMechanics.tsx` | Per-frame position updates |
| `interpolation` | `src/orbits/interpolation.ts` | Linear interpolation utilities |
| `kepler` | `src/orbits/kepler.ts` | KeplerFallback calculations |

---

## Data Models

```typescript
// src/types/timeTravel.ts
export type TimestampMs = number;
export type CelestialBodyId = string;

export interface SimulationTimeState {
  currentTimeUtcMs: TimestampMs;
  speedMultiplier: number;
  isPlaying: boolean;
  isCollapsed: boolean;
}

export interface TimeRange {
  startUtcMs: TimestampMs;
  endUtcMs: TimestampMs;
  key: string;
}

export interface EphemerisSample {
  timeUtcMs: TimestampMs;
  position: [number, number, number];
  velocity: [number, number, number];
  source: 'jpl' | 'kepler' | 'sbdb';
}

export interface EphemerisEntry {
  celestialBodyId: CelestialBodyId;
  timeRange: TimeRange;
  samples: EphemerisSample[];
  source: 'jpl' | 'kepler' | 'sbdb';
  byteSize: number;
  lastAccessedAt: number;
  isPinned: boolean;
}

export interface OrbitalElements {
  epochJd: number;
  semiMajorAxisAu: number;
  eccentricity: number;
  inclinationDeg: number;
  longitudeAscendingNodeDeg: number;
  argumentOfPeriapsisDeg: number;
  meanAnomalyDeg: number;
}

export interface FetchStatus {
  isLoading: boolean;
  showLoadingIndicator: boolean;
  usingFallback: boolean;
  warningMessage: string | null;
}
```

### Constants

```typescript
export const TIME_SPEEDS = [1, 10, 100, 1_000, 10_000, 100_000] as const;
export const TIME_RANGE_DAYS = 30;
export const INITIAL_PREFETCH_DAYS = 30;
export const EPHEMERIS_CACHE_MAX_BYTES = 50 * 1024 * 1024;
export const JPL_RATE_LIMIT_MS = 1_000;
export const JPL_FETCH_TIMEOUT_MS = 10_000;
export const REQUIRED_FETCH_TARGET_MS = 5_000;
export const LOADING_INDICATOR_DELAY_MS = 100;
export const API_HEALTH_CHECK_INTERVAL_MS = 30_000;
```

### TimeRange Rules

- TimeRange luôn là chunk 30 ngày theo UTC.
- `getTimeRange(timestamp)` floor timestamp về mốc chunk UTC ổn định.
- Initial load enqueue tất cả TimeRange 30 ngày giao với cửa sổ `[now - 30 days, now + 30 days]`.
- Cache key format: `${celestialBodyId}:${timeRange.key}`.

---

## API Design

### JPL Horizons

`JplHorizonsClient` dùng Horizons API endpoint:

```text
GET https://ssd.jpl.nasa.gov/api/horizons.api
```

Request dùng `EPHEM_TYPE=VECTORS` để lấy position/velocity:

```typescript
interface HorizonsVectorRequest {
  format: 'json';
  COMMAND: string;       // Horizons body id/SPK id from static body metadata
  OBJ_DATA: 'NO';
  MAKE_EPHEM: 'YES';
  EPHEM_TYPE: 'VECTORS';
  CENTER: '500@10';      // heliocentric, Sun center
  START_TIME: string;    // ISO UTC
  STOP_TIME: string;     // ISO UTC
  STEP_SIZE: '1 d';
  OUT_UNITS: 'KM-S';
  REF_PLANE: 'ECLIPTIC';
  REF_SYSTEM: 'ICRF';
  VEC_TABLE: '3';
  CSV_FORMAT: 'YES';
}
```

Parser chuyển Horizons vector table thành `EphemerisSample[]`. Nếu response có lỗi, HTTP non-2xx, timeout, hoặc parse fail, request chuyển sang fallback path.

### SBDB

`SbdbClient` dùng SBDB endpoint:

```text
GET https://ssd-api.jpl.nasa.gov/sbdb.api
```

Small-body lookup dùng đúng một trong các query params `sstr`, `spk`, hoặc `des` tùy metadata có sẵn. Response `orbit.elements` được map sang `OrbitalElements` để Kepler solver tính vị trí.

### Rate Limit Queue

```typescript
type EphemerisRequestPriority = 'current' | 'initial' | 'prefetch' | 'recovery';

interface QueuedEphemerisRequest {
  id: string;
  celestialBodyId: string;
  timeRange: TimeRange;
  priority: EphemerisRequestPriority;
  abortController: AbortController;
}
```

Priority order:

1. `current`
2. `initial`
3. `recovery`
4. `prefetch`

Queue dispatches at most one JPL request per 1000ms. Request for same `(bodyId, timeRange)` is deduped. Prefetch request can be cancelled when user changes direction or moves to unrelated TimeRange.

The 5-second fetch target applies to priority bodies currently visible or selected/focused in the Scene. Remaining bodies continue through the queue under the same rate limit and use interpolation/KeplerFallback until precise samples arrive.

---

## Behavior Design

### Simulation Time

`SimulationTimeProvider` updates time with `requestAnimationFrame`:

```text
deltaSimulationMs = deltaRealMs * speedMultiplier
```

Speed multiplier may be positive or negative. Pause keeps current time unchanged. Reset sets:

- `currentTimeUtcMs = Date.now()`
- `speedMultiplier = 1`

Reset không tự đổi `isPlaying`; nếu TimeController đang chạy thì tiếp tục chạy từ thời điểm hiện tại với tốc độ 1x, nếu đang pause thì giữ pause.

UI displays time as `DD/MM/YYYY HH:MM:SS` in UTC.

### TimeController UI

Expanded state:

- Play/Pause
- Rewind
- Fast-forward
- Speed slider with negative and positive levels
- SimulationTime display
- "Về Hiện Tại"
- Collapse button
- Loading/fallback warning status

Collapsed state:

- Expand button
- SimulationTime display

Loading indicator appears only if fetch is still pending after 100ms.

### Orbital Update

Each frame:

1. Read `simulationTime`.
2. Compute current `TimeRange`.
3. For each body, try `EphemerisCache.get(bodyId, range)`.
4. If hit, interpolate position at exact timestamp.
5. If miss, enqueue current range fetch and use nearest cached range interpolation.
6. If no cached range exists, use KeplerFallback.
7. Publish positions to `scene-renderer`.

### Interpolation

Linear interpolation finds surrounding samples `a.time <= t <= b.time`.

```text
alpha = (t - a.time) / (b.time - a.time)
position = lerp(a.position, b.position, alpha)
velocity = lerp(a.velocity, b.velocity, alpha)
```

If `t` exactly equals a sample time, return that sample. This guarantees round-trip property for exact ephemeris points.

### Cache and LRU

`EphemerisCache` tracks:

- `entries: Map<string, EphemerisEntry>`
- `totalBytes`
- `currentPinnedRangeKey`

Before storing new data:

1. Estimate byte size from samples.
2. If size would exceed 50MB, evict least recently used unpinned entries.
3. Never evict current TimeRange used by OrbitalMechanics.
4. Log number of evicted ranges and freed bytes.

### Prefetch

When `isPlaying = true` and speed direction is stable for at least one frame:

- Positive speed prefetches `currentRange + 1`.
- Negative speed prefetches `currentRange - 1`.
- Existing cache or queued request is skipped.
- Prefetch uses queue priority `prefetch`.

### Fallback and Recovery

Fallback activates when:

- JPL HTTP returns 4xx/5xx
- JPL request times out after 10s
- JPL response cannot be parsed
- No network is available

When fallback active:

- `OrbitalMechanics` computes positions from bundled J2000 orbital elements
- `TimeController` shows warning that approximate data is being used
- `ApiHealthMonitor` checks JPL availability every 30s
- Once healthy, queue `recovery` requests for currently displayed TimeRanges
- When recovery succeeds, cache JPL samples and hide fallback warning

---

## Error Handling

| Scenario | Handling |
|----------|----------|
| JPL HTTP 4xx/5xx | Log status, bodyId, timestamp; activate KeplerFallback |
| JPL timeout > 10s | Abort request; activate KeplerFallback |
| JPL parse failure | Log parse error; activate KeplerFallback |
| SBDB unavailable | Use bundled J2000 elements for known small bodies and show fallback warning |
| Cache entry too large | Evict unpinned LRU entries; if still too large, reject entry and use fallback |
| Request cancelled before dispatch | Remove from queue without API call |
| No interpolation samples | Use nearest range; if unavailable, use KeplerFallback |

---

## Testing Strategy

| Requirement | Test Type | Strategy |
|-------------|-----------|----------|
| Req 1-2: TimeController | COMPONENT | Button/slider/collapse interactions and UTC formatting |
| Req 3-4: Orbital updates/loading | INTEGRATION | Cache miss/hit, loading delay, approximate positions |
| Req 5-7: Fetch/prefetch/init | INTEGRATION | Queue, cache writes, dedupe, prefetch direction |
| Req 8-9: Fallback/recovery | INTEGRATION | HTTP error/timeout, warning UI, recovery polling |
| Req 10-11: Cache/rate limit | PROPERTY | LRU memory invariant and max 1 request/sec |
| Req 12: Interpolation | PROPERTY | Round-trip exact sample and bounded interpolation error |
| Req 13: SBDB | EXAMPLE | Map SBDB orbital elements to Kepler input |
| Req 14: Correctness | PROPERTY | Read-after-write, idempotence, size, rate invariants |

### Specific Test Cases

- Play advances SimulationTime by `deltaRealMs * speedMultiplier`.
- Negative speed moves SimulationTime backward.
- "Về Hiện Tại" resets UTC time and speed to 1x.
- Loading indicator does not show for fetch completed under 100ms.
- Queue dispatches no more than one JPL request in any 1000ms window.
- Current range request is dispatched before prefetch.
- Cache read-after-write returns identical samples.
- LRU eviction never removes pinned current range.
- Interpolation at exact sample timestamp returns exact sample position.
- JPL timeout triggers KeplerFallback and warning state.
- Recovery hides warning only after successful JPL data fetch.

---

## Low-Level Design

### File Structure

```text
src/
├── components/
│   └── TimeController.tsx
├── time/
│   ├── SimulationTimeProvider.tsx
│   ├── timeConstants.ts
│   ├── timeFormatting.ts
│   └── timeRange.ts
├── ephemeris/
│   ├── EphemerisProvider.tsx
│   ├── EphemerisCache.ts
│   ├── EphemerisRequestQueue.ts
│   ├── JplHorizonsClient.ts
│   ├── SbdbClient.ts
│   └── ApiHealthMonitor.ts
├── orbits/
│   ├── OrbitalMechanics.tsx
│   ├── interpolation.ts
│   ├── kepler.ts
│   └── bundledOrbitalElements.ts
├── types/
│   └── timeTravel.ts
└── __tests__/
    ├── timeRange.test.ts
    ├── ephemerisCache.test.ts
    ├── requestQueue.test.ts
    ├── interpolation.test.ts
    ├── kepler.test.ts
    └── TimeController.test.tsx
```

### Integration with Scene Renderer

`scene-renderer` provides:

```typescript
interface OrbitalBodyRef {
  id: string;
  horizonsId?: string;
  sbdbId?: string;
  type: 'star' | 'planet' | 'moon' | 'satellite' | 'ring' | 'asteroid' | 'comet' | 'galaxy';
  initialPosition: [number, number, number];
  orbitalElements?: OrbitalElements;
  priority?: number;
  visible?: boolean;
  selected?: boolean;
  focused?: boolean;
}
```

`OrbitalMechanics` publishes:

```typescript
type BodyPositionMap = Record<string, [number, number, number]>;

interface OrbitalMechanicsProps {
  bodies: OrbitalBodyRef[];
  onPositionsChange: (positions: BodyPositionMap) => void;
}
```

---

## Design Decisions & Rationale

| Decision | Rationale |
|----------|-----------|
| TimeRange 30 ngày | Khớp requirement cache/prefetch và giữ request size kiểm soát được |
| Queue riêng cho API | Dễ enforce rate limit, priority và cancellation |
| Current range priority cao nhất | Giảm latency cho trạng thái đang hiển thị |
| Loading delay 100ms | Tránh flicker theo requirement |
| In-memory cache trước | Đơn giản, đủ cho giới hạn 50MB; persistent cache có thể thêm sau |
| KeplerFallback bundled | Đảm bảo app vẫn hoạt động offline hoặc khi API lỗi |
| Recovery polling 30s | Khớp requirement và tránh spam API khi đang fallback |
| Round-trip interpolation property | Biến accuracy requirement thành test tự động rõ ràng |
