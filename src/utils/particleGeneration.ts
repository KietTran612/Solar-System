import * as THREE from 'three';

export interface ParticleCloud {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
}

export function generateSphereDistribution(particleCount: number, radius = 2000): ParticleCloud {
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i += 1) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const distance = radius * (0.8 + Math.random() * 0.2);
    const offset = i * 3;

    positions[offset] = distance * Math.sin(phi) * Math.cos(theta);
    positions[offset + 1] = distance * Math.sin(phi) * Math.sin(theta);
    positions[offset + 2] = distance * Math.cos(phi);

    const tint = 0.75 + Math.random() * 0.25;
    colors[offset] = tint;
    colors[offset + 1] = tint;
    colors[offset + 2] = 1;
    sizes[i] = 1 + Math.random() * 2;
  }

  return { positions, colors, sizes };
}

export function generateSpiralGalaxyDistribution(
  particleCount: number,
  radius = 500,
): ParticleCloud {
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i += 1) {
    const armIndex = i % 4;
    const armOffset = armIndex * (Math.PI / 2);
    const normalized = i / Math.max(1, particleCount - 1);
    const particleRadius = Math.sqrt(Math.random()) * radius;
    const angle = normalized * Math.PI * 8 + armOffset + (Math.random() - 0.5) * 0.55;
    const offset = i * 3;

    positions[offset] = Math.cos(angle) * particleRadius;
    positions[offset + 1] = (Math.random() - 0.5) * 50;
    positions[offset + 2] = Math.sin(angle) * particleRadius;

    const intensity = 1 - (particleRadius / radius) * 0.5;
    colors[offset] = intensity;
    colors[offset + 1] = intensity;
    colors[offset + 2] = 1;
    sizes[i] = 1.2 + Math.random() * 2.8;
  }

  return { positions, colors, sizes };
}

export function createParticleGeometry(cloud: ParticleCloud): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(cloud.positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(cloud.colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(cloud.sizes, 1));
  return geometry;
}
