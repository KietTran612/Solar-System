import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FrustumCullingManager } from './FrustumCullingManager';
import type { CelestialBodyInstance } from '@/types';

function makeBody(id: string, position: THREE.Vector3): CelestialBodyInstance {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial());
  mesh.position.copy(position);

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
    lodLevel: 1,
    textureLoaded: false,
    visible: true,
    distanceFromCamera: 0,
  };
}

describe('FrustumCullingManager', () => {
  it('updates body visibility based on camera frustum intersection', () => {
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
    camera.position.set(0, 0, 0);
    camera.lookAt(0, 0, -1);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();

    const visibleBody = makeBody('visible', new THREE.Vector3(0, 0, -10));
    const hiddenBody = makeBody('hidden', new THREE.Vector3(1000, 0, 0));

    new FrustumCullingManager().updateCulling(camera, [visibleBody, hiddenBody]);

    expect(visibleBody.visible).toBe(true);
    expect(hiddenBody.visible).toBe(false);
    expect(hiddenBody.mesh?.visible).toBe(false);
  });
});
