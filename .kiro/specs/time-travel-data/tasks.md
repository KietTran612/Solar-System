# Implementation Plan

- [x] 1. Tạo type definitions và constants cho time-travel-data
  - Tạo `src/types/timeTravel.ts` với `SimulationTimeState`, `TimeRange`, `EphemerisSample`, `EphemerisEntry`, `OrbitalElements`, `FetchStatus`
  - Tạo `src/time/timeConstants.ts` với speed levels, TimeRange 30 ngày, cache limit 50MB, timeout/rate-limit/loading constants
  - Export các type cần dùng từ `src/types/index.ts` nếu project đang dùng type barrel
  - _Requirements: 1.2, 2.3, 3.1, 6.2, 10.1, 11.1, 12.1_

- [x] 2. Implement time formatting và TimeRange utilities
  - Tạo `src/time/timeFormatting.ts` để format UTC `"DD/MM/YYYY HH:MM:SS"`
  - Tạo `src/time/timeRange.ts` để tính TimeRange 30 ngày, next/previous range, range key
  - Đảm bảo TimeRange key ổn định cho cùng timestamp UTC
  - _Requirements: 1.2, 6.2, 10.3, 14.1_

- [x] 3. Implement SimulationTimeProvider
  - Tạo `src/time/SimulationTimeProvider.tsx`
  - Quản lý `currentTimeUtcMs`, `speedMultiplier`, `isPlaying`, `isCollapsed`
  - Cập nhật SimulationTime bằng `requestAnimationFrame`
  - Implement play, pause, setSpeed, fastForward, rewind, resetToNow, collapse/expand
  - _Requirements: 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

- [x] 4. Implement TimeController UI
  - Tạo `src/components/TimeController.tsx`
  - Render bottom overlay với Play/Pause, rewind, fast-forward, speed slider, time display, "Về Hiện Tại", collapse button
  - Render collapsed state chỉ gồm expand button và time display
  - Hiển thị loading indicator và fallback warning từ ephemeris status
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.7, 4.1, 4.2, 4.3, 8.4, 13.3_

- [x] 5. Implement EphemerisCache
  - Tạo `src/ephemeris/EphemerisCache.ts`
  - Implement set/get theo key `(celestialBodyId, timeRange)`
  - Track `byteSize`, `lastAccessedAt`, `totalBytes`, pinned current range
  - Implement LRU eviction trước khi store entry mới
  - Log eviction count và freed bytes
  - _Requirements: 6.2, 7.3, 10.1, 10.2, 10.3, 10.4, 14.1, 14.4_

- [x] 6. Implement interpolation utilities
  - Tạo `src/orbits/interpolation.ts`
  - Implement linear interpolation cho position và velocity
  - Return exact sample khi timestamp trùng sample
  - Implement nearest cached range fallback helper
  - _Requirements: 3.3, 3.4, 4.4, 12.1, 12.2, 12.3, 12.4, 14.3_

- [ ] 7. Implement KeplerFallback
  - Tạo `src/orbits/kepler.ts`
  - Tạo `src/orbits/bundledOrbitalElements.ts` với J2000 orbital elements tối thiểu cho known bodies
  - Tính vị trí xấp xỉ từ orbital elements khi không có ephemeris chính xác
  - Hỗ trợ input orbital elements từ SBDB cho asteroid/small body
  - _Requirements: 6.3, 8.3, 8.5, 12.4, 13.2, 13.3_

- [ ] 8. Implement JplHorizonsClient
  - Tạo `src/ephemeris/JplHorizonsClient.ts`
  - Build request `EPHEM_TYPE=VECTORS` đến Horizons API với body id, TimeRange, heliocentric center
  - Parse vector response thành `EphemerisSample[]`
  - Abort request sau 10 giây và surface HTTP/parse errors cho fallback path
  - Đảm bảo request current visible/selected/focused body được ưu tiên để có dữ liệu chính xác trong mục tiêu 5 giây
  - _Requirements: 3.2, 6.1, 7.1, 7.3, 8.1, 8.2, 9.1, 12.1_

- [ ] 9. Implement SbdbClient
  - Tạo `src/ephemeris/SbdbClient.ts`
  - Fetch SBDB bằng đúng một query param `sstr`, `spk`, hoặc `des`
  - Parse orbital elements từ response sang `OrbitalElements`
  - Fallback sang bundled J2000 elements nếu SBDB lỗi hoặc object không có dữ liệu
  - _Requirements: 7.2, 13.1, 13.2, 13.3_

- [x] 10. Implement EphemerisRequestQueue với rate limit
  - Tạo `src/ephemeris/EphemerisRequestQueue.ts`
  - Deduplicate request cùng `(bodyId, timeRange)`
  - Dispatch tối đa 1 JPL request mỗi 1000ms
  - Priority order: current visible/selected/focused body, current remaining bodies, initial, recovery, prefetch
  - Hỗ trợ cancellation request chưa dispatch
  - _Requirements: 5.4, 7.1, 11.1, 11.2, 11.3, 11.4, 14.2, 14.5_

- [ ] 11. Implement EphemerisProvider và initial fetch
  - Tạo `src/ephemeris/EphemerisProvider.tsx`
  - Khởi tạo cache, queue, JPL/SBDB clients và fetch status
  - Khi app start, enqueue ephemeris cho khoảng ±30 ngày từ hiện tại
  - Trong lúc initial fetch, set fallback status để OrbitalMechanics dùng KeplerFallback
  - _Requirements: 6.1, 6.2, 6.3, 8.4_

- [ ] 12. Implement OrbitalMechanics
  - Tạo `src/orbits/OrbitalMechanics.tsx`
  - Mỗi frame đọc SimulationTime và update vị trí tất cả CelestialBody
  - Cache hit dùng interpolation trong TimeRange
  - Cache miss enqueue fetch current range và dùng nearest interpolation hoặc KeplerFallback
  - Publish position map cho `scene-renderer`
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 4.4, 7.3, 8.3, 8.5, 12.1, 12.3, 12.4_

- [ ] 13. Implement loading indicator delay
  - Trong EphemerisProvider hoặc TimeController status hook, delay `showLoadingIndicator` 100ms sau fetch start
  - Không hiển thị loading nếu fetch hoàn thành trước delay
  - Ẩn loading khi fetch hoàn thành hoặc fallback active
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [ ] 14. Implement prefetch theo chiều tua thời gian
  - Detect speed direction từ `speedMultiplier`
  - Prefetch next TimeRange theo chiều tua khi đang playing
  - Skip prefetch nếu range đã có trong cache hoặc đang queued
  - Cancel prefetch cũ khi user tua sang hướng/range khác
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 11.4_

- [ ] 15. Implement fallback và API recovery flow
  - Tạo `src/ephemeris/ApiHealthMonitor.ts`
  - Khi JPL lỗi/timeout, set `usingFallback=true` và warning message
  - Poll JPL availability mỗi 30 giây khi đang fallback
  - Khi healthy, enqueue recovery request cho TimeRange đang hiển thị
  - Ẩn warning sau khi recovery fetch thành công và vị trí đã cập nhật từ JPL data
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 9.1, 9.2, 9.3_

- [ ] 16. Tích hợp với scene-renderer
  - Định nghĩa adapter nhận danh sách `OrbitalBodyRef` từ scene-renderer
  - Map body metadata sang Horizons id/SBDB id/orbital elements
  - Mount `SimulationTimeProvider`, `EphemerisProvider`, `OrbitalMechanics`, `TimeController`
  - Đảm bảo TimeController overlay không che Scene khi collapsed
  - _Requirements: 1.1, 1.4, 1.5, 3.5, 6.1, 7.3_

- [ ] 17. Viết tests cho SimulationTime và TimeController
  - Test play/pause, positive speed, negative speed, fast-forward, rewind
  - Test reset về UTC hiện tại và speed 1x
  - Test format `"DD/MM/YYYY HH:MM:SS"`
  - Test collapse/expand UI và loading/fallback warning states
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 4.1, 8.4_

- [ ] 18. Viết property/unit tests cho cache, queue, interpolation
  - Test cache read-after-write invariant
  - Test fetch idempotence không enqueue duplicate request
  - Test LRU eviction giữ totalBytes <= 50MB
  - Test pinned current range không bị evict
  - Test rate limit invariant không quá 1 request/giây
  - Test interpolation exact sample round-trip
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 11.1, 11.2, 11.3, 14.1, 14.2, 14.3, 14.4, 14.5_

- [ ] 19. Viết integration tests cho API/fallback/recovery
  - Mock JPL success và verify cache store + OrbitalMechanics update
  - Mock JPL HTTP 4xx/5xx và verify KeplerFallback warning
  - Mock JPL timeout > 10s và verify request abort
  - Mock health recovery và verify recovery fetch hides warning
  - Mock SBDB success/failure và verify orbital elements/fallback behavior
  - _Requirements: 7.1, 7.2, 7.3, 8.1, 8.2, 8.3, 8.4, 8.5, 9.1, 9.2, 9.3, 13.1, 13.2, 13.3_

- [ ] 20. Verify end-to-end time travel behavior
  - Chạy `npm run typecheck`, `npm run lint`, `npm run test`
  - Chạy app dev và kiểm tra TimeController bottom overlay, collapse, speed slider
  - Kiểm tra tua tiến/lùi cập nhật vị trí body mỗi frame
  - Kiểm tra cache miss hiển thị loading sau 100ms và fallback warning khi API lỗi
  - Kiểm tra prefetch, rate limit và recovery trong dev logs/mocked environment
  - _Requirements: 1.1, 1.2, 2.1, 2.4, 3.1, 3.5, 4.1, 5.1, 6.1, 7.1, 8.4, 9.1, 10.1, 11.1, 12.1, 13.1, 14.1_
