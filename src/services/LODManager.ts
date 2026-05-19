import * as THREE from 'three';
import { createLODGeometry } from '@/utils/geometryHelpers';
import { calculateRenderScale } from '@/utils/scaleCalculations';
import { DEFAULT_LOD_CONFIG, type CelestialBodyInstance, type LODConfiguration } from '@/types';

export class LODManager {
  private frame = 0;

  constructor(private readonly lodConfig: LODConfiguration = DEFAULT_LOD_CONFIG) {}

  updateLOD(camera: THREE.Camera, bodies: CelestialBodyInstance[]): number {
    this.frame += 1;
    if (this.frame % this.lodConfig.updateFrequency !== 0) {
      return this.calculateTotalPolygons(bodies);
    }

    for (const body of bodies) {
      if (!body.mesh) {
        continue;
      }

      const distance = camera.position.distanceTo(body.mesh.position);
      const newLevel = this.calculateLODLevel(distance);
      body.distanceFromCamera = distance;

      if (newLevel !== body.lodLevel) {
        this.transitionLOD(body, newLevel);
      }
    }

    return this.calculateTotalPolygons(bodies);
  }

  calculateLODLevel(distance: number): number {
    const match = this.lodConfig.levels.find(
      (level) => distance >= level.minDistance && distance < level.maxDistance,
    );
    return match?.level ?? this.lodConfig.levels[this.lodConfig.levels.length - 1].level;
  }

  calculateTotalPolygons(bodies: CelestialBodyInstance[]): number {
    return bodies.reduce((total, body) => {
      const level = this.lodConfig.levels.find((entry) => entry.level === body.lodLevel);
      return total + (level?.geometry.estimatedPolygons ?? 0);
    }, 0);
  }

  transitionLOD(body: CelestialBodyInstance, newLevel: number): void {
    if (!body.mesh) {
      return;
    }

    const levelConfig = this.lodConfig.levels.find((level) => level.level === newLevel);
    if (!levelConfig) {
      return;
    }

    const oldGeometry = body.mesh.geometry;
    body.mesh.geometry = createLODGeometry(calculateRenderScale(body.data.diameter), levelConfig);
    oldGeometry.dispose();
    body.lodLevel = newLevel;
  }
}
