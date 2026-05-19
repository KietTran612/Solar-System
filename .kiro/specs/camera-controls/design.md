# Design Document: Camera Controls

## Overview

Spec này thiết kế hệ thống điều khiển Camera cho **Solar System & Galaxy Simulator**. Hệ thống sử dụng `OrbitControls` từ `@react-three/drei` làm nền tảng cho zoom, rotate, pan và bổ sung state/controller riêng cho:

- Focus animation đến `CelestialBody`
- Chuyển đổi `ViewMode` giữa `SolarSystem` và `Galaxy`
- Reset Camera theo view hiện tại
- Toolbar overlay ở góc trên bên trái
- Label tên CelestialBody với billboard behavior, zoom threshold và overlap suppression
- LOD visibility rules dựa trên `ZoomDistance`, `ViewMode`, selected/focused body và performance state

Spec phụ thuộc vào:

- `project-setup`: Canvas fullscreen, React Three Fiber, Drei, CSS baseline
- `scene-renderer`: Scene 3D, CelestialBody refs, scene bounds, LOD hooks/render state

---

## Architecture

### High-Level Architecture

```mermaid
graph TD
    A[Scene Canvas - R3F] --> B[CameraControlsProvider]
    B --> C[CameraRig]
    C --> D[OrbitControls - Drei]
    C --> E[FocusAnimation Controller]
    B --> F[CameraToolbar]
    B --> G[LabelLayer]
    B --> H[LODController]

    I[scene-renderer CelestialBodies] --> B
    J[scene-renderer SceneBounds] --> B
    K[Pointer Events / Raycaster] --> E

    E --> D
    F --> E
    F --> B
    G --> I
    H --> I
```

### Runtime Flow

```mermaid
sequenceDiagram
    participant User
    participant Toolbar
    participant CameraStore
    participant CameraRig
    participant OrbitControls
    participant SceneRenderer

    User->>Toolbar: Click "Xem Thiên Hà"
    Toolbar->>CameraStore: startViewModeAnimation(Galaxy)
    CameraStore->>OrbitControls: enabled = false
    CameraRig->>CameraRig: lerp camera.position + target for 2s
    CameraRig->>OrbitControls: update target each frame
    CameraRig->>CameraStore: setViewMode(Galaxy)
    CameraStore->>OrbitControls: enabled = true
    CameraStore->>SceneRenderer: publish zoom/view state
```

---

## Components and Interfaces

### Component Tree

```tsx
<Canvas>
  <Scene>
    <CameraControlsProvider>
      <CameraRig />
      <LODController />
      <LabelLayer />
      <CameraToolbar />
      {/* CelestialBody meshes from scene-renderer */}
    </CameraControlsProvider>
  </Scene>
</Canvas>
```

`CameraToolbar` là HTML overlay đặt ngoài canvas hoặc dùng `Html` overlay tùy cấu trúc App. Khuyến nghị render trong React DOM overlay để CSS responsive và accessibility dễ kiểm soát hơn.

### Core Components

| Component | File | Responsibility |
|-----------|------|----------------|
| `CameraControlsProvider` | `src/camera/CameraControlsProvider.tsx` | Quản lý state ViewMode, labels, animation, selected/focused body |
| `CameraRig` | `src/camera/CameraRig.tsx` | Gắn PerspectiveCamera, OrbitControls và chạy animation per-frame |
| `CameraToolbar` | `src/components/CameraToolbar.tsx` | Overlay UI cho Galaxy/SolarSystem/reset/label toggle |
| `LabelLayer` | `src/components/LabelLayer.tsx` | Render label billboard cho CelestialBody theo zoom và overlap rules |
| `LODController` | `src/camera/LODController.tsx` | Tính visibility intent theo zoom/view/focus state và gửi cho scene-renderer |

### Shared Interfaces

```typescript
// src/types/camera.ts
import type { Vector3Tuple } from 'three';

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

export interface CelestialBodyRef {
  id: string;
  name?: string;
  type: CelestialBodyType;
  position: Vector3Tuple;
  radius: number;
  parentId?: string;
  focusDistanceMultiplier?: number;
  labelPriority?: number;
}

export interface SceneBounds {
  solarSystemRadius: number;
  galaxyRadius: number;
  center: Vector3Tuple;
}

export interface CameraPose {
  position: Vector3Tuple;
  target: Vector3Tuple;
}

export interface CameraViewPreset extends CameraPose {
  mode: ViewMode;
  durationMs: number;
}

export interface CameraControlState {
  viewMode: ViewMode;
  zoomDistance: number;
  labelsEnabled: boolean;
  focusedBodyId: string | null;
  selectedBodyId: string | null;
  isAnimating: boolean;
}

export interface LabelVisibilityRule {
  minDistance: number;
  maxDistance: number;
  priority: number;
}

export interface LODState {
  bodyId: string;
  visible: boolean;
  showMoons: boolean;
  showRings: boolean;
  detailLevel: 'high' | 'medium' | 'low' | 'hidden';
}
```

---

## Data Models

### Constants

```typescript
// src/camera/cameraConstants.ts
export const MIN_ZOOM_DISTANCE = 2;
export const MAX_ZOOM_DISTANCE = 100_000;

export const FOCUS_BODY_DURATION_MS = 1_000;
export const VIEW_MODE_DURATION_MS = 2_000;
export const RESET_DURATION_MS = 1_000;

export const DEFAULT_SCENE_BOUNDS = {
  center: [0, 0, 0] as const,
  solarSystemRadius: 400,
  galaxyRadius: 40_000,
};

export const DEFAULT_CAMERA_PRESETS = {
  SolarSystem: {
    mode: 'SolarSystem',
    position: [0, 280, 760],
    target: [0, 0, 0],
    durationMs: VIEW_MODE_DURATION_MS,
  },
  Galaxy: {
    mode: 'Galaxy',
    position: [0, 38_000, 82_000],
    target: [0, 0, 0],
    durationMs: VIEW_MODE_DURATION_MS,
  },
} satisfies Record<ViewMode, CameraViewPreset>;
```

Nếu `scene-renderer` cung cấp `SceneBounds`, các preset được tính từ bounds:

- `SolarSystem.position = center + [0, solarSystemRadius * 0.7, solarSystemRadius * 1.9]`
- `Galaxy.position = center + [0, galaxyRadius * 0.95, min(galaxyRadius * 2.05, MAX_ZOOM_DISTANCE)]`
- `target = center`

Giá trị fallback vẫn đảm bảo `Galaxy` nằm trong `MAX_ZOOM_DISTANCE = 100_000`.

### Focus Pose Calculation

```typescript
function calculateFocusPose(
  body: CelestialBodyRef,
  currentCameraDirection: Vector3,
): CameraPose {
  const target = new Vector3(...body.position);
  const distance = clamp(
    body.radius * (body.focusDistanceMultiplier ?? 6),
    MIN_ZOOM_DISTANCE,
    MAX_ZOOM_DISTANCE,
  );
  const direction = currentCameraDirection.lengthSq() > 0
    ? currentCameraDirection.normalize()
    : new Vector3(0, 0.35, 1).normalize();

  return {
    target: target.toArray(),
    position: target.clone().add(direction.multiplyScalar(distance)).toArray(),
  };
}
```

Focus giữ hướng nhìn gần nhất của user để tránh đổi góc quá đột ngột, chỉ thay đổi target và distance.

---

## Behavior Design

### OrbitControls Configuration

```tsx
<OrbitControls
  ref={controlsRef}
  enabled={!cameraState.isAnimating}
  enableZoom
  enableRotate
  enablePan
  minDistance={MIN_ZOOM_DISTANCE}
  maxDistance={MAX_ZOOM_DISTANCE}
  mouseButtons={{
    LEFT: MOUSE.ROTATE,
    MIDDLE: MOUSE.DOLLY,
    RIGHT: MOUSE.PAN,
  }}
  touches={{
    ONE: TOUCH.ROTATE,
    TWO: TOUCH.DOLLY_PAN,
  }}
  dampingFactor={0.08}
  enableDamping
/>
```

OrbitControls đảm nhiệm:

- Wheel zoom với tốc độ tỷ lệ theo distance hiện tại
- Left-drag rotate quanh target
- Right-drag pan, dịch chuyển camera và target cùng nhau
- Pinch-to-zoom, one-finger rotate, two-finger pan
- Clamp distance trong `[2, 100_000]`

### Animation Rules

Animation dùng `useFrame` và easing `easeInOutCubic`. Một animation bao gồm:

- `from.position`, `from.target`
- `to.position`, `to.target`
- `durationMs`
- `startedAt`
- `onComplete`

Rules:

- Khi animation bắt đầu, `OrbitControls.enabled = false`
- Khi animation hoàn thành hoặc bị hủy, controls được bật lại nếu không có animation mới
- Double-click body mới trong lúc focus đang chạy sẽ cancel animation cũ và start animation mới
- Click Toolbar trong lúc animation đang chạy sẽ cancel animation hiện tại và start animation mới
- Reset Camera cũng disable controls trong 1 giây, giống các animation khác

### ViewMode Rules

| Action | Target Pose | Duration | Completion |
|--------|-------------|----------|------------|
| Xem Thiên Hà | Galaxy preset | 2s | `viewMode = 'Galaxy'` |
| Xem Hệ Mặt Trời | SolarSystem preset | 2s | `viewMode = 'SolarSystem'` |
| Reset Camera | Current ViewMode preset | 1s | ViewMode không đổi |
| Double-click body | Focus pose from body | 1s | `focusedBodyId = body.id` |

### Label Visibility

Label được render bằng `Html` từ Drei hoặc CSS2D-like overlay. Mỗi label:

- Gắn với `CelestialBodyRef.position`
- Luôn billboard bằng cách dùng screen-space HTML hoặc copy camera quaternion nếu render trong 3D
- Không render nếu `name` rỗng
- Không render nếu `labelsEnabled = false`

Default visibility rules:

| Body Type | Min Distance | Max Distance | Priority |
|-----------|--------------|--------------|----------|
| `star` | 2 | 100,000 | 100 |
| `galaxy` | 5,000 | 100,000 | 95 |
| `planet` | 2 | 30,000 | 80 |
| `moon` | 2 | 2,500 | 50 |
| `asteroid` | 2 | 1,200 | 30 |
| `ring` | 2 | 1,500 | 20 |

Overlap suppression:

1. Tính screen rect cho label candidate.
2. Sort theo `labelPriority`, sau đó theo apparent size gần Camera hơn.
3. Render label nếu rect không overlap với label đã accepted.
4. Nếu overlap, ẩn label priority thấp hơn.
5. Focused/selected body được cộng `+1_000` priority để label luôn được ưu tiên.

### LOD Rules

Camera-controls chỉ sở hữu LOD visibility intent dựa trên `zoomDistance`, `viewMode`, `focusedBodyId`, `selectedBodyId`, body type và performance state. `scene-renderer` vẫn là owner của geometry LOD, polygon budget và frustum culling.

Default thresholds:

| Distance | Rule |
|----------|------|
| `< 2,500` | High detail, show planets, moons, rings |
| `2,500 - 20,000` | Medium detail, hide minor moons and small rings |
| `20,000 - 60,000` | Low detail, hide moons and rings, keep star/major planets |
| `> 60,000` | Galaxy overview, hide planets unless selected/focused |

Safety rules:

- Không ẩn `focusedBodyId`
- Không ẩn `selectedBodyId`
- Không ẩn `star` trong `SolarSystem` view
- LOD có thể ẩn major planets ở Galaxy overview, nhưng phải hiển thị lại khi quay về SolarSystem hoặc zoom vào gần
- Nếu FPS thấp do `scene-renderer` báo performance degradation, LOD được phép hạ `detailLevel` thêm một cấp, nhưng vẫn giữ safety rules trên

---

## Error Handling

| Scenario | Handling |
|----------|----------|
| `OrbitControls` ref chưa sẵn sàng | Không chạy animation, ghi warning trong dev |
| CelestialBody bị double-click nhưng thiếu position/radius | Bỏ qua focus và ghi warning trong dev |
| SceneBounds chưa có | Dùng `DEFAULT_SCENE_BOUNDS` |
| Animation bị interrupt | Cancel animation cũ, start animation mới từ pose hiện tại |
| Label projection ra ngoài viewport | Không render label đó |

---

## Testing Strategy

### Test Approach

| Requirement | Test Type | Strategy |
|-------------|-----------|----------|
| Req 1-4: OrbitControls interactions | INTEGRATION | Verify props/config and pointer/touch behavior with R3F test harness |
| Req 5: FocusAnimation body | EXAMPLE | Test pose calculation, duration, disable/enable controls, interruption |
| Req 6-8: ViewMode/reset | EXAMPLE | Test preset resolution, duration, state transition |
| Req 9: Labels | EXAMPLE + PROPERTY | Test visibility thresholds, no-name hidden, overlap priority |
| Req 10: LOD | PROPERTY | Test distance thresholds and safety invariants |
| Req 11: Toolbar | COMPONENT | Render toolbar, click buttons, assert callbacks/state |

### Specific Test Cases

**FocusAnimation:**

- Double-click planet starts 1s animation to calculated body pose
- Controls disabled while animation runs
- Controls enabled after animation completes
- New double-click cancels current animation and starts from current interpolated pose

**ViewMode:**

- Galaxy button starts 2s animation and sets `viewMode = 'Galaxy'` on complete
- SolarSystem button starts 2s animation and sets `viewMode = 'SolarSystem'` on complete
- Reset uses current `ViewMode` preset and completes in 1s

**Label Rules:**

- Body without name never renders label
- Label outside distance range is hidden
- Overlapping labels render highest-priority candidate only
- Selected/focused body label wins overlap priority

**LOD Properties:**

```text
FOR ALL zoomDistance, FOR ALL body:
  IF body.id == focusedBodyId OR body.id == selectedBodyId
  THEN lod.visible == true
```

```text
FOR ALL body hidden by LOD at far distance:
  WHEN zoomDistance decreases below body threshold
  THEN lod.visible == true
```

---

## Low-Level Design

### File Structure

```text
src/
├── camera/
│   ├── CameraControlsProvider.tsx
│   ├── CameraRig.tsx
│   ├── LODController.tsx
│   ├── cameraAnimation.ts
│   ├── cameraConstants.ts
│   ├── cameraMath.ts
│   └── labelRules.ts
├── components/
│   ├── CameraToolbar.tsx
│   └── LabelLayer.tsx
├── hooks/
│   ├── useCameraControls.ts
│   └── useZoomDistance.ts
├── types/
│   └── camera.ts
└── __tests__/
    ├── cameraAnimation.test.ts
    ├── cameraMath.test.ts
    ├── labelRules.test.ts
    └── lodRules.test.ts
```

### Camera Toolbar

Toolbar dùng các button có `aria-label` rõ ràng:

- `Xem Thiên Hà`
- `Xem Hệ Mặt Trời`
- `Reset Camera`
- `Ẩn nhãn` / `Hiện nhãn`

Button chuyển mode bị disabled khi đang ở mode tương ứng và không có animation đang chạy. Trong lúc animation chạy, toolbar vẫn hiển thị trạng thái nhưng các command tạo animation mới được phép click để interrupt theo rule chung.

### Integration with Scene Renderer

`scene-renderer` cần cung cấp cho `CameraControlsProvider`:

```typescript
interface CameraControlsProviderProps {
  bodies: CelestialBodyRef[];
  sceneBounds?: SceneBounds;
  selectedBodyId?: string | null;
  onLODChange?: (lodStates: LODState[]) => void;
}
```

Nếu dữ liệu cũ của `scene-renderer` dùng `satellite`, adapter phải normalize sang `moon` cho logic label/LOD hoặc giữ cả hai type như alias tương đương. Shared type canonical cho các spec là `star | planet | moon | satellite | ring | asteroid | comet | galaxy`.

CelestialBody mesh cần gọi:

```tsx
<mesh onDoubleClick={() => cameraControls.focusBody(body.id)} />
```

Nếu `celestial-body-info` cũng dùng click/double-click, single click vẫn dành cho InfoPanel, double-click dành cho Camera focus. Event handler phải `stopPropagation()` sau khi xử lý body hit để không đóng InfoPanel do click nền.

---

## Design Decisions & Rationale

| Decision | Rationale |
|----------|-----------|
| Dùng Drei `OrbitControls` | Đáp ứng sẵn zoom/rotate/pan/touch, giảm rủi ro tự viết input handling |
| Tách `CameraRig` khỏi Provider | `CameraRig` cần `useFrame` và refs Three.js; Provider chỉ quản lý state/API |
| Animation tự quản lý bằng `useFrame` | Cho phép điều khiển camera position và OrbitControls target đồng thời |
| Preset có fallback constants | Không bị block nếu scene-renderer chưa hoàn thiện SceneBounds |
| Label overlap suppression theo priority | Biến requirement “không chồng chéo” thành thuật toán test được |
| Safety rules cho LOD | Giữ requirement hiệu năng nhưng tránh ẩn selected/focused object gây hỏng UX |
| Toolbar là DOM overlay | Dễ responsive, accessibility và không phụ thuộc depth/camera trong 3D scene |
