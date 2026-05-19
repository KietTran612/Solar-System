# Design Document: Scene Renderer

## Overview

Spec **scene-renderer** thiết kế hệ thống render Scene 3D cho ứng dụng Solar System & Galaxy Simulator sử dụng React + React Three Fiber (Three.js wrapper) + Vite. Hệ thống này cung cấp nền tảng render cốt lõi cho toàn bộ ứng dụng, bao gồm:

- **Scene 3D initialization**: Khởi tạo Scene chứa hệ mặt trời (Sun + 8 planets) và thiên hà Milky Way
- **Performance optimization**: Tối ưu hóa render thông qua LOD (Level of Detail), Frustum Culling, và ParticleSystem với BufferGeometry + custom shaders
- **Adaptive quality**: Tự động điều chỉnh chất lượng render dựa trên FPS để đảm bảo trải nghiệm mượt mà
- **Static data management**: Quản lý dữ liệu tĩnh của các vật thể thiên thể từ JSON files

Hệ thống được thiết kế để chạy mượt mà (≥30 FPS) trên các thiết bị có GPU tích hợp hiện đại, đồng thời cung cấp khả năng mở rộng cho các spec phụ thuộc như `camera-controls`, `celestial-body-info`, và `time-travel-data`.

**Technology Stack:**
- **React 18+**: UI framework
- **React Three Fiber (R3F) v8+**: React renderer cho Three.js
- **Three.js r150+**: 3D graphics library
- **@react-three/drei**: Helper components cho R3F
- **Vite**: Build tool và dev server

**Dependencies:**
- `project-setup`: Cung cấp WebGL detection và error handling infrastructure


## Architecture

### High-Level Architecture

Hệ thống scene-renderer được tổ chức theo kiến trúc component-based với separation of concerns rõ ràng:

```
┌─────────────────────────────────────────────────────────────┐
│                      SceneRenderer                          │
│  (Main orchestrator component - React Three Fiber Canvas)  │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
        ▼                         ▼
┌──────────────────┐    ┌──────────────────┐
│  SolarSystem     │    │  GalaxyRenderer  │
│  Component       │    │  Component       │
└────────┬─────────┘    └────────┬─────────┘
         │                       │
         ▼                       ▼
┌──────────────────┐    ┌──────────────────┐
│ CelestialBody    │    │ ParticleSystem   │
│ (LOD + Culling)  │    │ (BufferGeometry) │
└──────────────────┘    └──────────────────┘
         │
         ▼
┌──────────────────┐
│ TextureLoader    │
│ (Lazy Loading)   │
└──────────────────┘

┌─────────────────────────────────────────────────────────────┐
│              PerformanceMonitor                             │
│  (FPS tracking + adaptive quality adjustment)               │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│              CelestialDataService                           │
│  (Load and manage static JSON data)                         │
└─────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

#### 1. SceneRenderer (Main Component)
- Khởi tạo React Three Fiber Canvas
- Orchestrate các sub-components (SolarSystem, GalaxyRenderer)
- Quản lý Camera mặc định
- Integrate với PerformanceMonitor
- Error boundary cho WebGL failures

#### 2. SolarSystem Component
- Render Sun và 8 planets với orbits
- Quản lý CelestialBody instances
- Coordinate LOD system
- Handle celestial body selection events

#### 3. CelestialBody Component
- Render individual celestial body với LOD
- Lazy-load textures
- Implement frustum culling optimization
- Expose selection interface

#### 4. GalaxyRenderer Component
- Render Milky Way galaxy với ParticleSystem
- Generate spiral galaxy distribution
- Manage particle count based on performance

#### 5. ParticleSystem Component
- Render background stars và galaxy particles
- Use BufferGeometry + custom shaders
- Support dynamic particle count adjustment

#### 6. PerformanceMonitor Service
- Track FPS continuously
- Trigger adaptive quality adjustments
- Implement hysteresis để tránh oscillation

#### 7. CelestialDataService
- Load static JSON data
- Validate data structure
- Provide typed data access
- Cache loaded data


## Components and Interfaces

### 1. SceneRenderer Component

**Purpose**: Main orchestrator component wrapping React Three Fiber Canvas

**Props Interface**:
```typescript
interface SceneRendererProps {
  onSceneReady?: () => void;
  onError?: (error: Error) => void;
  initialCameraPosition?: [number, number, number];
  enablePerformanceMonitoring?: boolean; // default: true
}
```

**Key Responsibilities**:
- Initialize R3F Canvas with optimal settings
- Setup default lighting (ambient + directional)
- Mount SolarSystem and GalaxyRenderer
- Handle WebGL availability check
- Provide Scene context to child components

**Implementation Notes**:
- Use `<Canvas>` from @react-three/fiber
- Set `dpr={[1, 2]}` for adaptive pixel ratio
- Enable `gl.antialias` conditionally based on performance
- Use `frameloop="always"` for continuous rendering

---

### 2. SolarSystem Component

**Purpose**: Render solar system with Sun, planets, and orbits

**Props Interface**:
```typescript
interface SolarSystemProps {
  onBodySelect?: (bodyId: string) => void;
  showOrbits?: boolean; // default: true
  scaleFactor?: number; // default: calculated for visibility
}
```

**State Management**:
```typescript
interface SolarSystemState {
  celestialBodies: CelestialBodyData[];
  selectedBodyId: string | null;
  lodLevel: Map<string, number>; // bodyId -> LOD level (0-2)
}
```

**Key Responsibilities**:
- Load celestial data via CelestialDataService
- Instantiate CelestialBody components for each body
- Render orbit paths using Line geometry
- Calculate and apply scale factors for visibility
- Manage LOD levels based on camera distance

`scene-renderer` owns geometry LOD, polygon budget, texture quality and frustum culling. `camera-controls` may provide a visibility intent (`LODState[]`) for zoom/view/focus UX, but final mesh visibility and geometry level are applied here so the 500,000 polygon invariant remains centralized.

**LOD Strategy**:
- **Level 0** (High detail): distance < 50 units → IcosahedronGeometry(1, 5) ~2562 polygons
- **Level 1** (Medium detail): 50 ≤ distance < 200 units → IcosahedronGeometry(1, 3) ~642 polygons
- **Level 2** (Low detail): distance ≥ 200 units → IcosahedronGeometry(1, 1) ~162 polygons

---

### 3. CelestialBody Component

**Purpose**: Render individual celestial body with LOD and texture loading

**Props Interface**:
```typescript
interface CelestialBodyProps {
  data: CelestialBodyData;
  position: [number, number, number];
  lodLevel: number; // 0, 1, or 2
  onSelect?: () => void;
  scaleFactor: number;
}
```

**Internal State**:
```typescript
interface CelestialBodyState {
  textureLoaded: boolean;
  geometry: THREE.BufferGeometry | null;
  material: THREE.Material | null;
}
```

**Key Responsibilities**:
- Render sphere geometry with appropriate LOD
- Lazy-load texture asynchronously
- Show placeholder material while texture loads
- Handle click events for selection
- Implement frustum culling check

**Texture Loading Strategy**:
1. Initial render: Use `MeshStandardMaterial` with base color
2. Async load texture via `TextureLoader`
3. On load complete: Update material.map
4. On load error: Keep placeholder material

**Frustum Culling**:
- Use Three.js built-in frustum culling (enabled by default)
- Additional manual check for very distant objects
- Skip render if bounding sphere outside frustum

---

### 4. GalaxyRenderer Component

**Purpose**: Render Milky Way galaxy as spiral particle system

**Props Interface**:
```typescript
interface GalaxyRendererProps {
  particleCount?: number; // default: 50000
  position?: [number, number, number]; // default: [0, 0, -1000]
  rotation?: [number, number, number]; // default: [Math.PI/4, 0, 0]
}
```

**Key Responsibilities**:
- Generate spiral galaxy particle distribution
- Create BufferGeometry with position and color attributes
- Apply custom shader for particle rendering
- Support dynamic particle count adjustment

**Galaxy Generation Algorithm**:
```typescript
// Spiral galaxy distribution
for (let i = 0; i < particleCount; i++) {
  const radius = Math.random() * 500; // 0-500 units
  const angle = (i / particleCount) * Math.PI * 4 + Math.random() * 0.5;
  const armOffset = Math.floor(Math.random() * 4) * (Math.PI / 2); // 4 spiral arms
  
  const x = Math.cos(angle + armOffset) * radius;
  const z = Math.sin(angle + armOffset) * radius;
  const y = (Math.random() - 0.5) * 50; // Disk thickness
  
  positions[i * 3] = x;
  positions[i * 3 + 1] = y;
  positions[i * 3 + 2] = z;
  
  // Color: white to blue gradient based on radius
  const colorIntensity = 1 - (radius / 500) * 0.5;
  colors[i * 3] = colorIntensity;
  colors[i * 3 + 1] = colorIntensity;
  colors[i * 3 + 2] = 1.0;
}
```


### 5. ParticleSystem Component

**Purpose**: Render background stars using efficient particle system

**Props Interface**:
```typescript
interface ParticleSystemProps {
  particleCount?: number; // default: 10000
  distribution?: 'sphere' | 'box'; // default: 'sphere'
  radius?: number; // default: 2000 (for sphere distribution)
  size?: number; // default: 2.0 (particle size)
}
```

**Key Responsibilities**:
- Generate random particle positions
- Create BufferGeometry with position attribute
- Use PointsMaterial or custom shader
- Support dynamic particle count changes

**Particle Distribution**:
```typescript
// Sphere distribution for background stars
for (let i = 0; i < particleCount; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  const r = radius * (0.8 + Math.random() * 0.2); // 80-100% of radius
  
  positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
  positions[i * 3 + 2] = r * Math.cos(phi);
}
```

**Custom Shader** (optional for better performance):
```glsl
// Vertex Shader
attribute float size;
varying vec3 vColor;

void main() {
  vColor = color;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * (300.0 / -mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;
}

// Fragment Shader
varying vec3 vColor;

void main() {
  float dist = length(gl_PointCoord - vec2(0.5));
  if (dist > 0.5) discard;
  gl_FragColor = vec4(vColor, 1.0 - dist * 2.0);
}
```

---

### 6. PerformanceMonitor Service

**Purpose**: Monitor FPS and trigger adaptive quality adjustments

**Interface**:
```typescript
interface PerformanceMonitor {
  startMonitoring(): void;
  stopMonitoring(): void;
  getCurrentFPS(): number;
  getAverageFPS(windowSize?: number): number;
  onFPSThresholdCrossed(threshold: number, callback: (fps: number) => void): void;
}

class PerformanceMonitorImpl implements PerformanceMonitor {
  private fpsHistory: number[] = [];
  private lastFrameTime: number = performance.now();
  private frameCount: number = 0;
  private callbacks: Map<number, (fps: number) => void> = new Map();
  private isMonitoring: boolean = false;
  private rafId: number | null = null;
  
  // Hysteresis state to prevent oscillation
  private qualityReduced: boolean = false;
  private stableFrameCount: number = 0;
  private readonly STABLE_FRAMES_REQUIRED = 180; // 3 seconds at 60fps
}
```

**Key Responsibilities**:
- Track FPS using `requestAnimationFrame` timestamps
- Maintain rolling window of FPS samples (last 60 frames)
- Detect FPS drops below threshold (20 FPS)
- Trigger callbacks for quality adjustment
- Implement hysteresis to prevent rapid toggling

**Hysteresis Logic**:
```typescript
// Prevent oscillation between quality levels
if (averageFPS <= 20 && !qualityReduced) {
  qualityReduced = true;
  stableFrameCount = 0;
  triggerQualityReduction();
} else if (averageFPS > 30 && qualityReduced) {
  stableFrameCount++;
  if (stableFrameCount >= STABLE_FRAMES_REQUIRED) {
    qualityReduced = false;
    stableFrameCount = 0;
    // Note: Do NOT restore quality automatically per requirement 2.5
  }
}
```

---

### 7. CelestialDataService

**Purpose**: Load and manage static celestial body data from JSON

**Interface**:
```typescript
interface CelestialDataService {
  loadData(): Promise<CelestialDataSet>;
  getCelestialBody(id: string): CelestialBodyData | null;
  getAllBodies(): CelestialBodyData[];
  getSun(): CelestialBodyData;
  getPlanets(): CelestialBodyData[];
  getSatellites(planetId: string): CelestialBodyData[];
}

interface CelestialDataSet {
  sun: CelestialBodyData;
  planets: CelestialBodyData[];
  satellites: CelestialBodyData[];
}

interface CelestialBodyData {
  id: string;
  name: string;
  type: CelestialBodyType;
  parentId?: string; // For satellites
  mass: number; // kg
  diameter: number; // km
  surfaceTemperature: number; // Kelvin
  orbitalRadius: number; // AU (scaled for visibility)
  orbitalPeriod: number; // Earth days
  rotationPeriod: number; // Earth days
  description: string;
  textureUrl: string;
  color: string; // Hex color for placeholder
}
```

**Implementation**:
```typescript
class CelestialDataServiceImpl implements CelestialDataService {
  private data: CelestialDataSet | null = null;
  private dataCache: Map<string, CelestialBodyData> = new Map();
  
  async loadData(): Promise<CelestialDataSet> {
    if (this.data) return this.data;
    
    try {
      const response = await fetch('/data/celestial-bodies.json');
      if (!response.ok) {
        throw new Error(`Failed to load celestial data: ${response.statusText}`);
      }
      
      const rawData = await response.json();
      this.data = this.validateAndTransform(rawData);
      this.buildCache();
      
      return this.data;
    } catch (error) {
      throw new Error(`CelestialDataService: ${error.message}`);
    }
  }
  
  private validateAndTransform(rawData: any): CelestialDataSet {
    // Validate required fields and structure
    // Transform data to typed interfaces
    // Apply scale factors for visibility
  }
}
```


## Data Models

### CelestialBodyData Model

```typescript
interface CelestialBodyData {
  id: string;                    // Unique identifier (e.g., "sun", "earth", "moon")
  name: string;                  // Display name (e.g., "Earth", "Moon")
  type: CelestialBodyType;       // Type classification
  parentId?: string;             // Parent body ID (for satellites)
  
  // Physical properties
  mass: number;                  // Mass in kg
  diameter: number;              // Diameter in km
  surfaceTemperature: number;    // Surface temperature in Kelvin
  
  // Orbital properties
  orbitalRadius: number;         // Semi-major axis in AU (scaled)
  orbitalPeriod: number;         // Orbital period in Earth days
  orbitalInclination: number;    // Inclination in degrees
  rotationPeriod: number;        // Rotation period in Earth days
  
  // Visual properties
  textureUrl: string;            // Path to texture image
  color: string;                 // Hex color for placeholder (#RRGGBB)
  emissive?: string;             // Emissive color for stars (#RRGGBB)
  
  // Metadata
  description: string;           // Text description for InfoPanel
}

type CelestialBodyType =
  | 'star'
  | 'planet'
  | 'moon'
  | 'satellite'
  | 'ring'
  | 'asteroid'
  | 'comet'
  | 'galaxy';

`satellite` is supported as a legacy alias for natural moons. New feature specs should treat `moon` and `satellite` as equivalent unless a later data migration removes the alias.
```

### SceneState Model

```typescript
interface SceneState {
  initialized: boolean;
  loading: boolean;
  error: Error | null;
  
  // Performance metrics
  currentFPS: number;
  averageFPS: number;
  qualityLevel: QualityLevel;
  
  // Scene objects
  celestialBodies: Map<string, CelestialBodyInstance>;
  particleSystems: {
    stars: ParticleSystemInstance;
    galaxy: ParticleSystemInstance;
  };
  
  // Camera state
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  
  // Selection state
  selectedBodyId: string | null;
}

type QualityLevel = 'high' | 'medium' | 'low';

interface CelestialBodyInstance {
  data: CelestialBodyData;
  mesh: THREE.Mesh | null;
  lodLevel: number;
  textureLoaded: boolean;
  visible: boolean;
  distanceFromCamera: number;
}

interface ParticleSystemInstance {
  points: THREE.Points | null;
  particleCount: number;
  maxParticleCount: number;
  visible: boolean;
}
```

### PerformanceMetrics Model

```typescript
interface PerformanceMetrics {
  fps: number;
  frameTime: number;              // ms
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  programs: number;
  
  // Memory (if available via WebGL extensions)
  memoryUsed?: number;            // MB
  memoryLimit?: number;           // MB
}
```

### LODConfiguration Model

```typescript
interface LODConfiguration {
  levels: LODLevel[];
  transitionDistance: number;     // Smooth transition range
  updateFrequency: number;        // Frames between LOD updates
}

interface LODLevel {
  level: number;                  // 0 = highest detail
  minDistance: number;            // Units from camera
  maxDistance: number;            // Units from camera
  geometry: {
    type: 'icosahedron' | 'sphere';
    subdivisions: number;         // Detail level
    estimatedPolygons: number;
  };
}

// Default LOD configuration
const DEFAULT_LOD_CONFIG: LODConfiguration = {
  levels: [
    {
      level: 0,
      minDistance: 0,
      maxDistance: 50,
      geometry: {
        type: 'icosahedron',
        subdivisions: 5,
        estimatedPolygons: 2562
      }
    },
    {
      level: 1,
      minDistance: 50,
      maxDistance: 200,
      geometry: {
        type: 'icosahedron',
        subdivisions: 3,
        estimatedPolygons: 642
      }
    },
    {
      level: 2,
      minDistance: 200,
      maxDistance: Infinity,
      geometry: {
        type: 'icosahedron',
        subdivisions: 1,
        estimatedPolygons: 162
      }
    }
  ],
  transitionDistance: 5,
  updateFrequency: 10  // Update LOD every 10 frames
};
```


### Static Data Structure (JSON)

**File**: `/public/data/celestial-bodies.json`

```json
{
  "sun": {
    "id": "sun",
    "name": "Sun",
    "type": "star",
    "mass": 1.989e30,
    "diameter": 1392700,
    "surfaceTemperature": 5778,
    "orbitalRadius": 0,
    "orbitalPeriod": 0,
    "orbitalInclination": 0,
    "rotationPeriod": 25.05,
    "textureUrl": "/textures/sun.jpg",
    "color": "#FDB813",
    "emissive": "#FDB813",
    "description": "The Sun is the star at the center of the Solar System..."
  },
  "planets": [
    {
      "id": "mercury",
      "name": "Mercury",
      "type": "planet",
      "mass": 3.285e23,
      "diameter": 4879,
      "surfaceTemperature": 440,
      "orbitalRadius": 0.39,
      "orbitalPeriod": 87.97,
      "orbitalInclination": 7.0,
      "rotationPeriod": 58.65,
      "textureUrl": "/textures/mercury.jpg",
      "color": "#8C7853",
      "description": "Mercury is the smallest planet in the Solar System..."
    },
    // ... 7 more planets (Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune)
  ],
  "satellites": [
    {
      "id": "moon",
      "name": "Moon",
      "type": "satellite",
      "parentId": "earth",
      "mass": 7.342e22,
      "diameter": 3474,
      "surfaceTemperature": 250,
      "orbitalRadius": 0.00257,
      "orbitalPeriod": 27.32,
      "orbitalInclination": 5.14,
      "rotationPeriod": 27.32,
      "textureUrl": "/textures/moon.jpg",
      "color": "#C0C0C0",
      "description": "The Moon is Earth's only natural satellite..."
    },
    // ... at least 19 more major satellites
  ],
  "metadata": {
    "version": "1.0.0",
    "scaleNote": "Sizes and distances are scaled for visibility, not to real proportions",
    "scaleFactor": {
      "size": 0.0001,
      "distance": 0.1
    }
  }
}
```

**Scale Factors**:
- **Size scale**: 0.0001 (1 km = 0.0001 units in Scene)
- **Distance scale**: 0.1 (1 AU = 10 units in Scene)
- These factors ensure planets are visible and not too far apart


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

**Note**: This feature uses property-based testing for universal invariants. Configuration checks and integration tests are covered in the Testing Strategy section as example-based tests.

### Property 1: LOD Polygon Count Invariant

*For any* camera position and Scene state, the total polygon count of all rendered CelestialBody objects SHALL NOT exceed 500,000 polygons.

**Validates: Requirements 2.1**

**Rationale**: Đây là invariant quan trọng nhất cho performance. LOD system phải đảm bảo tổng polygon count luôn trong giới hạn để duy trì frame rate ổn định.

**Test Strategy**: Property-based test với random camera positions (near/far, different angles), calculate total polygon count sau mỗi LOD update, verify `totalPolygons <= 500000`.

**Implementation Note**: 
```typescript
// Calculate total polygons
const totalPolygons = celestialBodies.reduce((sum, body) => {
  if (!body.visible) return sum;
  const lodConfig = getLODConfig(body.distanceFromCamera);
  return sum + lodConfig.estimatedPolygons;
}, 0);
```

---

### Property 2: FPS Adaptive Particle Reduction with Idempotence

*For any* Scene where FPS drops to ≤ 20, the ParticleSystem particle count SHALL reduce to 50% of the original count. Subsequent reduction attempts WHILE FPS remains ≤ 20 SHALL NOT further reduce the particle count (idempotence).

**Validates: Requirements 2.4, 2.5**

**Rationale**: Adaptive quality adjustment cải thiện performance khi FPS thấp. Idempotence ngăn chặn việc giảm particle liên tục dẫn đến particle count = 0.

**Test Strategy**: 
- Unit test mock FPS counter returning ≤ 20
- Trigger reduction, verify particle count = original * 0.5
- Trigger reduction again, verify particle count unchanged (idempotence)
- Verify particle count does NOT increase while FPS ≤ 20

**Implementation Note**:
```typescript
class AdaptiveQualityManager {
  private qualityReduced = false;
  private originalParticleCounts = {
    stars: 10000,
    galaxy: 50000
  };
  
  handleLowFPS(fps: number) {
    if (fps <= 20 && !this.qualityReduced) {
      this.qualityReduced = true;
      this.reduceParticles();
    }
    // Note: Do NOT restore quality while FPS <= 20
  }
  
  private reduceParticles() {
    starSystem.setParticleCount(this.originalParticleCounts.stars * 0.5);
    galaxySystem.setParticleCount(this.originalParticleCounts.galaxy * 0.5);
  }
}
```

---

### Property 3: Relative Size Scaling Consistency

*For any* pair of CelestialBodies (A, B), the ratio of their rendered sizes SHALL be proportional to the ratio of their diameters in the data, scaled by a consistent scale factor.

**Validates: Requirements 3.2**

**Rationale**: Duy trì tỷ lệ kích thước tương đối giữa các vật thể giúp người dùng hiểu được sự khác biệt về kích thước thực, mặc dù không theo tỷ lệ thực 100%.

**Test Strategy**: Property-based test với random pairs of CelestialBodies:
```typescript
const scaleA = calculateRenderScale(bodyA.diameter);
const scaleB = calculateRenderScale(bodyB.diameter);
const renderRatio = scaleA / scaleB;
const dataRatio = bodyA.diameter / bodyB.diameter;

// Allow small tolerance for floating point
expect(renderRatio).toBeCloseTo(dataRatio, 2);
```

**Implementation Note**:
```typescript
const SIZE_SCALE_FACTOR = 0.0001; // 1 km = 0.0001 units

function calculateRenderScale(diameterKm: number): number {
  return diameterKm * SIZE_SCALE_FACTOR;
}
```


## Error Handling

### Error Categories and Strategies

#### 1. WebGL Unavailability

**Scenario**: Browser không hỗ trợ WebGL hoặc WebGL bị disable

**Detection**: Handled by `project-setup` spec

**Response**:
```typescript
// In SceneRenderer component
if (!isWebGLAvailable) {
  // Do NOT initialize Scene
  // Let project-setup handle error display
  return null;
}
```

**User Impact**: Ứng dụng không khởi động, hiển thị error message từ `project-setup`

---

#### 2. Celestial Data Load Failure

**Scenario**: File JSON không tải được (404, network error, invalid JSON)

**Detection**: `CelestialDataService.loadData()` throws error

**Response**:
```typescript
try {
  const data = await celestialDataService.loadData();
  setSceneData(data);
} catch (error) {
  setError(new Error(`Failed to load celestial data: ${error.message}`));
  // Do NOT proceed with Scene initialization
  // Display error message to user
}
```

**User Impact**: Scene không khởi tạo, hiển thị error message với retry option

**Error Message**: "Unable to load solar system data. Please check your connection and try again."

---

#### 3. Texture Load Failure

**Scenario**: Texture file không tải được cho một CelestialBody

**Detection**: `TextureLoader.load()` error callback

**Response**:
```typescript
loader.load(
  textureUrl,
  onLoad,
  onProgress,
  (error) => {
    console.warn(`Texture load failed for ${bodyName}: ${error.message}`);
    // Continue rendering with placeholder material
    // Log error for debugging but don't block rendering
  }
);
```

**User Impact**: CelestialBody hiển thị với màu placeholder thay vì texture, Scene vẫn hoạt động bình thường

**Fallback**: Use solid color material based on `data.color`

---

#### 4. Performance Degradation

**Scenario**: FPS giảm xuống dưới ngưỡng chấp nhận được (≤ 20 FPS)

**Detection**: `PerformanceMonitor` tracks FPS continuously

**Response**:
```typescript
performanceMonitor.onFPSThresholdCrossed(20, (fps) => {
  if (fps <= 20 && !qualityReduced) {
    // Automatic quality reduction
    reduceParticleCount();
    // Optionally notify user
    showPerformanceNotification();
  }
});
```

**User Impact**: 
- Particle count giảm 50% (less visual detail but smoother)
- Optional notification: "Performance mode activated for smoother experience"

**Recovery**: Quality KHÔNG tự động restore khi FPS cải thiện (per requirement 2.5)

---

#### 5. Out of Memory

**Scenario**: GPU memory exhausted (rare, usually on very old devices)

**Detection**: WebGL context lost event

**Response**:
```typescript
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  console.error('WebGL context lost');
  
  // Attempt to restore context
  setTimeout(() => {
    canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.restoreContext();
  }, 1000);
});

canvas.addEventListener('webglcontextrestored', () => {
  console.log('WebGL context restored');
  // Reinitialize Scene
  reinitializeScene();
});
```

**User Impact**: Brief freeze, then Scene reloads. If restore fails, show error message.

---

#### 6. Invalid Celestial Data

**Scenario**: JSON data có cấu trúc không hợp lệ hoặc thiếu required fields

**Detection**: Validation trong `CelestialDataService.validateAndTransform()`

**Response**:
```typescript
private validateAndTransform(rawData: any): CelestialDataSet {
  if (!rawData.sun) {
    throw new Error('Missing sun data');
  }
  
  if (!Array.isArray(rawData.planets) || rawData.planets.length !== 8) {
    throw new Error('Invalid planets data: expected 8 planets');
  }
  
  // Validate each body has required fields
  const requiredFields = ['id', 'name', 'type', 'diameter', 'orbitalRadius'];
  for (const body of [...rawData.planets, ...rawData.satellites]) {
    for (const field of requiredFields) {
      if (!(field in body)) {
        throw new Error(`Missing required field '${field}' in ${body.name || 'unknown body'}`);
      }
    }
  }
  
  return rawData as CelestialDataSet;
}
```

**User Impact**: Scene không khởi tạo, hiển thị error message

**Error Message**: "Invalid solar system data format. Please contact support."

---

### Error Boundary Implementation

```typescript
class SceneErrorBoundary extends React.Component<Props, State> {
  state = { hasError: false, error: null };
  
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Scene rendering error:', error, errorInfo);
    // Log to error tracking service (e.g., Sentry)
  }
  
  render() {
    if (this.state.hasError) {
      return (
        <ErrorDisplay 
          message="An error occurred while rendering the scene"
          error={this.state.error}
          onRetry={() => this.setState({ hasError: false, error: null })}
        />
      );
    }
    
    return this.props.children;
  }
}
```


## Testing Strategy

### Overview

Hệ thống scene-renderer sử dụng **dual testing approach** kết hợp property-based testing và example-based unit testing để đảm bảo correctness và performance:

- **Property-based tests**: Verify universal properties across nhiều inputs (camera positions, Scene states)
- **Unit tests**: Verify specific examples, edge cases, và error conditions
- **Integration tests**: Verify component interactions và end-to-end workflows
- **Performance tests**: Benchmark FPS và resource usage

### Property-Based Testing

**Library**: `fast-check` (JavaScript/TypeScript property-based testing library)

**Configuration**: Mỗi property test chạy **minimum 100 iterations** để đảm bảo coverage đầy đủ.

**Note**: Configuration checks (minimum particle counts) và integration tests (frustum culling, texture loading) được test riêng trong Unit Tests và Integration Tests sections.

#### Property Test 1: LOD Polygon Count Invariant

```typescript
describe('Property: LOD Polygon Count Invariant', () => {
  it('should never exceed 500,000 total polygons for any camera position', () => {
    fc.assert(
      fc.property(
        fc.record({
          cameraPosition: fc.tuple(
            fc.float({ min: -1000, max: 1000 }),
            fc.float({ min: -1000, max: 1000 }),
            fc.float({ min: -1000, max: 1000 })
          ),
          cameraTarget: fc.tuple(
            fc.float({ min: -100, max: 100 }),
            fc.float({ min: -100, max: 100 }),
            fc.float({ min: -100, max: 100 })
          )
        }),
        (config) => {
          const scene = initializeScene();
          scene.camera.position.set(...config.cameraPosition);
          scene.camera.lookAt(...config.cameraTarget);
          
          // Update LOD system
          scene.updateLOD();
          
          // Calculate total polygons
          const totalPolygons = scene.celestialBodies.reduce((sum, body) => {
            if (!body.visible) return sum;
            return sum + body.getCurrentPolygonCount();
          }, 0);
          
          expect(totalPolygons).toBeLessThanOrEqual(500000);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: scene-renderer, Property 1: LOD Polygon Count Invariant
```

#### Property Test 2: FPS Adaptive Particle Reduction with Idempotence

```typescript
describe('Property: FPS Adaptive Particle Reduction with Idempotence', () => {
  it('should reduce particles to 50% once when FPS <= 20, then remain constant', () => {
    fc.assert(
      fc.property(
        fc.record({
          initialParticleCount: fc.integer({ min: 10000, max: 100000 }),
          fpsSequence: fc.array(fc.float({ min: 10, max: 25 }), { minLength: 10 })
        }),
        (config) => {
          const scene = initializeScene();
          const particleSystem = scene.getParticleSystem('stars');
          particleSystem.setParticleCount(config.initialParticleCount);
          
          const originalCount = config.initialParticleCount;
          let reductionApplied = false;
          
          for (const fps of config.fpsSequence) {
            scene.performanceMonitor.simulateFPS(fps);
            
            if (fps <= 20 && !reductionApplied) {
              // First time FPS <= 20: should reduce to 50%
              expect(particleSystem.getParticleCount()).toBe(originalCount * 0.5);
              reductionApplied = true;
            } else if (fps <= 20 && reductionApplied) {
              // Subsequent times: should remain at 50% (idempotence)
              expect(particleSystem.getParticleCount()).toBe(originalCount * 0.5);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: scene-renderer, Property 2: FPS Adaptive Particle Reduction with Idempotence
```

#### Property Test 3: Relative Size Scaling Consistency

```typescript
describe('Property: Relative Size Scaling Consistency', () => {
  it('should maintain proportional size ratios between any pair of bodies', () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.constantFrom('sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'),
          fc.constantFrom('sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune')
        ).filter(([a, b]) => a !== b),
        ([bodyIdA, bodyIdB]) => {
          const scene = initializeScene();
          const bodyA = scene.getCelestialBody(bodyIdA);
          const bodyB = scene.getCelestialBody(bodyIdB);
          
          const renderRatio = bodyA.renderScale / bodyB.renderScale;
          const dataRatio = bodyA.data.diameter / bodyB.data.diameter;
          
          // Allow 1% tolerance for floating point
          expect(renderRatio).toBeCloseTo(dataRatio, 2);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: scene-renderer, Property 7: Relative Size Scaling Consistency
```


### Unit Tests (Example-Based)

#### Unit Test: Scene Initialization with Correct Structure

```typescript
describe('Scene Initialization', () => {
  it('should initialize Scene with Sun and 8 planets', () => {
    const scene = initializeScene();
    
    expect(scene.celestialBodies.size).toBe(9); // 1 Sun + 8 planets
    expect(scene.getCelestialBody('sun')).toBeDefined();
    expect(scene.getCelestialBody('mercury')).toBeDefined();
    expect(scene.getCelestialBody('neptune')).toBeDefined();
  });
  
  it('should set default camera position to view entire solar system', () => {
    const scene = initializeScene();
    
    expect(scene.camera.position.z).toBeGreaterThan(0);
    expect(scene.camera.position.y).toBeGreaterThan(0);
    // Camera should be positioned to see all planets
  });
});
```

#### Unit Test: ParticleSystem Uses BufferGeometry

```typescript
describe('ParticleSystem Implementation', () => {
  it('should use BufferGeometry for star particles', () => {
    const scene = initializeScene();
    const starSystem = scene.getParticleSystem('stars');
    
    expect(starSystem.geometry).toBeInstanceOf(THREE.BufferGeometry);
    expect(starSystem.material).toBeInstanceOf(THREE.PointsMaterial);
  });
  
  it('should use BufferGeometry for galaxy particles', () => {
    const scene = initializeScene();
    const galaxySystem = scene.getParticleSystem('galaxy');
    
    expect(galaxySystem.geometry).toBeInstanceOf(THREE.BufferGeometry);
    expect(galaxySystem.material).toBeInstanceOf(THREE.ShaderMaterial);
  });
});
```

#### Unit Test: Render Loop Uses requestAnimationFrame

```typescript
describe('Render Loop', () => {
  it('should use requestAnimationFrame for render loop', () => {
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    
    const scene = initializeScene();
    scene.startRenderLoop();
    
    expect(rafSpy).toHaveBeenCalled();
    
    scene.stopRenderLoop();
    rafSpy.mockRestore();
  });
});
```

#### Unit Test: Celestial Data Structure Validation

```typescript
describe('CelestialDataService', () => {
  it('should load and validate JSON data structure', async () => {
    const service = new CelestialDataService();
    const data = await service.loadData();
    
    expect(data.sun).toBeDefined();
    expect(data.planets).toHaveLength(8);
    expect(data.satellites.length).toBeGreaterThanOrEqual(20);
    
    // Validate required fields
    for (const body of [data.sun, ...data.planets, ...data.satellites]) {
      expect(body.id).toBeDefined();
      expect(body.name).toBeDefined();
      expect(body.type).toBeDefined();
      expect(body.diameter).toBeGreaterThan(0);
      expect(body.textureUrl).toBeDefined();
    }
  });
});
```

#### Unit Test: Scale Disclaimer Metadata

```typescript
describe('CelestialDataService', () => {
  it('should expose scale disclaimer text for celestial-body-info', () => {
    const metadata = service.getMetadata();
    expect(metadata.scaleNote).toMatch(/sizes and distances are scaled for visibility/i);
  });
});
```

### Edge Case Tests

#### Edge Case: WebGL Unavailable

```typescript
describe('WebGL Unavailability', () => {
  it('should not initialize Scene when WebGL is unavailable', () => {
    // Mock WebGL as unavailable
    const mockWebGLContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(null);
    
    const scene = initializeScene();
    
    expect(scene).toBeNull();
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('WebGL'));
    
    mockWebGLContext.mockRestore();
  });
});
```

#### Edge Case: JSON Data Load Failure

```typescript
describe('Data Load Failure', () => {
  it('should handle JSON load failure gracefully', async () => {
    // Mock fetch to fail
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));
    
    const service = new CelestialDataService();
    
    await expect(service.loadData()).rejects.toThrow('Failed to load celestial data');
  });
  
  it('should not initialize Scene when data load fails', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('404'));
    
    const { getByText } = render(<SceneRenderer />);
    
    await waitFor(() => {
      expect(getByText(/unable to load solar system data/i)).toBeInTheDocument();
    });
  });
});
```

### Integration Tests

#### Integration Test: End-to-End Scene Rendering

```typescript
describe('End-to-End Scene Rendering', () => {
  it('should render complete scene with all components', async () => {
    const { container } = render(<SceneRenderer />);
    
    // Wait for Scene to initialize
    await waitFor(() => {
      expect(container.querySelector('canvas')).toBeInTheDocument();
    });
    
    // Verify Scene contains expected objects
    const scene = getSceneInstance();
    expect(scene.celestialBodies.size).toBe(9);
    expect(scene.particleSystems.stars).toBeDefined();
    expect(scene.particleSystems.galaxy).toBeDefined();
  });
});
```

#### Integration Test: Camera Controls Integration

```typescript
describe('Camera Controls Integration', () => {
  it('should update LOD when camera moves', () => {
    const scene = initializeScene();
    const earth = scene.getCelestialBody('earth');
    
    // Move camera close to Earth
    scene.camera.position.set(10, 0, 0);
    scene.updateLOD();
    expect(earth.lodLevel).toBe(0); // High detail
    
    // Move camera far from Earth
    scene.camera.position.set(300, 0, 0);
    scene.updateLOD();
    expect(earth.lodLevel).toBe(2); // Low detail
  });
});
```

### Performance Tests

#### Performance Test: FPS Benchmark

```typescript
describe('Performance Benchmarks', () => {
  it('should maintain >= 30 FPS on standard hardware', async () => {
    const scene = initializeScene();
    const monitor = scene.performanceMonitor;
    
    // Run for 3 seconds
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const averageFPS = monitor.getAverageFPS();
    expect(averageFPS).toBeGreaterThanOrEqual(30);
  });
  
  it('should have <= 500k polygons at any time', () => {
    const scene = initializeScene();
    
    // Test multiple camera positions
    const positions = [
      [0, 0, 100],
      [0, 0, 500],
      [200, 200, 200],
      [-300, 100, -300]
    ];
    
    for (const pos of positions) {
      scene.camera.position.set(...pos);
      scene.updateLOD();
      
      const totalPolygons = scene.getTotalPolygonCount();
      expect(totalPolygons).toBeLessThanOrEqual(500000);
    }
  });
});
```

### Test Coverage Goals

- **Unit Tests**: ≥ 80% code coverage
- **Property Tests**: 100% coverage of correctness properties
- **Integration Tests**: All major component interactions
- **Performance Tests**: FPS benchmarks on target hardware

### Testing Tools

- **Test Framework**: Vitest
- **Property Testing**: fast-check
- **React Testing**: @testing-library/react
- **3D Testing**: Custom Three.js test utilities
- **Performance**: Chrome DevTools Performance API
- **CI/CD**: GitHub Actions with automated test runs


## Implementation Notes

### Performance Optimization Techniques

#### 1. LOD (Level of Detail) System

**Implementation Strategy**:
```typescript
class LODManager {
  private lodConfig: LODConfiguration;
  private frameCounter: number = 0;
  
  updateLOD(camera: THREE.Camera, bodies: CelestialBodyInstance[]) {
    // Update LOD every N frames to reduce overhead
    this.frameCounter++;
    if (this.frameCounter % this.lodConfig.updateFrequency !== 0) {
      return;
    }
    
    for (const body of bodies) {
      const distance = camera.position.distanceTo(body.mesh.position);
      const newLODLevel = this.calculateLODLevel(distance);
      
      if (newLODLevel !== body.lodLevel) {
        this.transitionLOD(body, newLODLevel);
      }
    }
  }
  
  private calculateLODLevel(distance: number): number {
    for (const level of this.lodConfig.levels) {
      if (distance >= level.minDistance && distance < level.maxDistance) {
        return level.level;
      }
    }
    return this.lodConfig.levels.length - 1; // Lowest detail
  }
  
  private transitionLOD(body: CelestialBodyInstance, newLevel: number) {
    const levelConfig = this.lodConfig.levels[newLevel];
    
    // Create new geometry
    const newGeometry = new THREE.IcosahedronGeometry(
      body.data.diameter * SIZE_SCALE_FACTOR,
      levelConfig.geometry.subdivisions
    );
    
    // Replace geometry
    body.mesh.geometry.dispose();
    body.mesh.geometry = newGeometry;
    body.lodLevel = newLevel;
  }
}
```

**Key Points**:
- Update LOD every 10 frames (not every frame) để giảm overhead
- Use IcosahedronGeometry thay vì SphereGeometry (fewer polygons, better performance)
- Dispose old geometry để tránh memory leaks

---

#### 2. Frustum Culling

**Implementation Strategy**:
```typescript
class FrustumCullingManager {
  private frustum: THREE.Frustum = new THREE.Frustum();
  private projScreenMatrix: THREE.Matrix4 = new THREE.Matrix4();
  
  updateCulling(camera: THREE.Camera, bodies: CelestialBodyInstance[]) {
    // Update frustum from camera
    this.projScreenMatrix.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse
    );
    this.frustum.setFromProjectionMatrix(this.projScreenMatrix);
    
    for (const body of bodies) {
      // Create bounding sphere
      const boundingSphere = new THREE.Sphere(
        body.mesh.position,
        body.data.diameter * SIZE_SCALE_FACTOR * 0.5
      );
      
      // Check intersection with frustum
      body.visible = this.frustum.intersectsSphere(boundingSphere);
      body.mesh.visible = body.visible;
    }
  }
}
```

**Key Points**:
- Three.js có built-in frustum culling, nhưng manual check cho very distant objects
- Use bounding spheres (faster than bounding boxes)
- Update culling mỗi frame (low overhead)

---

#### 3. ParticleSystem with BufferGeometry

**Implementation Strategy**:
```typescript
function createParticleSystem(
  particleCount: number,
  distribution: 'sphere' | 'spiral',
  radius: number
): THREE.Points {
  // Create BufferGeometry
  const geometry = new THREE.BufferGeometry();
  
  // Allocate arrays
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);
  
  // Generate particles
  for (let i = 0; i < particleCount; i++) {
    const [x, y, z] = generateParticlePosition(i, distribution, radius);
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    
    // Random colors (white to blue)
    colors[i * 3] = 0.8 + Math.random() * 0.2;
    colors[i * 3 + 1] = 0.8 + Math.random() * 0.2;
    colors[i * 3 + 2] = 1.0;
    
    // Random sizes
    sizes[i] = 1.0 + Math.random() * 2.0;
  }
  
  // Set attributes
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  
  // Create material
  const material = new THREE.ShaderMaterial({
    uniforms: {
      pointTexture: { value: createParticleTexture() }
    },
    vertexShader: particleVertexShader,
    fragmentShader: particleFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  
  return new THREE.Points(geometry, material);
}
```

**Key Points**:
- Use Float32Array cho positions, colors, sizes (efficient memory layout)
- Use ShaderMaterial với custom shaders (faster than PointsMaterial)
- Use AdditiveBlending cho glow effect
- Set depthWrite: false để tránh z-fighting

---

#### 4. Texture Lazy Loading

**Implementation Strategy**:
```typescript
function useLazyTexture(textureUrl: string, placeholderColor: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    
    loader.load(
      textureUrl,
      (loadedTexture) => {
        setTexture(loadedTexture);
        setLoading(false);
      },
      undefined,
      (error) => {
        console.error(`Failed to load texture: ${textureUrl}`, error);
        setLoading(false);
      }
    );
    
    return () => {
      if (texture) {
        texture.dispose();
      }
    };
  }, [textureUrl]);
  
  // Return placeholder material while loading
  const material = useMemo(() => {
    if (loading || !texture) {
      return new THREE.MeshStandardMaterial({ color: placeholderColor });
    }
    return new THREE.MeshStandardMaterial({ map: texture });
  }, [texture, loading, placeholderColor]);
  
  return { material, loading };
}
```

**Key Points**:
- Load textures asynchronously để không block initial render
- Use placeholder color while loading
- Dispose textures on unmount để tránh memory leaks
- Use useMemo để tránh recreate material mỗi render

---

#### 5. Adaptive Performance System

**Implementation Strategy**:
```typescript
class AdaptivePerformanceSystem {
  private performanceMonitor: PerformanceMonitor;
  private qualityReduced: boolean = false;
  private originalCounts = {
    stars: 10000,
    galaxy: 50000
  };
  
  constructor(
    private starSystem: ParticleSystemInstance,
    private galaxySystem: ParticleSystemInstance
  ) {
    this.performanceMonitor = new PerformanceMonitorImpl();
    this.setupMonitoring();
  }
  
  private setupMonitoring() {
    this.performanceMonitor.onFPSThresholdCrossed(20, (fps) => {
      if (fps <= 20 && !this.qualityReduced) {
        this.reduceQuality();
      }
    });
  }
  
  private reduceQuality() {
    console.log('Reducing quality due to low FPS');
    
    // Reduce particle counts to 50%
    this.updateParticleCount(this.starSystem, this.originalCounts.stars * 0.5);
    this.updateParticleCount(this.galaxySystem, this.originalCounts.galaxy * 0.5);
    
    this.qualityReduced = true;
    
    // Note: Do NOT restore quality automatically per requirement 2.5
  }
  
  private updateParticleCount(system: ParticleSystemInstance, newCount: number) {
    const geometry = system.points.geometry;
    const positions = geometry.attributes.position.array;
    
    // Create new smaller array
    const newPositions = new Float32Array(newCount * 3);
    
    // Copy subset of particles
    for (let i = 0; i < newCount * 3; i++) {
      newPositions[i] = positions[i];
    }
    
    // Update attribute
    geometry.setAttribute('position', new THREE.BufferAttribute(newPositions, 3));
    geometry.attributes.position.needsUpdate = true;
    
    system.particleCount = newCount;
  }
}
```

**Key Points**:
- Monitor FPS continuously với rolling window
- Reduce particle count by 50% khi FPS <= 20
- Implement idempotence: chỉ reduce một lần
- Do NOT restore quality automatically (per requirement)

---

### React Three Fiber Best Practices

#### 1. Use useFrame Hook for Animation

```typescript
function CelestialBody({ data, position }: CelestialBodyProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  // Rotation animation
  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.1;
    }
  });
  
  return (
    <mesh ref={meshRef} position={position}>
      <icosahedronGeometry args={[data.diameter * SIZE_SCALE_FACTOR, 3]} />
      <meshStandardMaterial color={data.color} />
    </mesh>
  );
}
```

#### 2. Use Suspense for Async Loading

```typescript
function SceneRenderer() {
  return (
    <Canvas>
      <Suspense fallback={<LoadingPlaceholder />}>
        <SolarSystem />
        <GalaxyRenderer />
      </Suspense>
    </Canvas>
  );
}
```

#### 3. Memoize Expensive Components

```typescript
const CelestialBody = React.memo(({ data, position, lodLevel }: CelestialBodyProps) => {
  // Component implementation
}, (prevProps, nextProps) => {
  // Custom comparison
  return prevProps.lodLevel === nextProps.lodLevel &&
         prevProps.position === nextProps.position;
});
```

#### 4. Use drei Helpers

```typescript
import { OrbitControls, Stars, PerspectiveCamera } from '@react-three/drei';

function SceneRenderer() {
  return (
    <Canvas>
      <PerspectiveCamera makeDefault position={[0, 50, 100]} />
      <OrbitControls enableDamping dampingFactor={0.05} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      
      <SolarSystem />
      <GalaxyRenderer />
    </Canvas>
  );
}
```

---

### File Structure

```
src/
├── components/
│   ├── SceneRenderer/
│   │   ├── SceneRenderer.tsx
│   │   ├── SceneRenderer.test.tsx
│   │   └── index.ts
│   ├── SolarSystem/
│   │   ├── SolarSystem.tsx
│   │   ├── SolarSystem.test.tsx
│   │   └── index.ts
│   ├── CelestialBody/
│   │   ├── CelestialBody.tsx
│   │   ├── CelestialBody.test.tsx
│   │   └── index.ts
│   ├── GalaxyRenderer/
│   │   ├── GalaxyRenderer.tsx
│   │   ├── GalaxyRenderer.test.tsx
│   │   └── index.ts
│   └── ParticleSystem/
│       ├── ParticleSystem.tsx
│       ├── ParticleSystem.test.tsx
│       └── index.ts
├── services/
│   ├── CelestialDataService.ts
│   ├── CelestialDataService.test.ts
│   ├── PerformanceMonitor.ts
│   ├── PerformanceMonitor.test.ts
│   ├── LODManager.ts
│   ├── LODManager.test.ts
│   ├── FrustumCullingManager.ts
│   └── FrustumCullingManager.test.ts
├── shaders/
│   ├── particleVertex.glsl
│   └── particleFragment.glsl
├── types/
│   ├── CelestialBody.ts
│   ├── SceneState.ts
│   └── PerformanceMetrics.ts
├── hooks/
│   ├── useLazyTexture.ts
│   ├── usePerformanceMonitor.ts
│   └── useLOD.ts
└── utils/
    ├── scaleCalculations.ts
    ├── particleGeneration.ts
    └── geometryHelpers.ts

public/
├── data/
│   └── celestial-bodies.json
└── textures/
    ├── sun.jpg
    ├── mercury.jpg
    ├── venus.jpg
    ├── earth.jpg
    ├── mars.jpg
    ├── jupiter.jpg
    ├── saturn.jpg
    ├── uranus.jpg
    ├── neptune.jpg
    └── moon.jpg
```


## Dependencies and Integration

### External Dependencies

#### Core Dependencies

```json
{
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "@react-three/fiber": "^8.17.0",
    "@react-three/drei": "^9.114.0",
    "three": "^0.170.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/three": "^0.170.0",
    "vite": "^6.0.0",
    "typescript": "^5.6.0",
    "vitest": "^2.1.0",
    "@testing-library/react": "^16.1.0",
    "fast-check": "^3.23.0"
  }
}
```

#### Dependency Justification

- **React 18+**: Required for concurrent features và Suspense
- **React Three Fiber 8+**: Latest stable version với performance improvements
- **@react-three/drei**: Helper components (OrbitControls, PerspectiveCamera, etc.)
- **Three.js 0.170+**: Khớp toolchain từ `project-setup`
- **fast-check**: Property-based testing library

---

### Integration with Other Specs

#### 1. Integration with `project-setup`

**Dependency**: scene-renderer depends on project-setup

**Integration Points**:
- **WebGL Detection**: project-setup provides `isWebGLAvailable` flag
- **Error Handling**: project-setup handles display of WebGL unavailability errors
- **Build Configuration**: project-setup configures Vite for Three.js optimization

**Interface**:
```typescript
// From project-setup
interface WebGLContext {
  isAvailable: boolean;
  version: number; // 1 or 2
  maxTextureSize: number;
  maxVertexUniforms: number;
}

// scene-renderer uses this
function SceneRenderer() {
  const webglContext = useWebGLContext(); // from project-setup
  
  if (!webglContext.isAvailable) {
    return null; // Let project-setup handle error display
  }
  
  return <Canvas>...</Canvas>;
}
```

---

#### 2. Integration with `camera-controls`

**Dependency**: camera-controls depends on scene-renderer

**Integration Points**:
- **Camera Reference**: scene-renderer exposes Camera instance
- **Scene Reference**: camera-controls needs access to Scene for raycasting
- **LOD Updates**: Camera movement triggers LOD updates
- **Frustum Culling**: Camera movement triggers frustum culling updates

**Interface**:
```typescript
// scene-renderer exposes
interface SceneContext {
  camera: THREE.Camera;
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  sceneBounds: {
    center: [number, number, number];
    solarSystemRadius: number;
    galaxyRadius: number;
  };
  getCameraBodyRefs: () => CelestialBodyRef[];
  onCameraMove: (callback: (camera: THREE.Camera) => void) => void;
}

// camera-controls uses this
function CameraControls() {
  const { camera, onCameraMove } = useSceneContext();
  
  onCameraMove((camera) => {
    // Update LOD and frustum culling
    updateLOD(camera);
    updateFrustumCulling(camera);
  });
  
  return <OrbitControls camera={camera} />;
}
```

---

#### 3. Integration with `celestial-body-info`

**Dependency**: celestial-body-info depends on scene-renderer

**Integration Points**:
- **Body Selection**: scene-renderer provides selection events
- **Body Data**: scene-renderer exposes CelestialBodyData
- **Position Tracking**: celestial-body-info needs body positions for UI overlay

**Interface**:
```typescript
// scene-renderer exposes
interface CelestialInfoSceneAdapter {
  bodies: CelestialBodyHitTarget[];
  viewMode: 'SolarSystem' | 'Galaxy';
  getInfoTargetData: (id: string) => InfoTargetData | null;
  selectedBodyId: string | null;
  onSelectedBodyChange: (id: string | null) => void;
  currentFPS: number;
}

// celestial-body-info consumes this adapter and owns InfoPanel rendering.
```

---

#### 4. Integration with `time-travel-data`

**Dependency**: time-travel-data depends on scene-renderer

**Integration Points**:
- **Orbital Animation**: time-travel-data controls orbital positions
- **Time State**: scene-renderer updates body positions based on time
- **Animation Loop**: Coordinate with render loop

**Interface**:
```typescript
// scene-renderer exposes
interface OrbitalSceneAdapter {
  bodies: OrbitalBodyRef[];
  onPositionsChange: (positions: Record<string, [number, number, number]>) => void;
}

// time-travel-data owns SimulationTime and publishes positions through this adapter.
```

---

### Context Providers

#### SceneContext Provider

```typescript
interface SceneContextValue {
  // Core references
  camera: THREE.Camera | null;
  scene: THREE.Scene | null;
  renderer: THREE.WebGLRenderer | null;
  
  // State
  initialized: boolean;
  loading: boolean;
  error: Error | null;
  
  // Performance
  currentFPS: number;
  qualityLevel: QualityLevel;
  performanceDegraded: boolean;
  
  // Selection
  selectedBodyId: string | null;
  selectBody: (bodyId: string | null) => void;
  
  // Data access
  getCelestialBody: (bodyId: string) => CelestialBodyData | null;
  getAllBodies: () => CelestialBodyData[];
  getSceneBounds: () => SceneBounds;
  getCameraBodyRefs: () => CelestialBodyRef[];
  getOrbitalBodyRefs: () => OrbitalBodyRef[];
  applyOrbitalPositions: (positions: Record<string, [number, number, number]>) => void;
  
  // Callbacks
  onCameraMove: (callback: (camera: THREE.Camera) => void) => void;
  onBodySelect: (callback: (bodyId: string | null) => void) => void;
}

const SceneContext = React.createContext<SceneContextValue | null>(null);

export function SceneProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SceneState>(initialState);
  
  const value: SceneContextValue = {
    // ... implementation
  };
  
  return (
    <SceneContext.Provider value={value}>
      {children}
    </SceneContext.Provider>
  );
}

export function useSceneContext() {
  const context = useContext(SceneContext);
  if (!context) {
    throw new Error('useSceneContext must be used within SceneProvider');
  }
  return context;
}
```

---

### Build Configuration

#### Vite Configuration for Three.js

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['three', '@react-three/fiber', '@react-three/drei']
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'three-vendor': ['three'],
          'r3f-vendor': ['@react-three/fiber', '@react-three/drei']
        }
      }
    }
  },
  assetsInclude: ['**/*.glsl', '**/*.jpg', '**/*.png']
});
```

---

## Future Enhancements

### Potential Improvements (Out of Scope for Current Spec)

1. **WebGPU Support**: Migrate to WebGPU when browser support improves
2. **Advanced Shaders**: Implement atmospheric scattering for planets
3. **Asteroid Belt**: Add asteroid belt between Mars and Jupiter
4. **Comet Trails**: Render comet trails with particle systems
5. **Planetary Rings**: Add rings for Saturn, Uranus, Neptune
6. **Realistic Lighting**: Implement physically-based rendering (PBR)
7. **Shadow Mapping**: Add shadows cast by planets
8. **Bloom Effect**: Add post-processing bloom for stars
9. **VR Support**: Add WebXR support for VR headsets
10. **Mobile Optimization**: Further optimize for mobile devices

### Performance Monitoring Dashboard (Future)

```typescript
interface PerformanceDashboard {
  fps: number;
  frameTime: number;
  drawCalls: number;
  triangles: number;
  memoryUsage: number;
  qualityLevel: QualityLevel;
  lodDistribution: { [level: number]: number };
  particleCounts: { stars: number; galaxy: number };
}
```

---

## Conclusion

Design document này cung cấp kiến trúc chi tiết cho scene-renderer spec, bao gồm:

✅ **Architecture**: Component-based với clear separation of concerns  
✅ **Components**: 7 main components với interfaces rõ ràng  
✅ **Data Models**: Typed interfaces cho tất cả data structures  
✅ **Correctness Properties**: 7 properties với property-based testing strategy  
✅ **Error Handling**: Comprehensive error handling cho tất cả failure scenarios  
✅ **Testing Strategy**: Dual approach (property-based + unit tests) với ≥80% coverage goal  
✅ **Performance Optimization**: LOD, frustum culling, BufferGeometry, adaptive quality  
✅ **Integration**: Clear interfaces cho specs phụ thuộc (camera-controls, celestial-body-info, time-travel-data)

Hệ thống được thiết kế để:
- Chạy mượt mà (≥30 FPS) trên thiết bị GPU tích hợp
- Scale tốt với nhiều objects (500k polygon limit)
- Dễ maintain và extend
- Testable với property-based testing
- Integrate tốt với các specs khác

**Next Steps**: Proceed to tasks.md creation để break down implementation thành concrete tasks.

