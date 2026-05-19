import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { LODManager } from './LODManager';
import { DEFAULT_LOD_CONFIG, MAX_SCENE_POLYGONS, type CelestialBodyInstance } from '@/types';

const makeInstance = (id: string, distance: number): CelestialBodyInstance => {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), new THREE.MeshBasicMaterial());
  mesh.position.set(distance, 0, 0);

  return {
    data: {
      id,
      name: id,
      type: 'planet',
      mass: 1,
      diameter: 1000,
      surfaceTemperature: 1,
      orbitalRadius: 1,
      orbitalPeriod: 1,
      orbitalInclination: 0,
      rotationPeriod: 1,
      textureUrl: '/textures/moon.jpg',
      color: '#fff',
      description: id,
    },
    mesh,
    lodLevel: 0,
    textureLoaded: false,
    visible: true,
    distanceFromCamera: 0,
  };
};

describe('LODManager', () => {
  it('calculates expected LOD levels by distance', () => {
    const manager = new LODManager();

    expect(manager.calculateLODLevel(10)).toBe(0);
    expect(manager.calculateLODLevel(80)).toBe(1);
    expect(manager.calculateLODLevel(250)).toBe(2);
  });

  it('transitions geometry and disposes the previous geometry', () => {
    const manager = new LODManager();
    const body = makeInstance('earth', 250);
    const disposeSpy = vi.spyOn(body.mesh!.geometry, 'dispose');

    manager.transitionLOD(body, 2);

    expect(body.lodLevel).toBe(2);
    expect(disposeSpy).toHaveBeenCalledOnce();
  });

  it('keeps the default scene polygon estimate under the invariant limit', () => {
    const manager = new LODManager();
    const bodies = Array.from({ length: 29 }, (_, index) =>
      makeInstance(`body-${index}`, index * 15),
    );
    const total = manager.calculateTotalPolygons(bodies);

    expect(total).toBeLessThanOrEqual(MAX_SCENE_POLYGONS);
    expect(
      DEFAULT_LOD_CONFIG.levels[0].geometry.estimatedPolygons * bodies.length,
    ).toBeLessThanOrEqual(MAX_SCENE_POLYGONS);
  });
});
