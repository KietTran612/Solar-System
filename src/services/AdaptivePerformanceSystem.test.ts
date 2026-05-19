import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import fc from 'fast-check';
import {
  AdaptivePerformanceSystem,
  type AdaptiveParticleSystem,
} from './AdaptivePerformanceSystem';

function makeParticleSystem(count: number): AdaptiveParticleSystem {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(new Float32Array(count), 1));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial());
  return { points, particleCount: count, maxParticleCount: count };
}

describe('AdaptivePerformanceSystem', () => {
  it('reduces particle count to 50 percent once when FPS is low', () => {
    const system = makeParticleSystem(10_000);
    const adaptive = new AdaptivePerformanceSystem([system]);

    adaptive.handleFPS(20);
    adaptive.handleFPS(12);

    expect(system.particleCount).toBe(5000);
    expect(system.points.geometry.getAttribute('position').count).toBe(5000);
    expect(adaptive.hasReducedQuality()).toBe(true);
  });

  it('preserves particle reduction idempotence for generated counts', () => {
    fc.assert(
      fc.property(fc.integer({ min: 2, max: 50_000 }), (count) => {
        const system = makeParticleSystem(count);
        const adaptive = new AdaptivePerformanceSystem([system]);

        adaptive.handleFPS(10);
        adaptive.handleFPS(5);
        adaptive.handleFPS(1);

        expect(system.particleCount).toBe(Math.floor(count * 0.5));
      }),
      { numRuns: 100 },
    );
  });
});
