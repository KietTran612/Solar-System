import { Suspense, useCallback, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { CameraControlsProvider } from '@/camera/CameraControlsProvider';
import { CameraRig } from '@/camera/CameraRig';
import { LODController } from '@/camera/LODController';
import { InfoOverlayRoot } from '@/components/InfoOverlayRoot';
import { GalaxyRenderer } from '@/components/GalaxyRenderer';
import { LabelLayer } from '@/components/LabelLayer';
import { ParticleSystem } from '@/components/ParticleSystem';
import { SolarSystem } from '@/components/SolarSystem';
import { CelestialBodyInfoProvider } from '@/celestial-info/CelestialBodyInfoProvider';
import { GalaxyHitProxy } from '@/celestial-info/GalaxyHitProxy';
import { GlowEffectLayer } from '@/celestial-info/GlowEffectLayer';
import { MILKY_WAY_INFO } from '@/celestial-info/constants';
import { toCelestialBodyInfoData } from '@/celestial-info/infoMappers';
import { calculateOrbitRadius } from '@/utils/scaleCalculations';
import { checkWebGLSupport } from '@/utils/webgl';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import type { CelestialDataSet, InfoTargetData, ViewMode } from '@/types';
import { SceneErrorBoundary } from './SceneErrorBoundary';
import { SceneProvider, useSceneActions, useSceneContext } from './SceneContext';
import { useCameraControls } from '@/hooks/useCameraControls';
import { useCelestialBodyInfo } from '@/hooks/useCelestialBodyInfo';
import type { LODState } from '@/types';

export interface SceneRendererProps {
  onSceneReady?: () => void;
  onError?: (error: Error) => void;
  initialCameraPosition?: [number, number, number];
  enablePerformanceMonitoring?: boolean;
}

function SceneStateBridge({
  onSceneReady,
  enablePerformanceMonitoring,
}: Pick<SceneRendererProps, 'onSceneReady' | 'enablePerformanceMonitoring'>) {
  const { camera, scene, gl } = useThree();
  const actions = useSceneActions();
  const monitor = useMemo(() => new PerformanceMonitor(), []);

  useEffect(() => {
    actions.setCamera(camera);
    actions.setScene(scene);
    actions.setRenderer(gl);
    actions.setInitialized(true);
    actions.setLoading(false);
    onSceneReady?.();
  }, [actions, camera, gl, onSceneReady, scene]);

  useEffect(() => {
    if (!enablePerformanceMonitoring) {
      return undefined;
    }

    monitor.onFPSThresholdCrossed(20, () => actions.setQualityLevel('low'));
    monitor.startMonitoring();
    return () => monitor.stopMonitoring();
  }, [actions, enablePerformanceMonitoring, monitor]);

  useFrame(() => {
    actions.setCurrentFPS(Math.round(monitor.getAverageFPS() || monitor.getCurrentFPS()));
  });

  return null;
}

function SceneContents({ onError }: { onError?: (error: Error) => void }) {
  const context = useSceneContext();
  const actions = useSceneActions();
  const cameraControls = useCameraControls();
  const celestialInfo = useCelestialBodyInfo();
  const { applyOrbitalPositions } = context;

  const handleDataLoaded = useCallback(
    (dataSet: CelestialDataSet) => {
      const bodies = [dataSet.sun, ...dataSet.planets];
      const bodyPositions = Object.fromEntries(
        bodies.map((body, index) => [
          body.id,
          body.type === 'star'
            ? ([0, 0, 0] as [number, number, number])
            : ([
                Math.cos(index * 0.78) * calculateOrbitRadius(body.orbitalRadius),
                0,
                Math.sin(index * 0.78) * calculateOrbitRadius(body.orbitalRadius),
              ] as [number, number, number]),
        ]),
      );

      const satellitePositions = Object.fromEntries(
        dataSet.satellites.map((planet) => [
          planet.id,
          [planet.orbitalRadius, 0, 0] as [number, number, number],
        ]),
      );

      actions.setDataSet(dataSet);
      applyOrbitalPositions({
        ...bodyPositions,
        ...satellitePositions,
      });
    },
    [actions, applyOrbitalPositions],
  );

  const handleError = useCallback(
    (error: Error) => {
      console.error(error);
      onError?.(error);
    },
    [onError],
  );

  return (
    <>
      <color attach="background" args={['#02040a']} />
      <ambientLight intensity={0.34} />
      <directionalLight position={[10, 12, 8]} intensity={1.25} />
      <pointLight position={[0, 0, 0]} intensity={2.8} distance={180} color="#ffcc66" />
      <ParticleSystem particleCount={10_000} radius={1800} />
      <GalaxyRenderer particleCount={50_000} />
      <GalaxyHitProxy />
      <GlowEffectLayer />
      <SolarSystem
        onBodySelect={celestialInfo.selectBody}
        onBodyFocus={cameraControls.focusBody}
        onBodyHoverStart={celestialInfo.startHover}
        onBodyHoverMove={celestialInfo.moveHover}
        onBodyHoverEnd={celestialInfo.endHover}
        onDataLoaded={handleDataLoaded}
        onError={handleError}
        showOrbits
      />
    </>
  );
}

function CameraControlledScene({ onError }: { onError?: (error: Error) => void }) {
  const context = useSceneContext();
  const celestialInfo = useCelestialBodyInfo();
  const { scene } = useThree();

  const handleLODChange = (lodStates: LODState[]) => {
    const visibilityById = new Map(lodStates.map((state) => [state.bodyId, state.visible]));
    scene.traverse((object) => {
      const visible = visibilityById.get(object.name);
      if (visible !== undefined) {
        object.visible = visible;
      }
    });
  };

  return (
    <CameraControlsProvider
      bodies={context.getCameraBodyRefs()}
      sceneBounds={context.getSceneBounds()}
      selectedBodyId={context.selectedBodyId}
      performanceDegraded={context.performanceDegraded}
      onLODChange={handleLODChange}
    >
      <CameraRig />
      <CameraInfoBridge onViewModeChange={celestialInfo.setViewMode} />
      <LODController />
      <LabelLayer />
      <Suspense fallback={null}>
        <SceneContents onError={onError} />
      </Suspense>
    </CameraControlsProvider>
  );
}

function CameraInfoBridge({
  onViewModeChange,
}: {
  onViewModeChange: (viewMode: ViewMode) => void;
}) {
  const { viewMode } = useCameraControls();

  useEffect(() => {
    onViewModeChange(viewMode);
  }, [onViewModeChange, viewMode]);

  return null;
}

function InfoAwareCanvas({
  onSceneReady,
  onError,
  initialCameraPosition,
  enablePerformanceMonitoring,
}: Required<Pick<SceneRendererProps, 'initialCameraPosition' | 'enablePerformanceMonitoring'>> &
  Pick<SceneRendererProps, 'onSceneReady' | 'onError'>) {
  const celestialInfo = useCelestialBodyInfo();

  return (
    <Canvas
      className="scene-canvas"
      dpr={[1, 2]}
      frameloop="always"
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={celestialInfo.clearSelection}
    >
      <PerspectiveCamera
        makeDefault
        position={initialCameraPosition}
        fov={58}
        near={0.1}
        far={120000}
      />
      <SceneStateBridge
        onSceneReady={onSceneReady}
        enablePerformanceMonitoring={enablePerformanceMonitoring}
      />
      <CameraControlledScene onError={onError} />
    </Canvas>
  );
}

function SceneWithInfoOverlay({
  onSceneReady,
  onError,
  initialCameraPosition,
  enablePerformanceMonitoring,
}: Required<Pick<SceneRendererProps, 'initialCameraPosition' | 'enablePerformanceMonitoring'>> &
  Pick<SceneRendererProps, 'onSceneReady' | 'onError'>) {
  const context = useSceneContext();

  const getInfoTargetData = useMemo(
    () =>
      (id: string): InfoTargetData | null => {
        if (id === MILKY_WAY_INFO.id) {
          return MILKY_WAY_INFO;
        }

        const body = context.getCelestialBody(id);
        return body ? toCelestialBodyInfoData(body) : null;
      },
    [context],
  );

  return (
    <CelestialBodyInfoProvider
      viewMode="SolarSystem"
      getInfoTargetData={getInfoTargetData}
      onSelectedBodyChange={context.selectBody}
    >
      <InfoAwareCanvas
        onSceneReady={onSceneReady}
        onError={onError}
        initialCameraPosition={initialCameraPosition}
        enablePerformanceMonitoring={enablePerformanceMonitoring}
      />
      <InfoOverlayRoot currentFPS={context.currentFPS} />
    </CelestialBodyInfoProvider>
  );
}

export function SceneRenderer({
  onSceneReady,
  onError,
  initialCameraPosition = [0, 50, 100],
  enablePerformanceMonitoring = true,
}: SceneRendererProps) {
  const webglSupport = checkWebGLSupport();

  if (!webglSupport.supported) {
    console.error('SceneRenderer skipped: WebGL is unavailable');
    return null;
  }

  return (
    <SceneErrorBoundary>
      <SceneProvider>
        <SceneWithInfoOverlay
          onSceneReady={onSceneReady}
          onError={onError}
          initialCameraPosition={initialCameraPosition}
          enablePerformanceMonitoring={enablePerformanceMonitoring}
        />
      </SceneProvider>
    </SceneErrorBoundary>
  );
}

export default SceneRenderer;
