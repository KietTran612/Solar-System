import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  createParticleGeometry,
  generateSphereDistribution,
  generateSpiralGalaxyDistribution,
} from './particleGeneration';

describe('particle generation', () => {
  it('creates sphere particles with BufferGeometry attributes', () => {
    const cloud = generateSphereDistribution(100, 200);
    const geometry = createParticleGeometry(cloud);

    expect(geometry).toBeInstanceOf(THREE.BufferGeometry);
    expect(geometry.getAttribute('position').count).toBe(100);
    expect(geometry.getAttribute('color').count).toBe(100);
    expect(geometry.getAttribute('size').count).toBe(100);
  });

  it('creates galaxy particles with expected attribute counts', () => {
    const cloud = generateSpiralGalaxyDistribution(500, 500);
    const geometry = createParticleGeometry(cloud);

    expect(geometry.getAttribute('position').count).toBe(500);
    expect(geometry.getAttribute('color').count).toBe(500);
    expect(geometry.getAttribute('size').count).toBe(500);
  });
});
