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
import { calculateOrbitRadius, calculateRenderScale } from '@/utils/scaleCalculations';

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

const MS_PER_DAY = 24 * 60 * 60 * 1_000;
const J2000_UTC_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
const FEATURED_SATELLITE_IDS = new Set([
  'moon',
  'phobos',
  'deimos',
  'io',
  'europa',
  'ganymede',
  'callisto',
  'titan',
  'triton',
]);

function getSatelliteOrbitRadius(parent: CelestialBodyData, satellite: CelestialBodyData) {
  const parentRadius = calculateRenderScale(parent.diameter);
  const satelliteRadius = calculateRenderScale(satellite.diameter);
  const visibleOrbitRadius = calculateOrbitRadius(satellite.orbitalRadius) * 80;
  const minimumOrbitRadius = parentRadius + satelliteRadius + 0.55;
  const maximumOrbitRadius = Math.max(parentRadius * 6, minimumOrbitRadius);

  return Math.min(Math.max(visibleOrbitRadius, minimumOrbitRadius), maximumOrbitRadius);
}

function getSatelliteOffsetAtTime(
  parent: CelestialBodyData,
  satellite: CelestialBodyData,
  index: number,
  timestampUtcMs: number,
): [number, number, number] {
  const radius = getSatelliteOrbitRadius(parent, satellite);
  const orbitalPeriodDays = Math.abs(satellite.orbitalPeriod);
  const baseAngle = index * 1.37;

  if (!Number.isFinite(orbitalPeriodDays) || orbitalPeriodDays <= 0) {
    return [Math.cos(baseAngle) * radius, 0, Math.sin(baseAngle) * radius];
  }

  const elapsedDays = (timestampUtcMs - J2000_UTC_MS) / MS_PER_DAY;
  const orbitDirection = satellite.orbitalPeriod < 0 ? -1 : 1;
  const angle = baseAngle + orbitDirection * (elapsedDays / orbitalPeriodDays) * Math.PI * 2;
  const inclination = THREE.MathUtils.degToRad(satellite.orbitalInclination || 0);

  return [
    Math.cos(angle) * radius,
    Math.sin(inclination) * Math.sin(angle) * radius,
    Math.cos(inclination) * Math.sin(angle) * radius,
  ];
}

function OrbitLine({
  radius,
  material,
  name,
  position = [0, 0, 0],
}: {
  radius: number;
  material: THREE.LineBasicMaterial;
  name: string;
  position?: [number, number, number];
}) {
  const object = useMemo(() => {
    const geometry = createOrbitPath(radius);
    const line = new THREE.Line(geometry, material);
    line.name = name;
    return line;
  }, [material, name, radius]);

  return <primitive object={object} position={position} />;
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
            [
              loadedData.sun,
              ...loadedData.planets,
              ...loadedData.satellites.filter((satellite) =>
                FEATURED_SATELLITE_IDS.has(satellite.id),
              ),
            ].map((body, index) => {
              const position = getBodyPositionAtTime(body, index, Date.now());
              return [
                body.id,
                lodManager.calculateLODLevel(
                  camera.position.distanceTo(new THREE.Vector3(...position)),
                ),
              ];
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

    const planetInfo = [data.sun, ...data.planets].map((body, index) => ({
      body,
      position: getBodyPositionAtTime(body, index, currentTimeUtcMs),
      lodLevel: lodLevels[body.id] ?? 0,
    }));
    const planetPositionById = new Map(
      planetInfo.map((entry) => [entry.body.id, entry.position] as const),
    );
    const planetById = new Map(data.planets.map((planet) => [planet.id, planet]));
    const satelliteIndexesByParent = new Map<string, number>();
    const satelliteInfo = data.satellites
      .filter((satellite) => FEATURED_SATELLITE_IDS.has(satellite.id))
      .flatMap((satellite): BodyRenderInfo[] => {
        if (!satellite.parentId) {
          return [];
        }

        const parent = planetById.get(satellite.parentId);
        const parentPosition = planetPositionById.get(satellite.parentId);
        if (!parent || !parentPosition) {
          return [];
        }

        const siblingIndex = satelliteIndexesByParent.get(parent.id) ?? 0;
        satelliteIndexesByParent.set(parent.id, siblingIndex + 1);
        const offset = getSatelliteOffsetAtTime(parent, satellite, siblingIndex, currentTimeUtcMs);

        return [
          {
            body: satellite,
            position: [
              parentPosition[0] + offset[0],
              parentPosition[1] + offset[1],
              parentPosition[2] + offset[2],
            ],
            lodLevel: lodLevels[satellite.id] ?? 1,
          },
        ];
      });

    return [...planetInfo, ...satelliteInfo];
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
        [data.sun, ...data.planets]
          .map((body, index) => {
            const position = getBodyPositionAtTime(body, index, currentTimeUtcMs);
            const vector = new THREE.Vector3(...position);
            const distance = frameCamera.position.distanceTo(vector);
            return [body.id, lodManager.calculateLODLevel(distance)];
          })
          .concat(
            data.satellites
              .filter((satellite) => FEATURED_SATELLITE_IDS.has(satellite.id))
              .map((satellite) => [
                satellite.id,
                lodManager.calculateLODLevel(
                  frameCamera.position.distanceTo(
                    new THREE.Vector3(
                      ...(bodyInfo.find((entry) => entry.body.id === satellite.id)?.position ?? [
                        0, 0, 0,
                      ]),
                    ),
                  ),
                ),
              ]),
          ),
      );

      return Object.entries(nextLevels).every(
        ([bodyId, lodLevel]) => currentLevels[bodyId] === lodLevel,
      )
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

  const satelliteOrbitMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#607d9f',
        transparent: true,
        opacity: 0.26,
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

      {showOrbits &&
        data.satellites
          .filter((satellite) => FEATURED_SATELLITE_IDS.has(satellite.id))
          .map((satellite) => {
            const parent = data.planets.find((planet) => planet.id === satellite.parentId);
            const parentInfo = bodyInfo.find((entry) => entry.body.id === satellite.parentId);

            if (!parent || !parentInfo) {
              return null;
            }

            return (
              <OrbitLine
                key={`orbit-${satellite.id}`}
                radius={getSatelliteOrbitRadius(parent, satellite)}
                position={parentInfo.position}
                name={`orbit-${satellite.id}`}
                material={satelliteOrbitMaterial}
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
