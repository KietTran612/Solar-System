import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CelestialBody } from '@/components/CelestialBody';
import { useSceneContext } from '@/components/SceneRenderer/SceneContext';
import { getBodyPositionAtTime } from '@/orbits/orbitalPosition';
import { celestialDataService } from '@/services/CelestialDataService';
import { LODManager } from '@/services/LODManager';
import { useSimulationTime } from '@/time/SimulationTimeProvider';
import type { CelestialBodyData, CelestialDataSet } from '@/types';
import { DEFAULT_LOD_CONFIG } from '@/types';
import { createOrbitPath } from '@/utils/geometryHelpers';
import { calculateOrbitRadius } from '@/utils/scaleCalculations';

export interface SolarSystemProps {
  onBodySelect?: (bodyId: string) => void;
  onBodyFocus?: (bodyId: string) => void;
  onBodyHoverStart?: (bodyId: string, position: { x: number; y: number }) => void;
  onBodyHoverMove?: (position: { x: number; y: number }) => void;
  onBodyHoverEnd?: (bodyId: string) => void;
  onDataLoaded?: (data: CelestialDataSet) => void;
  onError?: (error: Error) => void;
  showOrbits?: boolean;
  scaleFactor?: number;
}

interface BodyRenderInfo {
  body: CelestialBodyData;
  position: [number, number, number];
  lodLevel: number;
}

type LodLevelByBodyId = Record<string, number>;

function OrbitLine({
  radius,
  material,
  name,
}: {
  radius: number;
  material: THREE.LineBasicMaterial;
  name: string;
}) {
  const object = useMemo(() => {
    const geometry = createOrbitPath(radius);
    const line = new THREE.Line(geometry, material);
    line.name = name;
    return line;
  }, [material, name, radius]);

  return <primitive object={object} />;
}

export function SolarSystem({
  onBodySelect,
  onBodyFocus,
  onBodyHoverStart,
  onBodyHoverMove,
  onBodyHoverEnd,
  onDataLoaded,
  onError,
  showOrbits = true,
  scaleFactor = 1,
}: SolarSystemProps) {
  const { camera } = useThree();
  const { applyOrbitalPositions } = useSceneContext();
  const { currentTimeUtcMs } = useSimulationTime();
  const [data, setData] = useState<CelestialDataSet | null>(null);
  const [lodLevels, setLodLevels] = useState<LodLevelByBodyId>({});
  const frameCount = useRef(0);
  const lodManager = useMemo(() => new LODManager(DEFAULT_LOD_CONFIG), []);

  useEffect(() => {
    let disposed = false;

    celestialDataService
      .loadData()
      .then((loadedData) => {
        if (disposed) {
          return;
        }

        setData(loadedData);
        setLodLevels(
          Object.fromEntries(
            [loadedData.sun, ...loadedData.planets].map((body, index) => {
              const position = getBodyPositionAtTime(body, index, Date.now());
              return [body.id, lodManager.calculateLODLevel(camera.position.distanceTo(new THREE.Vector3(...position)))];
            }),
          ),
        );
        onDataLoaded?.(loadedData);
      })
      .catch((error: Error) => {
        if (!disposed) {
          onError?.(error);
        }
      });

    return () => {
      disposed = true;
    };
  }, [camera.position, lodManager, onDataLoaded, onError]);

  const bodyInfo = useMemo<BodyRenderInfo[]>(() => {
    if (!data) {
      return [];
    }

    return [data.sun, ...data.planets].map((body, index) => ({
      body,
      position: getBodyPositionAtTime(body, index, currentTimeUtcMs),
      lodLevel: lodLevels[body.id] ?? 0,
    }));
  }, [currentTimeUtcMs, data, lodLevels]);

  useEffect(() => {
    if (!data) {
      return;
    }

    applyOrbitalPositions(
      Object.fromEntries(bodyInfo.map((entry) => [entry.body.id, entry.position])),
    );
  }, [applyOrbitalPositions, bodyInfo, data]);

  /*
    Keep the camera-oriented LOD state separate from the time-driven position state
    so orbit motion can update continuously without waiting for LOD refreshes.
  */
  useFrame(({ camera: frameCamera }) => {
    if (!data) {
      return;
    }

    frameCount.current += 1;
    if (frameCount.current % DEFAULT_LOD_CONFIG.updateFrequency !== 0) {
      return;
    }

    setLodLevels((currentLevels) => {
      const nextLevels = Object.fromEntries(
        [data.sun, ...data.planets].map((body, index) => {
          const position = getBodyPositionAtTime(body, index, currentTimeUtcMs);
          const vector = new THREE.Vector3(...position);
          const distance = frameCamera.position.distanceTo(vector);
          return [body.id, lodManager.calculateLODLevel(distance)];
        }),
      );

      return Object.entries(nextLevels).every(([bodyId, lodLevel]) => currentLevels[bodyId] === lodLevel)
        ? currentLevels
        : nextLevels;
    });
  });

  const orbitMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#31506f',
        transparent: true,
        opacity: 0.42,
      }),
    [],
  );

  if (!data) {
    return null;
  }

  return (
    <group name="solar-system">
      {showOrbits &&
        data.planets.map((planet) => {
          return (
            <OrbitLine
              key={`orbit-${planet.id}`}
              radius={calculateOrbitRadius(planet.orbitalRadius)}
              name={`orbit-${planet.id}`}
              material={orbitMaterial}
            />
          );
        })}

      {bodyInfo.map((entry) => (
        <CelestialBody
          key={entry.body.id}
          data={entry.body}
          position={entry.position}
          lodLevel={entry.lodLevel}
          scaleFactor={scaleFactor}
          onSelect={() => onBodySelect?.(entry.body.id)}
          onFocus={() => onBodyFocus?.(entry.body.id)}
          onHoverStart={(position) => onBodyHoverStart?.(entry.body.id, position)}
          onHoverMove={onBodyHoverMove}
          onHoverEnd={() => onBodyHoverEnd?.(entry.body.id)}
        />
      ))}
    </group>
  );
}

export default SolarSystem;
