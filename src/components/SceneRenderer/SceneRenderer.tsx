import { Suspense, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { GalaxyRenderer } from '@/components/GalaxyRenderer';
import { ParticleSystem } from '@/components/ParticleSystem';
import { SolarSystem } from '@/components/SolarSystem';
import { checkWebGLSupport } from '@/utils/webgl';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import type { CelestialDataSet } from '@/types';
import { SceneErrorBoundary } from './SceneErrorBoundary';
import { SceneProvider, useSceneActions, useSceneContext } from './SceneContext';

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

  const handleDataLoaded = (dataSet: CelestialDataSet) => {
    const planetPositions = Object.fromEntries(
      dataSet.planets.map((planet) => [
        planet.id,
        [planet.orbitalRadius, 0, 0] as [number, number, number],
      ]),
    );

    actions.setDataSet(dataSet);
    context.applyOrbitalPositions({
      sun: [0, 0, 0],
      ...planetPositions,
    });
  };

  const handleError = (error: Error) => {
    console.error(error);
    onError?.(error);
  };

  return (
    <>
      <color attach="background" args={['#02040a']} />
      <ambientLight intensity={0.34} />
      <directionalLight position={[10, 12, 8]} intensity={1.25} />
      <pointLight position={[0, 0, 0]} intensity={2.8} distance={180} color="#ffcc66" />
      <ParticleSystem particleCount={10_000} radius={1800} />
      <GalaxyRenderer particleCount={50_000} />
      <SolarSystem
        onBodySelect={context.selectBody}
        onDataLoaded={handleDataLoaded}
        onError={handleError}
        showOrbits
      />
    </>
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
        <Canvas
          className="scene-canvas"
          dpr={[1, 2]}
          frameloop="always"
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <PerspectiveCamera
            makeDefault
            position={initialCameraPosition}
            fov={58}
            near={0.1}
            far={5000}
          />
          <SceneStateBridge
            onSceneReady={onSceneReady}
            enablePerformanceMonitoring={enablePerformanceMonitoring}
          />
          <Suspense fallback={null}>
            <SceneContents onError={onError} />
          </Suspense>
        </Canvas>
      </SceneProvider>
    </SceneErrorBoundary>
  );
}

export default SceneRenderer;
