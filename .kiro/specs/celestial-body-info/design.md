# Design Document: Celestial Body Info

## Overview

Spec **celestial-body-info** thiết kế lớp tương tác và UI overlay cho việc xem thông tin của `CelestialBody` trong Solar System & Galaxy Simulator. Feature này phụ thuộc vào `scene-renderer` để có Scene 3D, mesh refs, dữ liệu tĩnh JSON và galaxy renderer; đồng thời cần phối hợp với `camera-controls` để tránh xung đột giữa single-click chọn vật thể và double-click focus camera.

Phạm vi chính:

- Chọn vật thể bằng Raycaster/pointer event và hiển thị `InfoPanel`
- Highlight đúng một vật thể đang được chọn bằng GlowEffect
- Tooltip tên khi hover sau delay ngắn
- InfoPanel responsive ở cạnh phải desktop và cạnh dưới mobile
- Hiển thị Milky Way trong Galaxy View bằng cùng cơ chế InfoPanel
- Ghi chú rõ về tỷ lệ hiển thị không theo tỷ lệ thực
- FPS counter chỉ trong development mode

---

## Architecture

### High-Level Architecture

```mermaid
graph TD
    A[SceneRenderer / R3F Canvas] --> B[CelestialBodyInfoProvider]
    B --> C[SelectionController]
    B --> D[HoverController]
    B --> E[InfoOverlayRoot]
    E --> F[InfoPanel]
    E --> G[Tooltip]
    E --> H[DevOverlay / FpsCounter]

    I[CelestialBody Meshes] --> C
    I --> D
    J[Galaxy Hit Proxy] --> C
    J --> D
    K[CelestialDataService] --> B
    L[PerformanceMonitor] --> H

    B --> M[GlowEffect Layer]
    M --> I
    M --> J
```

### Runtime Flow

```mermaid
sequenceDiagram
    participant User
    participant Mesh
    participant Selection
    participant Store
    participant Panel
    participant Glow

    User->>Mesh: Click CelestialBody
    Mesh->>Selection: handleBodyClick(bodyId)
    Selection->>Store: selectedBodyId = bodyId
    Store->>Panel: render selected body details
    Store->>Glow: apply glow to selected body

    User->>Mesh: Click empty Scene
    Mesh->>Selection: clearSelection()
    Selection->>Store: selectedBodyId = null
    Store->>Panel: unmount
    Store->>Glow: remove glow
```

---

## Components and Interfaces

### Component Tree

```tsx
<CelestialBodyInfoProvider bodies={bodies} getBodyData={getBodyData}>
  <SceneInteractionLayer />
  <GlowEffectLayer />
  <InfoOverlayRoot>
    <InfoPanel />
    <Tooltip />
    <DevOverlay />
  </InfoOverlayRoot>
</CelestialBodyInfoProvider>
```

`InfoOverlayRoot`, `InfoPanel`, `Tooltip` và `DevOverlay` nên render bằng React DOM overlay ngoài Canvas để dễ kiểm soát responsive CSS, scroll, accessibility và event isolation.

### Core Components

| Component | File | Responsibility |
|-----------|------|----------------|
| `CelestialBodyInfoProvider` | `src/celestial-info/CelestialBodyInfoProvider.tsx` | Quản lý selected/hover state, expose action API |
| `SceneInteractionLayer` | `src/celestial-info/SceneInteractionLayer.tsx` | Chuẩn hóa handler click, hover, empty-space click từ R3F events |
| `GlowEffectLayer` | `src/celestial-info/GlowEffectLayer.tsx` | Áp dụng glow cho selected body hoặc galaxy proxy |
| `InfoOverlayRoot` | `src/components/InfoOverlayRoot.tsx` | Root DOM overlay, chặn pointer event rơi xuyên xuống Scene khi cần |
| `InfoPanel` | `src/components/InfoPanel.tsx` | Hiển thị thông tin chi tiết, nút đóng, sticky scale note |
| `Tooltip` | `src/components/Tooltip.tsx` | Hiển thị tên body sau hover delay 400ms |
| `FpsCounter` | `src/components/FpsCounter.tsx` | Hiển thị FPS ở DevMode, cập nhật ít nhất mỗi 1 giây |

### Shared Interfaces

```typescript
export type ViewMode = 'SolarSystem' | 'Galaxy';

export type CelestialBodyType =
  | 'star'
  | 'planet'
  | 'moon'
  | 'satellite'
  | 'ring'
  | 'asteroid'
  | 'comet'
  | 'galaxy';

export interface CelestialBodyInfoData {
  id: string;
  name?: string;
  type: CelestialBodyType;
  massKg?: number | null;
  diameterKm?: number | null;
  distanceFromSunKm?: number | null;
  distanceFromSunAu?: number | null;
  orbitalPeriodDays?: number | null;
  rotationPeriodHours?: number | null;
  averageSurfaceTemperatureC?: number | null;
  description?: string | null;
}

export interface GalaxyInfoData {
  id: 'milky-way';
  name?: string;
  type: 'galaxy';
  diameterLightYears?: number | null;
  estimatedStars?: string | number | null;
  ageBillionYears?: number | null;
  galaxyType?: string | null;
  description?: string | null;
}

export type InfoTargetData = CelestialBodyInfoData | GalaxyInfoData;

export interface CelestialBodyHitTarget {
  id: string;
  type: CelestialBodyType;
  objectRef: THREE.Object3D;
  hitProxyRef?: THREE.Object3D;
}

export interface CelestialBodyInfoState {
  selectedId: string | null;
  hoveredId: string | null;
  tooltipVisible: boolean;
  tooltipScreenPosition: { x: number; y: number } | null;
  viewMode: ViewMode;
}

export interface CelestialBodyInfoActions {
  selectBody: (id: string) => void;
  clearSelection: () => void;
  startHover: (id: string, screenPosition: { x: number; y: number }) => void;
  endHover: (id?: string) => void;
}
```

---

## Data Model and Formatting

### Display Rows

InfoPanel không render trực tiếp raw JSON. Một mapper tạo `InfoField[]` để bảo đảm fallback và định dạng đơn vị thống nhất.

```typescript
interface InfoField {
  key: string;
  label: string;
  value: string;
}

const NO_DATA_LABEL = 'Không có dữ liệu';
```

Solar-system body rows:

| Field | Source | Format |
|-------|--------|--------|
| Tên | `name` | text |
| Loại vật thể | `type` | translated label |
| Khối lượng | `massKg` | kg, scientific notation nếu rất lớn |
| Đường kính | `diameterKm` | km |
| Khoảng cách từ Mặt Trời | `distanceFromSunAu` hoặc `distanceFromSunKm` | prefer AU, fallback km |
| Chu kỳ quỹ đạo | `orbitalPeriodDays` | ngày hoặc năm nếu >= 365 |
| Chu kỳ tự quay | `rotationPeriodHours` | giờ hoặc ngày nếu >= 24 |
| Nhiệt độ bề mặt trung bình | `averageSurfaceTemperatureC` | °C |
| Mô tả ngắn | `description` | text |

Galaxy rows:

| Field | Source | Format |
|-------|--------|--------|
| Tên | `name` | text |
| Loại vật thể | `galaxyType` hoặc `type` | text |
| Đường kính | `diameterLightYears` | năm ánh sáng |
| Số lượng ngôi sao ước tính | `estimatedStars` | text/number |
| Tuổi | `ageBillionYears` | tỷ năm |
| Mô tả ngắn | `description` | text |

Mọi giá trị `null`, `undefined`, chuỗi rỗng hoặc `NaN` đều hiển thị là `Không có dữ liệu`. Với `Sun`, `moon/satellite` hoặc các loại không có một trường nào đó, panel vẫn hiển thị row tương ứng để thỏa completeness/fallback behavior.

---

## Behavior Design

### Selection

- Single-click lên mesh/proxy hợp lệ gọi `selectBody(id)`.
- Single-click vùng trống trong Canvas gọi `clearSelection()`.
- Click vào body khác khi panel đang mở cập nhật ngay `selectedId` và nội dung panel.
- Click trong DOM overlay (`InfoPanel`, button, scroll area) phải `stopPropagation` hoặc nằm ngoài Canvas event target để không bị hiểu là click vùng trống.
- Double-click vẫn để `camera-controls` xử lý focus camera; single-click vẫn chọn InfoPanel. Handler body nên `stopPropagation()` sau khi xử lý hit để click body không rơi xuống background.

### Galaxy Hit Target

Milky Way particle system không nên là target raycast duy nhất. `scene-renderer` hoặc adapter của spec này cần cung cấp một invisible hit proxy, ví dụ sphere/box/plane gần kích thước galaxy visual:

```tsx
<mesh visible={false} name="milky-way-hit-proxy" onClick={...}>
  <sphereGeometry args={[galaxyHitRadius, 32, 16]} />
  <meshBasicMaterial transparent opacity={0} />
</mesh>
```

Proxy chỉ active khi `viewMode === 'Galaxy'` để tránh chọn galaxy ngoài ngữ cảnh.

### Tooltip

- `TOOLTIP_DELAY_MS = 400`, nằm trong khoảng 300ms-500ms của requirement.
- Tooltip chỉ hiển thị nếu body có `name` hợp lệ.
- Pointer rời body sẽ hủy timer và ẩn tooltip ngay lập tức.
- Click body trong lúc tooltip đang mở sẽ ẩn tooltip và mở InfoPanel.
- Trên thiết bị touch, tooltip hover không bắt buộc; tap sẽ ưu tiên mở InfoPanel.
- Chỉ có một timer và một tooltip active tại mọi thời điểm.

### GlowEffect

GlowEffect được điều khiển bởi `selectedId`.

- `selectedId === null`: không render glow.
- Solar-system body: render halo mesh lớn hơn body radius một chút, material additive/transparent màu vàng.
- Galaxy: render subtle outline/glow trên hit proxy hoặc bounding volume, không chỉnh trực tiếp từng particle.
- Khi chuyển selection, glow cũ unmount trước khi glow mới mount.
- Glow không phụ thuộc vào hover và không bị reset bởi render loop.

### InfoPanel Layout

Desktop `> 768px`:

- Panel cố định bên phải.
- `width: min(320px, calc(100vw - 32px))`.
- `max-height: calc(100vh - 32px)`.
- Nội dung scroll bên trong panel.

Mobile `<= 768px`:

- Panel cố định cạnh dưới.
- `width: 100%`.
- `max-height: 55vh`.
- Nội dung scroll bên trong panel.

Scale note phải dễ thấy và không bị ẩn khi scroll. Cách triển khai khuyến nghị: header hoặc footer sticky trong panel.

### Dev FPS Counter

`FpsCounter` chỉ render khi `import.meta.env.DEV === true`. Counter đọc FPS từ `PerformanceMonitor`/scene context do `scene-renderer` sở hữu; spec này không tạo bộ đo FPS riêng để tránh trùng render loop. Giá trị hiển thị cập nhật mỗi `1000ms`, không cập nhật từng frame để tránh churn UI.

---

## State Management

State nên nằm trong provider nhỏ của feature, không trộn vào renderer core trừ selected id cần chia sẻ cho highlight/LOD.

```typescript
interface InternalState {
  selectedId: string | null;
  hoveredId: string | null;
  tooltipTimerId: number | null;
  tooltipVisible: boolean;
  tooltipScreenPosition: { x: number; y: number } | null;
}
```

Derived data:

- `selectedData = getInfoTargetData(selectedId)`
- `tooltipLabel = getInfoTargetData(hoveredId)?.name`
- `infoFields = mapInfoTargetToFields(selectedData)`

---

## Error Handling

| Scenario | Handling |
|----------|----------|
| Click body id không có data | Không mở panel, log warning trong DevMode |
| Body thiếu một vài fields | Hiển thị `Không có dữ liệu` cho từng field thiếu |
| Body thiếu name | Tooltip không hiển thị, InfoPanel vẫn có row tên fallback |
| Galaxy View thiếu galaxy data | Không crash; panel hiển thị các row galaxy với fallback |
| Object ref đã unmount nhưng vẫn selected | Clear selection trong cleanup hoặc bỏ glow an toàn |
| FPS monitor không có sẵn | FpsCounter không render và ghi warning trong DevMode |

---

## Testing Strategy

### Unit Tests

- `formatInfoValue()` trả về `Không có dữ liệu` cho `null`, `undefined`, `NaN`, chuỗi rỗng.
- `mapBodyInfoFields()` luôn trả 9 field cho solar-system body.
- `mapGalaxyInfoFields()` trả đúng các field galaxy bắt buộc.
- Tooltip delay dùng 400ms và hủy khi hover end.
- Selection reducer chỉ giữ một `selectedId` tại một thời điểm.

### Component Tests

- Click body hiển thị InfoPanel với thông tin tương ứng.
- Click vùng trống đóng panel.
- Nút X đóng panel.
- Click body khác cập nhật nội dung panel.
- InfoPanel hiển thị scale note.
- Overlay click không trigger clear selection.
- FpsCounter render trong DevMode và không render trong production mode.

### Integration Tests

- R3F pointer event chọn đúng mesh/proxy.
- Galaxy hit proxy chỉ chọn Milky Way trong Galaxy View.
- GlowEffect chuyển từ body cũ sang body mới.
- Tooltip không xuất hiện cho body thiếu name.
- Resize qua ngưỡng 768px đổi layout panel mà không reload.

### Correctness Properties

```text
FOR ALL valid selectedId:
  number of active GlowEffect <= 1
```

```text
FOR ALL CelestialBodyInfoData:
  mapBodyInfoFields(data) returns exactly 9 rows
  AND every row value is a non-empty string
```

```text
FOR ALL hover event sequences:
  at most one tooltip is visible at any time
```

---

## Low-Level Design

### File Structure

```text
src/
├── celestial-info/
│   ├── CelestialBodyInfoProvider.tsx
│   ├── SceneInteractionLayer.tsx
│   ├── GlowEffectLayer.tsx
│   ├── infoFormatters.ts
│   ├── infoMappers.ts
│   ├── tooltipController.ts
│   └── constants.ts
├── components/
│   ├── InfoOverlayRoot.tsx
│   ├── InfoPanel.tsx
│   ├── Tooltip.tsx
│   └── FpsCounter.tsx
├── hooks/
│   └── useCelestialBodyInfo.ts
├── types/
│   └── celestialInfo.ts
└── __tests__/
    ├── infoFormatters.test.ts
    ├── infoMappers.test.ts
    ├── tooltipController.test.ts
    ├── InfoPanel.test.tsx
    └── CelestialBodyInfoProvider.test.tsx
```

### CSS Structure

```css
.info-overlay-root {
  position: fixed;
  inset: 0;
  pointer-events: none;
}

.info-panel,
.tooltip,
.fps-counter {
  pointer-events: auto;
}

@media (min-width: 769px) {
  .info-panel {
    right: 16px;
    top: 16px;
    width: min(320px, calc(100vw - 32px));
    max-height: calc(100vh - 32px);
  }
}

@media (max-width: 768px) {
  .info-panel {
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    max-height: 55vh;
  }
}
```

### Integration Contract with Scene Renderer

`scene-renderer` cần expose:

```typescript
interface CelestialInfoSceneAdapter {
  bodies: CelestialBodyHitTarget[];
  viewMode: ViewMode;
  getInfoTargetData: (id: string) => InfoTargetData | null;
  selectedBodyId?: string | null;
  onSelectedBodyChange?: (id: string | null) => void;
  currentFPS?: number;
}
```

Nếu `scene-renderer` đã có `SceneContext`, spec này nên dùng context đó thay vì tạo registry riêng. Nếu context chưa có đủ field, thêm adapter mỏng để tránh coupling trực tiếp vào implementation nội bộ.

---

## Design Decisions

| Decision | Rationale |
|----------|-----------|
| Render InfoPanel bằng DOM overlay | Responsive, scroll, accessibility và event isolation dễ hơn so với 3D Html gắn vào scene |
| Dùng invisible hit proxy cho galaxy | Raycast particle cloud không ổn định và khó test |
| Chọn tooltip delay cố định 400ms | Nằm trong requirement 300ms-500ms và dễ test |
| Mapper data sang rows trước khi render | Đảm bảo fallback, định dạng đơn vị và completeness property nhất quán |
| Sticky scale note | Đáp ứng yêu cầu không bị ẩn khi nội dung panel scroll |
| FpsCounter tách khỏi InfoPanel | FPS là dev overlay, không thuộc selected body content |
