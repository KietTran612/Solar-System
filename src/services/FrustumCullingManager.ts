import * as THREE from 'three';
import type { CelestialBodyInstance } from '@/types';
import { calculateRenderScale } from '@/utils/scaleCalculations';

export class FrustumCullingManager {
  private readonly frustum = new THREE.Frustum();
  private readonly projectionScreenMatrix = new THREE.Matrix4();

  updateCulling(camera: THREE.Camera, bodies: CelestialBodyInstance[]): void {
    this.projectionScreenMatrix.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    this.frustum.setFromProjectionMatrix(this.projectionScreenMatrix);

    for (const body of bodies) {
      if (!body.mesh) {
        continue;
      }

      const boundingSphere = new THREE.Sphere(
        body.mesh.position,
        calculateRenderScale(body.data.diameter),
      );
      body.visible = this.frustum.intersectsSphere(boundingSphere);
      body.mesh.visible = body.visible;
    }
  }
}
