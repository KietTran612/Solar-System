/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type * as THREE from 'three';
import { celestialDataService } from '@/services/CelestialDataService';
import type {
  CelestialBodyRef,
  CelestialDataSet,
  OrbitalBodyRef,
  QualityLevel,
  SceneBounds,
  SceneContextValue,
} from '@/types';
import { calculateRenderScale } from '@/utils/scaleCalculations';

const DEFAULT_SCENE_BOUNDS: SceneBounds = {
  center: [0, 0, 0],
  solarSystemRadius: 310,
  galaxyRadius: 1500,
};

const SceneContext = createContext<SceneContextValue | null>(null);

export interface SceneProviderProps {
  children: React.ReactNode;
}

export function SceneProvider({ children }: SceneProviderProps) {
  const [camera, setCamera] = useState<THREE.Camera | null>(null);
  const [scene, setScene] = useState<THREE.Scene | null>(null);
  const [renderer, setRenderer] = useState<THREE.WebGLRenderer | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [currentFPS, setCurrentFPS] = useState(0);
  const [qualityLevel, setQualityLevel] = useState<QualityLevel>('high');
  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(null);
  const [dataSet, setDataSet] = useState<CelestialDataSet | null>(null);
  const [, setPositionVersion] = useState(0);
  const bodyPositions = useRef<Record<string, [number, number, number]>>({});
  const cameraMoveCallbacks = useRef(new Set<(camera: THREE.Camera) => void>());
  const bodySelectCallbacks = useRef(new Set<(bodyId: string | null) => void>());

  const applyOrbitalPositions = useCallback((positions: Record<string, [number, number, number]>) => {
    bodyPositions.current = { ...bodyPositions.current, ...positions };
    setPositionVersion((version) => version + 1);
  }, []);

  const actions = useMemo<SceneContextActionsProps>(
    () => ({
      setCamera,
      setCurrentFPS,
      setDataSet,
      setError,
      setInitialized,
      setLoading,
      setQualityLevel,
      setRenderer,
      setScene,
    }),
    [],
  );

  const value = useMemo<SceneContextValue>(
    () => ({
      camera,
      scene,
      renderer,
      initialized,
      loading,
      error,
      currentFPS,
      averageFPS: currentFPS,
      qualityLevel,
      performanceDegraded: qualityLevel !== 'high',
      selectedBodyId,
      selectBody: (bodyId: string | null) => {
        setSelectedBodyId(bodyId);
        for (const callback of bodySelectCallbacks.current) {
          callback(bodyId);
        }
      },
      getCelestialBody: (bodyId: string) => celestialDataService.getCelestialBody(bodyId),
      getAllBodies: () => celestialDataService.getAllBodies(),
      getSceneBounds: () => DEFAULT_SCENE_BOUNDS,
      getCameraBodyRefs: () =>
        celestialDataService.getAllBodies().map<CelestialBodyRef>((body) => ({
          id: body.id,
          name: body.name,
          type: body.type,
          parentId: body.parentId,
          position: bodyPositions.current[body.id] ?? [0, 0, 0],
          radius: calculateRenderScale(body.diameter),
          visible: true,
          selected: body.id === selectedBodyId,
        })),
      getOrbitalBodyRefs: () =>
        celestialDataService.getAllBodies().map<OrbitalBodyRef>((body) => ({
          id: body.id,
          name: body.name,
          type: body.type,
          parentId: body.parentId,
          position: bodyPositions.current[body.id] ?? [0, 0, 0],
          radius: body.diameter,
          orbitalRadius: body.orbitalRadius,
          orbitalPeriod: body.orbitalPeriod,
          visible: true,
          priority: body.type === 'planet' || body.id === selectedBodyId,
        })),
      applyOrbitalPositions,
      onCameraMove: (callback: (camera: THREE.Camera) => void) => {
        cameraMoveCallbacks.current.add(callback);
        return () => cameraMoveCallbacks.current.delete(callback);
      },
      onBodySelect: (callback: (bodyId: string | null) => void) => {
        bodySelectCallbacks.current.add(callback);
        return () => bodySelectCallbacks.current.delete(callback);
      },
    }),
    [
      camera,
      currentFPS,
      error,
      applyOrbitalPositions,
      initialized,
      loading,
      qualityLevel,
      renderer,
      scene,
      selectedBodyId,
    ],
  );

  return (
    <actionsContext.Provider value={actions}>
      <SceneContext.Provider value={value}>
        {children}
        <span data-scene-data-loaded={dataSet ? 'true' : 'false'} hidden />
      </SceneContext.Provider>
    </actionsContext.Provider>
  );
}

interface SceneContextActionsProps {
  setCamera: (camera: THREE.Camera | null) => void;
  setScene: (scene: THREE.Scene | null) => void;
  setRenderer: (renderer: THREE.WebGLRenderer | null) => void;
  setInitialized: (initialized: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: Error | null) => void;
  setCurrentFPS: (fps: number) => void;
  setQualityLevel: (qualityLevel: QualityLevel) => void;
  setDataSet: (dataSet: CelestialDataSet | null) => void;
}

const actionsContext = createContext<SceneContextActionsProps | null>(null);

export function useSceneActions(): SceneContextActionsProps {
  const context = useContext(actionsContext);
  if (!context) {
    throw new Error('useSceneActions must be used within SceneProvider');
  }
  return context;
}

export function useSceneContext(): SceneContextValue {
  const context = useContext(SceneContext);
  if (!context) {
    throw new Error('useSceneContext must be used within SceneProvider');
  }
  return context;
}
