# Implementation Plan: Scene Renderer

## Overview

Hệ thống scene-renderer xây dựng nền tảng render 3D cho ứng dụng Solar System & Galaxy Simulator sử dụng React + React Three Fiber + Three.js. Implementation bao gồm 7 components chính với tối ưu hóa hiệu năng thông qua LOD, Frustum Culling, và ParticleSystem với BufferGeometry.

**Technology Stack**: React 18+, React Three Fiber v8+, Three.js 0.170+, TypeScript, Vite 6+, Vitest

**Key Features**:
- Scene 3D với Sun + 8 planets + Milky Way galaxy
- LOD system đảm bảo ≤ 500k polygons
- Adaptive quality adjustment khi FPS ≤ 20
- Lazy texture loading
- Property-based testing với fast-check

## Tasks

- [x] 1. Setup project structure and dependencies
  - Install React Three Fiber, Three.js, @react-three/drei
  - Reuse testing dependencies from project-setup (Vitest, @testing-library/react, fast-check)
  - Create directory structure (components/, services/, types/, hooks/, shaders/, utils/)
  - Setup TypeScript configuration for Three.js types
  - _Requirements: 1.1, 1.6_

- [x] 2. Create static celestial data JSON file
  - [x] 2.1 Create `/public/data/celestial-bodies.json` with Sun, 8 planets, and 20+ satellites
    - Include all required fields: id, name, type, mass, diameter, surfaceTemperature, orbitalRadius, orbitalPeriod, rotationPeriod, textureUrl, color, description
    - Apply scale factors (size: 0.0001, distance: 0.1) for visibility
    - Add metadata section with version and scale notes
    - _Requirements: 3.1, 3.2_
  
  - [x] 2.2 Create placeholder texture files in `/public/textures/`
    - Create placeholder images for sun.jpg, mercury.jpg, venus.jpg, earth.jpg, mars.jpg, jupiter.jpg, saturn.jpg, uranus.jpg, neptune.jpg, moon.jpg
    - Use solid colors matching the color field in JSON data
    - _Requirements: 1.1_

- [x] 3. Implement TypeScript type definitions
  - [x] 3.1 Create `types/CelestialBody.ts` with interfaces
    - Define CelestialBodyData, CelestialBodyType, CelestialDataSet interfaces
    - Define CelestialBodyInstance interface
    - _Requirements: 3.1_
  
  - [x] 3.2 Create `types/SceneState.ts` with state interfaces
    - Define SceneState, QualityLevel, ParticleSystemInstance interfaces
    - _Requirements: 1.1, 2.4_
  
  - [x] 3.3 Create `types/PerformanceMetrics.ts` and `types/LODConfiguration.ts`
    - Define PerformanceMetrics, LODConfiguration, LODLevel interfaces
    - Define DEFAULT_LOD_CONFIG constant
    - _Requirements: 2.1_

- [x] 4. Implement CelestialDataService
  - [x] 4.1 Create `services/CelestialDataService.ts` with data loading logic
    - Implement loadData() method with fetch and error handling
    - Implement validateAndTransform() method to validate JSON structure
    - Implement getCelestialBody(), getAllBodies(), getSun(), getPlanets(), getSatellites() methods
    - Add caching with Map<string, CelestialBodyData>
    - _Requirements: 3.1, 3.4_
  
  - [x]* 4.2 Write unit tests for CelestialDataService
    - Test successful data loading and validation
    - Test error handling for 404, network errors, invalid JSON
    - Test cache functionality
    - Test required fields validation (id, name, type, diameter, orbitalRadius)
    - _Requirements: 3.1, 3.4_

- [x] 5. Implement PerformanceMonitor service
  - [x] 5.1 Create `services/PerformanceMonitor.ts` with FPS tracking
    - Implement startMonitoring() and stopMonitoring() methods using requestAnimationFrame
    - Implement getCurrentFPS() and getAverageFPS() with rolling window (60 frames)
    - Implement onFPSThresholdCrossed() callback system
    - Implement hysteresis logic to prevent oscillation (STABLE_FRAMES_REQUIRED = 180)
    - _Requirements: 2.4, 2.5_
  
  - [x]* 5.2 Write unit tests for PerformanceMonitor
    - Test FPS calculation accuracy
    - Test threshold callback triggering
    - Test hysteresis prevents rapid toggling
    - _Requirements: 2.4, 2.5_

- [x] 6. Implement LOD and Frustum Culling managers
  - [x] 6.1 Create `services/LODManager.ts` with LOD system
    - Implement updateLOD() method with frame-based update frequency (every 10 frames)
    - Implement calculateLODLevel() based on camera distance (0-50: level 0, 50-200: level 1, 200+: level 2)
    - Implement transitionLOD() to swap geometry (IcosahedronGeometry with subdivisions 5, 3, 1)
    - Dispose old geometry to prevent memory leaks
    - _Requirements: 2.1_
  
  - [x] 6.2 Create `services/FrustumCullingManager.ts` with culling logic
    - Implement updateCulling() method using THREE.Frustum
    - Create bounding spheres for each celestial body
    - Check frustum intersection and update visibility
    - _Requirements: 2.2_
  
  - [x]* 6.3 Write unit tests for LOD and Frustum Culling
    - Test LOD level calculation for various distances
    - Test geometry transition and disposal
    - Test frustum culling visibility updates
    - _Requirements: 2.1, 2.2_

- [x] 7. Implement ParticleSystem component
  - [x] 7.1 Create `components/ParticleSystem/ParticleSystem.tsx`
    - Implement sphere distribution algorithm for background stars
    - Create BufferGeometry with position, color, size attributes using Float32Array
    - Use PointsMaterial or ShaderMaterial for rendering
    - Support dynamic particle count adjustment
    - _Requirements: 1.2, 2.3_
  
  - [x] 7.2 Create custom particle shaders (optional)
    - Create `shaders/particleVertex.glsl` with size attenuation
    - Create `shaders/particleFragment.glsl` with circular shape and alpha
    - _Requirements: 2.3_
  
  - [x]* 7.3 Write unit tests for ParticleSystem
    - Test BufferGeometry creation with correct attributes
    - Test particle count matches props
    - Test sphere distribution generates valid positions
    - _Requirements: 1.2, 2.3_

- [x] 8. Implement GalaxyRenderer component
  - [x] 8.1 Create `components/GalaxyRenderer/GalaxyRenderer.tsx`
    - Implement spiral galaxy distribution algorithm (4 spiral arms)
    - Generate 50,000 particles with position and color attributes
    - Apply white-to-blue gradient based on radius
    - Create BufferGeometry with Float32Array
    - Use ShaderMaterial with custom shaders
    - _Requirements: 1.3_
  
  - [x]* 8.2 Write unit tests for GalaxyRenderer
    - Test spiral distribution generates 4 arms
    - Test particle count matches props (default 50,000)
    - Test color gradient calculation
    - Test BufferGeometry creation
    - _Requirements: 1.3_

- [x] 9. Implement CelestialBody component with LOD and texture loading
  - [x] 9.1 Create `hooks/useLazyTexture.ts` custom hook
    - Implement async texture loading with TextureLoader
    - Return placeholder material while loading (MeshStandardMaterial with color)
    - Handle load errors gracefully (keep placeholder)
    - Dispose texture on unmount
    - _Requirements: 2.6_
  
  - [x] 9.2 Create `components/CelestialBody/CelestialBody.tsx`
    - Accept props: data, position, lodLevel, onSelect, scaleFactor
    - Use useLazyTexture hook for texture loading
    - Render IcosahedronGeometry based on lodLevel
    - Handle click events for selection
    - Implement rotation animation with useFrame hook
    - _Requirements: 1.1, 2.1, 2.6_
  
  - [ ]* 9.3 Write unit tests for CelestialBody
    - Test LOD geometry changes based on lodLevel prop
    - Test texture loading states (loading, loaded, error)
    - Test click event triggers onSelect callback
    - Test placeholder material while texture loads
    - _Requirements: 1.1, 2.1, 2.6_

- [x] 10. Implement SolarSystem component
  - [x] 10.1 Create `components/SolarSystem/SolarSystem.tsx`
    - Load celestial data via CelestialDataService on mount
    - Instantiate CelestialBody components for Sun and 8 planets
    - Render orbit paths using Line geometry (THREE.BufferGeometry with LineBasicMaterial)
    - Calculate scale factors for visibility
    - Manage LOD levels based on camera distance using LODManager
    - Handle body selection events
    - _Requirements: 1.1, 2.1_
  
  - [ ]* 10.2 Write unit tests for SolarSystem
    - Test data loading and error handling
    - Test correct number of CelestialBody instances (9: Sun + 8 planets)
    - Test orbit rendering when showOrbits=true
    - Test LOD updates on camera movement
    - Test body selection callback
    - _Requirements: 1.1, 2.1_

- [x] 11. Implement SceneRenderer main component
  - [x] 11.1 Create `components/SceneRenderer/SceneRenderer.tsx`
    - Initialize React Three Fiber Canvas with optimal settings (dpr=[1,2], frameloop="always")
    - Setup default lighting (ambientLight + directionalLight)
    - Setup default PerspectiveCamera at position [0, 50, 100]
    - Mount SolarSystem and GalaxyRenderer components
    - Check WebGL availability (from project-setup)
    - Integrate with PerformanceMonitor
    - _Requirements: 1.1, 1.4, 1.5, 1.6_
  
  - [x] 11.2 Create SceneContext provider
    - Provide camera, scene, renderer references
    - Provide state: initialized, loading, error, currentFPS, qualityLevel
    - Provide selection state and callbacks
    - Provide data access methods (getCelestialBody, getAllBodies)
    - _Requirements: 1.1_
  
  - [x] 11.3 Create SceneErrorBoundary component
    - Implement getDerivedStateFromError and componentDidCatch
    - Display error message with retry option
    - Log errors to console
    - _Requirements: 1.6_
  
  - [ ]* 11.4 Write integration tests for SceneRenderer
    - Test Scene initialization with all components
    - Test WebGL unavailability handling
    - Test error boundary catches rendering errors
    - Test SceneContext provides correct values
    - _Requirements: 1.1, 1.6_

- [x] 12. Implement adaptive performance system
  - [x] 12.1 Create `services/AdaptivePerformanceSystem.ts`
    - Integrate PerformanceMonitor with ParticleSystem instances
    - Implement reduceQuality() method to reduce particle counts to 50%
    - Implement idempotence: only reduce once when FPS ≤ 20
    - Do NOT restore quality automatically (per requirement 2.5)
    - Update particle BufferGeometry with new smaller arrays
    - _Requirements: 2.4, 2.5_
  
  - [x]* 12.2 Write unit tests for AdaptivePerformanceSystem
    - Test particle reduction triggers when FPS ≤ 20
    - Test particle count reduces to exactly 50%
    - Test idempotence: multiple triggers don't reduce further
    - Test quality does NOT restore while FPS ≤ 20
    - _Requirements: 2.4, 2.5_

- [ ] 13. Checkpoint - Verify core rendering functionality
  - Run the application and verify Scene renders with Sun, 8 planets, stars, and galaxy
  - Verify textures load (or placeholders show while loading)
  - Verify FPS is ≥ 30 on standard hardware
  - Ensure all tests pass, ask the user if questions arise

- [x] 14. Implement utility functions
  - [x] 14.1 Create `utils/scaleCalculations.ts`
    - Implement calculateRenderScale() function (diameter * SIZE_SCALE_FACTOR)
    - Define SIZE_SCALE_FACTOR = 0.0001 and DISTANCE_SCALE_FACTOR = 0.1
    - _Requirements: 3.2_
  
  - [x] 14.2 Create `utils/particleGeneration.ts`
    - Implement generateSphereDistribution() for background stars
    - Implement generateSpiralGalaxyDistribution() for galaxy
    - _Requirements: 1.2, 1.3_
  
  - [x] 14.3 Create `utils/geometryHelpers.ts`
    - Implement createOrbitPath() for orbit lines
    - Implement calculatePolygonCount() for LOD monitoring
    - _Requirements: 1.1, 2.1_

- [x] 15. Write property-based tests
  - [x]* 15.1 Write property test for LOD Polygon Count Invariant
    - **Property 1: LOD Polygon Count Invariant**
    - **Validates: Requirements 2.1**
    - Use fast-check to generate random camera positions
    - Calculate total polygon count after LOD update
    - Assert totalPolygons ≤ 500,000 for all camera positions
    - Run 100 iterations minimum
    - _Requirements: 2.1_
  
  - [x]* 15.2 Write property test for FPS Adaptive Particle Reduction with Idempotence
    - **Property 2: FPS Adaptive Particle Reduction with Idempotence**
    - **Validates: Requirements 2.4, 2.5**
    - Use fast-check to generate random initial particle counts and FPS sequences
    - Mock FPS counter returning ≤ 20
    - Verify particle count reduces to 50% on first trigger
    - Verify particle count remains at 50% on subsequent triggers (idempotence)
    - Verify particle count does NOT increase while FPS ≤ 20
    - Run 100 iterations minimum
    - _Requirements: 2.4, 2.5_
  
  - [x]* 15.3 Write property test for Relative Size Scaling Consistency
    - **Property 3: Relative Size Scaling Consistency**
    - **Validates: Requirements 3.2**
    - Use fast-check to generate random pairs of celestial bodies
    - Calculate render ratio and data ratio
    - Assert renderRatio ≈ dataRatio (within 1% tolerance)
    - Run 100 iterations minimum
    - _Requirements: 3.2_

- [ ] 16. Write example-based unit tests
  - [ ]* 16.1 Write unit test for Scene initialization structure
    - Test Scene contains exactly 9 celestial bodies (Sun + 8 planets)
    - Test default camera position allows viewing entire solar system
    - Test Sun, Mercury, and Neptune are defined
    - _Requirements: 1.1, 1.4_
  
  - [ ]* 16.2 Write unit test for ParticleSystem uses BufferGeometry
    - Test star ParticleSystem uses BufferGeometry and PointsMaterial
    - Test galaxy ParticleSystem uses BufferGeometry and ShaderMaterial
    - _Requirements: 1.2, 1.3, 2.3_
  
  - [ ]* 16.3 Write unit test for render loop uses requestAnimationFrame
    - Spy on window.requestAnimationFrame
    - Start render loop and verify RAF is called
    - _Requirements: 2.7_
  
  - [ ]* 16.4 Write unit test for celestial data validation
    - Test loadData() returns sun, 8 planets, 20+ satellites
    - Test all bodies have required fields (id, name, type, diameter, textureUrl)
    - _Requirements: 3.1_

- [ ] 17. Write edge case and error handling tests
  - [ ]* 17.1 Write test for WebGL unavailability
    - Mock WebGL context as unavailable
    - Verify SceneRenderer returns null
    - Verify error is logged
    - _Requirements: 1.6_
  
  - [ ]* 17.2 Write test for JSON data load failure
    - Mock fetch to fail with network error
    - Verify error message displays "Unable to load solar system data"
    - Verify Scene does not initialize
    - _Requirements: 3.4_
  
  - [ ]* 17.3 Write test for texture load failure
    - Mock TextureLoader to fail
    - Verify CelestialBody continues rendering with placeholder material
    - Verify error is logged but doesn't block rendering
    - _Requirements: 2.6_

- [ ] 18. Write integration tests
  - [ ]* 18.1 Write end-to-end Scene rendering test
    - Render SceneRenderer component
    - Wait for Scene initialization
    - Verify canvas element exists
    - Verify Scene contains 9 celestial bodies, stars, and galaxy
    - _Requirements: 1.1, 1.2, 1.3_
  
  - [ ]* 18.2 Write camera movement LOD update test
    - Initialize Scene
    - Move camera close to Earth (distance < 50)
    - Verify Earth LOD level = 0 (high detail)
    - Move camera far from Earth (distance > 200)
    - Verify Earth LOD level = 2 (low detail)
    - _Requirements: 2.1_

- [x] 19. Expose scale disclaimer metadata for celestial-body-info
  - [x] 19.1 Add scale disclaimer metadata to celestial data service/context
    - Expose text: "Sizes and distances are scaled for visibility, not to real proportions"
    - Do not create or render InfoPanel in scene-renderer
    - _Requirements: 3.3_
  
  - [x]* 19.2 Write unit test for scale disclaimer metadata
    - Test CelestialDataService or SceneContext exposes disclaimer text
    - Test text matches requirement wording
    - _Requirements: 3.3_

- [ ] 20. Performance optimization and final integration
  - [ ] 20.1 Optimize render loop and memory management
    - Ensure geometry disposal on LOD transitions
    - Ensure texture disposal on unmount
    - Verify no memory leaks with Chrome DevTools
    - _Requirements: 2.1, 2.6_
  
  - [x] 20.2 Configure Vite for Three.js optimization
    - Add Three.js to optimizeDeps.include
    - Configure manual chunks for three-vendor and r3f-vendor
    - Add .glsl files to assetsInclude
    - _Requirements: 1.1_
  
  - [ ] 20.3 Verify performance benchmarks
    - Test FPS ≥ 30 on standard hardware (integrated GPU)
    - Test total polygon count ≤ 500k at all times
    - Test adaptive quality reduces particles when FPS ≤ 20
    - _Requirements: 1.5, 2.1, 2.4_

- [ ] 21. Final checkpoint - Complete system verification
  - Run all tests (unit, property-based, integration, edge cases)
  - Verify test coverage ≥ 80%
  - Verify all 3 correctness properties pass with 100 iterations
  - Run application and verify smooth rendering (≥30 FPS)
  - Verify adaptive quality triggers correctly when FPS drops
  - Ensure all tests pass, ask the user if questions arise

## Notes

- Tasks marked with `*` are optional test-related sub-tasks and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property-based tests validate universal correctness properties with 100+ iterations
- Unit tests validate specific examples and edge cases
- Integration tests validate component interactions
- Checkpoints ensure incremental validation at key milestones
- LOD system is critical for performance: must maintain ≤ 500k polygons at all times
- Adaptive quality system must implement idempotence to prevent particle count reaching zero
- All geometry and textures must be disposed properly to prevent memory leaks
